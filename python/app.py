"""Loopback-only chat service for the independent open-source desktop app."""

import asyncio
import base64
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import secrets
import sys
import tempfile
from urllib.parse import urlsplit, parse_qs

import httpx
import websockets

PROFILE = Path(os.environ["AIKOMATE_USER_DATA_DIR"])
CONFIG = PROFILE / "general_config.json"
TOKEN = os.environ["AIKOMATE_SESSION_TOKEN"]
PORT = int(os.environ.get("AIKOMATE_BACKEND_PORT", "0"))


def local_endpoint(value):
    url = urlsplit(value)
    if (
        url.scheme != "http"
        or url.hostname not in {"localhost", "127.0.0.1", "::1"}
        or url.username
        or url.password
        or url.query
        or url.fragment
    ):
        raise ValueError("Model endpoint must be an HTTP loopback address.")
    # Resolve localhost ourselves so even speech libraries cannot trigger DNS.
    authority = url.netloc
    if url.hostname == "localhost":
        authority = "127.0.0.1" + (f":{url.port}" if url.port is not None else "")
    return url._replace(netloc=authority).geturl().rstrip("/")


def restrict_python_network(event, args):
    """Keep Python socket connections and name resolution on this computer."""
    if event == "socket.connect":
        address = args[1]
        if not isinstance(address, tuple):  # Local process IPC such as Unix sockets.
            return
        host = address[0]
    elif event in {"socket.getaddrinfo", "socket.gethostbyname", "socket.gethostbyaddr"}:
        host = args[0]
        if host is None:
            return
    else:
        return
    try:
        if ipaddress.ip_address(host).is_loopback:
            return
    except ValueError:
        pass
    raise PermissionError("AikoMate can only connect to services on this computer.")


async def local_ollama_model(client, endpoint, model):
    listing = await client.get(endpoint + "/api/tags")
    listing.raise_for_status()
    name = model.casefold()
    if ":" not in name.rsplit("/", 1)[-1]:
        name += ":latest"
    for entry in listing.json().get("models", []):
        installed = entry.get("model") or entry.get("name") or ""
        if installed.casefold() in {name, model.casefold()}:
            if entry.get("remote_host") or entry.get("remote_model"):
                break
            return installed
    raise ValueError("Choose a locally installed Ollama model in Local AI settings.")


