"""Local-only provider boundaries and conversation ownership."""

import importlib.util
import json
import os
from pathlib import Path
import secrets
import tempfile
import unittest
from unittest.mock import patch

import httpx


def mock_model_server(respond):
    def route(request):
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "test-model:latest"}]})
        return respond(request)

    return httpx.MockTransport(route)


class LocalBackendTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.profile = tempfile.TemporaryDirectory(prefix="aikomate-local-test-")
        self.addCleanup(self.profile.cleanup)
        with patch.dict(
            os.environ,
            {
                "AIKOMATE_USER_DATA_DIR": self.profile.name,
                "AIKOMATE_SESSION_TOKEN": secrets.token_hex(32),
            },
        ):
            spec = importlib.util.spec_from_file_location(
                "local_backend_fixture", Path(__file__).with_name("app.py")
            )
            self.app = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(self.app)
        self.config = {
            "provider": "ollama",
            "ollama": {"base_url": "http://127.0.0.1:11434", "model": "test-model"},
            "lmstudio": {"base_url": "http://127.0.0.1:1234/v1", "model": "test-model"},
            "tts": {"engine": "none"},
            "focusedAvatarId": "first",
            "name": "Companion",
        }
        self.save()
        self.owner = self.app.LocalCompanion()

    def save(self):
        self.app.CONFIG.write_text(json.dumps(self.config))

    async def test_local_boundary_rejects_remote_hosts_credentials_and_schemes(self):
        for url in [
            "https://127.0.0.1:11434",
            "http://example.com",
            "http://localhost.example.com",
            "http://user:pass@localhost:11434",
            "file:///private",
        ]:
            with self.subTest(url=url), self.assertRaises(ValueError):
                self.app.local_endpoint(url)
        self.assertEqual(
            self.app.local_endpoint("http://127.0.0.1:11434/"), "http://127.0.0.1:11434"
        )

    async def test_ollama_cloud_alias_is_rejected_before_sending_prompt(self):
        paths = []

        def respond(request):
            paths.append(request.url.path)
            return httpx.Response(200, json={"models": [{
                "name": "test-model:latest",
                "remote_host": "https://ollama.com",
            }]})

        real_client = httpx.AsyncClient
        with patch.object(
            self.app.httpx,
            "AsyncClient",
            lambda **options: real_client(transport=httpx.MockTransport(respond), **options),
        ):
            with self.assertRaisesRegex(ValueError, "locally installed"):
                await self.owner.chat({"text": "Private prompt"})
        self.assertEqual(paths, ["/api/tags"])

    def test_network_boundary_blocks_external_addresses_and_dns(self):
        for event, args in [
            ("socket.connect", (None, ("192.0.2.1", 80))),
            ("socket.getaddrinfo", ("example.com", 80)),
        ]:
            with self.assertRaises(PermissionError):
                self.app.restrict_python_network(event, args)
        self.app.restrict_python_network("socket.connect", (None, ("127.0.0.1", 11434)))
        self.app.restrict_python_network("socket.getaddrinfo", ("::1", 1234))

    async def test_hosted_provider_is_rejected_before_a_network_client_is_created(self):
        self.config["provider"] = "openai"
        self.save()
        with patch.object(self.app.httpx, "AsyncClient") as client, self.assertRaises(
            ValueError
        ):
            await self.owner.chat({"text": "hello"})
        client.assert_not_called()

    async def test_both_local_apis_and_per_avatar_private_history(self):
        requests = []

        def respond(request):
            payload = json.loads(request.content)
            requests.append((request.url.path, payload))
            if request.url.path == "/api/chat":
                return httpx.Response(200, json={"message": {"content": "Local reply"}})
            return httpx.Response(
                200, json={"choices": [{"message": {"content": "Studio reply"}}]}
            )

        real_client = httpx.AsyncClient

        def client(**options):
            self.assertFalse(options["trust_env"])
            self.assertFalse(options["follow_redirects"])
            return real_client(transport=mock_model_server(respond), **options)

        with patch.object(self.app.httpx, "AsyncClient", client):
            first = await self.owner.chat({"text": "Private first avatar message"})
            self.assertEqual(first["reply_text"], "Local reply")
            self.config.update(provider="lmstudio", focusedAvatarId="second")
            self.save()
            second = await self.owner.chat({"text": "Independent second avatar"})
            self.assertEqual(second["reply_text"], "Studio reply")
        self.assertEqual(
            [r[0] for r in requests], ["/api/chat", "/v1/chat/completions"]
        )
        self.assertNotIn("Private first avatar message", str(requests[1][1]))
        histories = list(Path(self.profile.name).glob("conversation-*.json"))
        self.assertEqual(len(histories), 2)
        if os.name != "nt":
            self.assertTrue(all(p.stat().st_mode & 0o077 == 0 for p in histories))

    async def test_optional_voice_failure_preserves_the_local_text_reply(self):
        real_client = httpx.AsyncClient
        with patch.object(
            self.app.httpx,
            "AsyncClient",
            lambda **options: real_client(
                transport=mock_model_server(
                    lambda request: httpx.Response(
                        200, json={"message": {"content": "Text survives"}}
                    )
                ),
                **options,
            ),
        ):
            with patch.object(
                self.owner,
                "speak",
                side_effect=RuntimeError("Optional voice not installed"),
            ):
                result = await self.owner.chat({"text": "hello"})
        self.assertTrue(result["ok"])
        self.assertEqual(result["reply_text"], "Text survives")
        self.assertEqual(result["speechWarning"], "Optional voice not installed")

    async def test_real_server_rejects_untrusted_origins_and_wrong_session_capabilities(
        self,
    ):
        async with self.app.create_server(self.owner, 0) as server:
            port = server.sockets[0].getsockname()[1]
            url = f"ws://127.0.0.1:{port}/?session={self.app.TOKEN}"
            with self.assertRaises(self.app.websockets.exceptions.InvalidStatus):
                async with self.app.websockets.connect(
                    url, origin="https://untrusted.example"
                ):
                    pass
            async with self.app.websockets.connect(
                f"ws://127.0.0.1:{port}/?session=wrong", origin="aikomate://app"
            ) as socket:
                with self.assertRaises(
                    self.app.websockets.exceptions.ConnectionClosedError
                ) as error:
                    await socket.recv()
                self.assertEqual(error.exception.rcvd.code, 1008)
            async with self.app.websockets.connect(
                url, origin="aikomate://app"
            ) as socket:
                self.assertEqual(
                    json.loads(await socket.recv())["event"], "backend_ready"
                )
                await socket.send("invalid-json")
                with self.assertRaises(
                    self.app.websockets.exceptions.ConnectionClosedError
                ) as error:
                    await socket.recv()
                self.assertEqual(error.exception.rcvd.code, 1003)
        self.assertEqual(self.owner.clients, set())

    async def test_group_turns_share_recent_context_but_keep_individual_speakers(self):
        self.config["avatars"] = [
            {"id": "first", "name": "One"},
            {"id": "second", "name": "Two"},
        ]
        self.save()
        real_client = httpx.AsyncClient
        payloads = []

        def respond(request):
            payloads.append(json.loads(request.content))
            return httpx.Response(
                200, json={"message": {"content": "Hello from " + str(len(payloads))}}
            )

        with patch.object(
            self.app.httpx,
            "AsyncClient",
            lambda **options: real_client(
                transport=mock_model_server(respond), **options
            ),
        ):
            result = await self.owner.group_chat(
                {"type": "submit_group_turn", "text": "Introduce yourselves"}
            )
        self.assertEqual(result["reply_text"], "One: Hello from 1\n\nTwo: Hello from 2")
        self.assertIn("One: Hello from 1", str(payloads[1]["messages"]))
        self.assertEqual(
            len(list(Path(self.profile.name).glob("conversation-*.json"))), 2
        )

    async def test_image_attachments_use_only_the_chosen_local_provider(self):
        import base64

        image = base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode()
        real_client = httpx.AsyncClient
        payloads = []

        def respond(request):
            payloads.append(json.loads(request.content))
            if request.url.path == "/api/chat":
                return httpx.Response(
                    200, json={"message": {"content": "Local image reply"}}
                )
            return httpx.Response(
                200, json={"choices": [{"message": {"content": "Local image reply"}}]}
            )

        with patch.object(
            self.app.httpx,
            "AsyncClient",
            lambda **options: real_client(
                transport=mock_model_server(respond), **options
            ),
        ):
            await self.owner.chat({"text": "Describe this image", "image": image})
            self.config["provider"] = "lmstudio"
            self.save()
            await self.owner.chat({"text": "Describe this image", "image": image})
        self.assertEqual(payloads[0]["messages"][-1]["images"], [image])
        self.assertEqual(
            payloads[1]["messages"][-1]["content"][1]["image_url"]["url"],
            "data:image/png;base64," + image,
        )

    async def test_cancellation_settles_the_original_request(self):
        import asyncio

        entered = asyncio.Event()

        async def waiting(request):
            entered.set()
            await asyncio.Event().wait()

        with patch.object(self.owner, "chat", waiting):
            async with self.app.create_server(self.owner, 0) as server:
                url = f"ws://127.0.0.1:{server.sockets[0].getsockname()[1]}/?session={self.app.TOKEN}"
                async with self.app.websockets.connect(
                    url, origin="aikomate://app"
                ) as socket:
                    await socket.recv()
                    await socket.send(
                        json.dumps(
                            {
                                "type": "submit_text_turn",
                                "requestId": "original",
                                "text": "wait",
                            }
                        )
                    )
                    await entered.wait()
                    await socket.send(
                        json.dumps({"type": "cancel_turn", "requestId": "stop"})
                    )
                    replies = [
                        json.loads(await asyncio.wait_for(socket.recv(), 1))
                        for _ in range(2)
                    ]
                    self.assertEqual(
                        {r["requestId"] for r in replies}, {"original", "stop"}
                    )
                    self.assertTrue(
                        next(r for r in replies if r["requestId"] == "original")[
                            "cancelled"
                        ]
                    )