class LocalCompanion:
    def __init__(self):
        self.clients = set()
        self.lock = asyncio.Lock()
        self.voice = None
        self.voice_key = None
        self.whisper = None

    async def broadcast(self, event):
        encoded = json.dumps(event)
        for client in tuple(self.clients):
            try:
                await client.send(encoded)
            except websockets.ConnectionClosed:
                self.clients.discard(client)

    async def chat(self, request):
        async with self.lock:
            return await self._chat_unlocked(request)

    async def group_chat(self, request):
        async with self.lock:
            config = json.loads(CONFIG.read_text())
            avatars = config.get("avatars") or []
            requested = request.get("avatarIds") or [avatar["id"] for avatar in avatars]
            identifiers = list(dict.fromkeys(requested))
            if len(identifiers) > 4:
                raise ValueError("Group turns support up to four characters at a time.")
            if not identifiers:
                raise ValueError(
                    "Add a character before starting a group conversation."
                )
            replies, context = [], []
            for identifier in identifiers:
                avatar = next(
                    (avatar for avatar in avatars if avatar.get("id") == identifier),
                    None,
                )
                if avatar is None:
                    raise ValueError("Unknown group participant.")
                result = await self._chat_unlocked(
                    {**request, "avatarId": identifier, "group_context": list(context)}
                )
                line = f"{avatar.get('name') or identifier}: {result['reply_text']}"
                replies.append(line)
                context.append({"role": "assistant", "content": line})
            return {
                "ok": True,
                "reply_text": "\n\n".join(replies),
                "speech": "\n\n".join(replies),
            }

    async def _chat_unlocked(self, request):
        config = json.loads(CONFIG.read_text())
        provider = config.get("provider", "ollama")
        if provider not in {"ollama", "lmstudio"}:
            raise ValueError("Only Ollama and LM Studio are supported.")
        settings = config[provider]
        endpoint = local_endpoint(settings["base_url"])
        model = str(settings.get("model") or "").strip()
        if not model:
            raise ValueError("Choose an installed local model in settings.")
        text = str(request.get("text") or "").strip()
        if request.get("type") == "submit_audio_turn":
            encoded = request.get("audio") or ""
            if not isinstance(encoded, str) or len(encoded) > 10000000:
                raise ValueError("Voice recording is too large.")
            data = base64.b64decode(encoded, validate=True)

            def transcribe():
                if self.whisper is None:
                    from faster_whisper import WhisperModel

                    self.whisper = WhisperModel(
                        config.get("whisperModel") or "tiny",
                        device="cpu",
                        compute_type="int8",
                        local_files_only=True,
                    )
                with tempfile.NamedTemporaryFile(suffix=".webm") as recording:
                    recording.write(data)
                    recording.flush()
                    segments, _ = self.whisper.transcribe(recording.name)
                    return " ".join(segment.text for segment in segments).strip()

            text = await asyncio.to_thread(transcribe)
        if not text or len(text) > 20000:
            raise ValueError("Enter a message between 1 and 20,000 characters.")
        identifier = str(
            request.get("avatarId") or config.get("focusedAvatarId") or "default"
        )
        avatar = next(
            (a for a in config.get("avatars", []) if a.get("id") == identifier), {}
        )
        name = avatar.get("name") or config.get("name") or "AikoMate"
        personality = (
            avatar.get("personality")
            or config.get("currentPersonality")
            or "Be a friendly desktop companion."
        )
        history_path = PROFILE / (
            "conversation-" + hashlib.sha256(identifier.encode()).hexdigest() + ".json"
        )
        history = []
        if history_path.exists():
            saved = json.loads(history_path.read_text())
            if isinstance(saved, list):
                history = [
                    m
                    for m in saved
                    if isinstance(m, dict)
                    and m.get("role") in {"user", "assistant"}
                    and isinstance(m.get("content"), str)
                ][-40:]
        group_context = request.get("group_context") or []
        messages = (
            [{"role": "system", "content": f"Your name is {name}. {personality}"}]
            + history
            + group_context
            + [{"role": "user", "content": text}]
        )
        image = request.get("image")
        if image is not None:
            if not isinstance(image, str) or len(image) > 10000000:
                raise ValueError("Image attachment is too large.")
            image_bytes = base64.b64decode(image, validate=True)
            if not image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError("Expected a PNG screen attachment.")
            if provider == "ollama":
                messages[-1]["images"] = [image]
            else:
                messages[-1]["content"] = [
                    {"type": "text", "text": text},
                    {
                        "type": "image_url",
                        "image_url": {"url": "data:image/png;base64," + image},
                    },
                ]
        await self.broadcast(
            {
                "event": "reaction",
                "avatar_id": identifier,
                "instructions": [{"reactionType": "thinking", "duration": None}],
            }
        )
        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(600, connect=10),
                follow_redirects=False,
                trust_env=False,
            ) as client:
                if provider == "ollama":
                    installed = await local_ollama_model(client, endpoint, model)
                    response = await client.post(
                        endpoint + "/api/chat",
                        json={"model": installed, "messages": messages, "stream": False},
                    )
                    response.raise_for_status()
                    reply = str(response.json().get("message", {}).get("content") or "")
                else:
                    response = await client.post(
                        endpoint + "/chat/completions",
                        json={"model": model, "messages": messages, "stream": False},
                    )
                    response.raise_for_status()
                    reply = str(
                        response.json()["choices"][0]["message"]["content"] or ""
                    )
            if not reply:
                raise ValueError("The local model returned an empty reply.")
            history.extend(
                [
                    {"role": "user", "content": text},
                    {"role": "assistant", "content": reply},
                ]
            )
            temp = None
            try:
                with tempfile.NamedTemporaryFile(
                    mode="w", encoding="utf-8", dir=PROFILE, delete=False
                ) as handle:
                    temp = Path(handle.name)
                    json.dump(history[-80:], handle, ensure_ascii=False)
                temp.replace(history_path)
            finally:
                if temp is not None:
                    temp.unlink(missing_ok=True)
            warning = None
            try:
                await self.speak(reply, identifier, config)
            except Exception as error:
                warning = str(error)
            return {
                "ok": True,
                "reply_text": reply,
                "speech": reply,
                "transcript": text,
                "speechWarning": warning,
            }
        finally:
            await self.broadcast(
                {
                    "event": "reaction",
                    "avatar_id": identifier,
                    "instructions": [{"reactionType": "neutral", "duration": None}],
                }
            )

    async def speak(self, text, identifier, config):
        settings = config.get("tts") or {}
        engine = settings.get("engine", "none")
        if engine == "none":
            return
        if engine not in {"kokoro", "pocket"}:
            raise ValueError(
                "Only local Kokoro and Pocket speech engines are supported."
            )
        key = json.dumps(settings, sort_keys=True)
        if self.voice_key != key:
            from tts.factory import get_tts_engine

            self.voice = get_tts_engine({"tts": settings}, target_sample_rate=44100)
            self.voice_key = key
        import numpy as np
        import pygame

        if not pygame.mixer.get_init():
            pygame.mixer.init(frequency=44100, size=-16, channels=1)
        await self.broadcast(
            {"event": "start_speech", "avatar_id": identifier, "text": text}
        )
        try:
            async for chunk in self.voice.speak_stream(text):
                audio = np.asarray(chunk.audio, dtype=np.float32).reshape(-1)
                audio = np.clip(np.nan_to_num(audio), -1, 1)
                duration = len(audio) / chunk.sample_rate
                from local.phonemes import (
                    generate_viseme_phonemes,
                    scale_phonemes_to_duration,
                )

                phonemes = scale_phonemes_to_duration(
                    generate_viseme_phonemes(chunk.text), duration
                )
                await self.broadcast(
                    {
                        "event": "speech_audio_playing",
                        "avatar_id": identifier,
                        "text": chunk.text,
                        "duration": duration,
                        "phonemes": phonemes,
                    }
                )
                sound = pygame.mixer.Sound(
                    buffer=(audio * 32767).astype(np.int16).tobytes()
                )
                channel = sound.play()
                if channel is None:
                    raise RuntimeError("No local audio channel is available.")
                while channel.get_busy():
                    await asyncio.sleep(0.02)
        finally:
            pygame.mixer.stop()
            await self.broadcast({"event": "end_speech", "avatar_id": identifier})

    async def handler(self, socket):
        query = parse_qs(urlsplit(socket.request.path).query)
        if not secrets.compare_digest(query.get("session", [""])[0], TOKEN):
            await socket.close(code=1008, reason="Unauthorized local session")
            return
        self.clients.add(socket)
        await socket.send(
            json.dumps(
                {"event": "backend_ready", "aiMode": "local", "localAiReady": True}
            )
        )
        tasks = set()

        async def run(request):
            request_id = request.get("requestId")
            try:
                result = await (
                    self.group_chat(request)
                    if request.get("type") == "submit_group_turn"
                    else self.chat(request)
                )
            except asyncio.CancelledError:
                result = {
                    "ok": False,
                    "error": "Local turn cancelled.",
                    "cancelled": True,
                }
            except Exception as error:
                result = {"ok": False, "error": str(error)}
            try:
                await socket.send(
                    json.dumps(
                        {"type": "turn_result", "requestId": request_id, **result}
                    )
                )
            except websockets.ConnectionClosed:
                return

        try:
            async for payload in socket:
                try:
                    request = json.loads(payload)
                except (json.JSONDecodeError, UnicodeDecodeError):
                    await socket.close(code=1003, reason="Expected JSON")
                    break
                if not isinstance(request, dict):
                    continue
                kind = request.get("type")
                if kind in {
                    "submit_text_turn",
                    "submit_audio_turn",
                    "submit_group_turn",
                }:
                    if len(tasks) >= 4:
                        await socket.send(
                            json.dumps(
                                {
                                    "type": "turn_result",
                                    "requestId": request.get("requestId"),
                                    "ok": False,
                                    "error": "Too many pending local turns.",
                                }
                            )
                        )
                        continue
                    task = asyncio.create_task(run(request))
                    tasks.add(task)
                    task.add_done_callback(tasks.discard)
                elif kind == "cancel_turn":
                    for task in tasks:
                        task.cancel()
                    await socket.send(
                        json.dumps(
                            {
                                "type": "turn_result",
                                "requestId": request.get("requestId"),
                                "ok": True,
                            }
                        )
                    )
        finally:
            self.clients.discard(socket)
            for task in tasks:
                task.cancel()
            if tasks:
                await asyncio.gather(*tasks, return_exceptions=True)


def create_server(companion, port=PORT):
    return websockets.serve(
        companion.handler,
        "127.0.0.1",
        port,
        origins=["aikomate://app"],
        max_size=12 * 1024 * 1024,
    )


async def main():
    companion = LocalCompanion()
    async with create_server(companion) as server:
        print(
            json.dumps(
                {"event": "listening", "port": server.sockets[0].getsockname()[1]}
            ),
            flush=True,
        )
        await server.serve_forever()


if __name__ == "__main__":
    sys.addaudithook(restrict_python_network)
    asyncio.run(main())
