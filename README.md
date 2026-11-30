<p align="center">
  <img src="docs/assets/logo.png" width="320" alt="AikoMate">
</p>

<h1 align="center">A little company. Right on your desktop.</h1>

<p align="center">
  <strong>AikoMate Open Source</strong><br>
  Your characters, your local models, your own little corner of the desktop.
</p>

<p align="center">
  <a href="#meet-your-desktop-companion">Explore</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="https://github.com/fenandoDesu/aikomate/archive/refs/heads/main.zip">Source ZIP</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="LICENSE">MIT code</a>
</p>

<p align="center">
  <img src="docs/assets/banner.png" width="920" alt="Three AikoMate characters leaning on a desktop taskbar, with the AikoMate logo above them.">
  <br><sub>AikoMate character artwork. The open-source edition has its own focused local interface.</sub>
</p>

## Meet your desktop companion

Bring a VRM character onto your desktop, move them around, and start a conversation with a model running on your computer. Add a voice, or invite a few more characters into a group reply.

This is the independent **local-only edition** of AikoMate. It uses Ollama or LM Studio and keeps settings, imported avatars and conversation histories in its own local profile. No AikoMate account or credits are required.

| Make it yours | Keep it local |
| --- | --- |
| **VRM characters** — import multiple avatars and move them around your desktop. | **Local conversation** — connect to an installed Ollama or LM Studio model. |
| **Desktop interaction** — move and pet your imported companions. | **Optional speech** — Kokoro or Pocket TTS, with Faster Whisper microphone transcription. |
| **Group replies** — request a turn from up to four characters. | **Selected screen sharing** — explicitly select a screen or window for a local vision-capable model. |

Model capabilities and performance depend on your hardware and the models you install. Install dependencies and download your models separately. Inference, transcription, speech and conversation storage run on your computer. Model endpoints are restricted to loopback addresses.

The desktop app ships without characters, authored animation clips, poses, props, or model weights. The local control panel provides VRM import, chat, and settings.

## Get started

AikoMate Open Source is distributed as source code. To run it locally, you will need **Node.js 24 or newer**, **npm**, **Python 3.12**, and a running **Ollama or LM Studio** server with a downloaded model. Clone the repository or [download the source ZIP](https://github.com/fenandoDesu/aikomate/archive/refs/heads/main.zip). Run the setup commands from the source directory.

```sh
git clone https://github.com/fenandoDesu/aikomate.git
cd aikomate
```

### 1. Install and launch

**macOS / Linux**

```sh
python3.12 -m venv myenv
myenv/bin/python -m pip install --upgrade 'pip>=26.2'
myenv/bin/python -m pip install -r python/requirements.txt
npm ci
npm start
```

<details>
<summary><strong>Windows (PowerShell)</strong></summary>

```powershell
py -3.12 -m venv myenv
.\myenv\Scripts\python.exe -m pip install --upgrade "pip>=26.2"
.\myenv\Scripts\python.exe -m pip install -r python/requirements.txt
npm ci
npm start
```

The launcher detects `myenv` automatically. Set `AIKOMATE_PYTHON` if you use a different Python interpreter.

</details>

### 2. Connect a local model

Open **Local AI & character settings**, choose your provider, enter its local URL and an installed model name, then save.

| Provider | Typical local endpoint |
| --- | --- |
| Ollama | `http://127.0.0.1:11434` |
| LM Studio | `http://127.0.0.1:1234/v1` |

Only HTTP loopback endpoints are accepted. Model requests bypass environment proxies and redirects. Ollama models must appear in the local model list and use local weights. For Ollama’s own local-only setting, see the [Ollama setup guide](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features).

### 3. Choose your companion

The desktop scene starts empty. Use **Import VRM** whenever you want to add a character from a local file. You can use text chat before adding a character.

## Add a voice

Text chat works with the minimal installation. To enable local speech and microphone transcription:

```sh
myenv/bin/python -m pip install -r python/requirements-speech.txt
```

On Windows, use `.\myenv\Scripts\python.exe` in place of `myenv/bin/python`.

Choose **Kokoro** or **Pocket** in settings for spoken replies. **Record voice** uses local Faster Whisper; the default transcription model is `tiny` on CPU. Install or cache the voice and transcription models in that Python environment before launching the app. Faster Whisper uses the local cache for `Systran/faster-whisper-tiny`. English Kokoro also requires eSpeak NG and spaCy’s `en_core_web_sm` package, which you can install with `myenv/bin/python -m spacy download en_core_web_sm`. Microphone use requires OS permission. If speech fails, a successful text reply is retained.

## Your data stays in its own space

The app creates an `AikoMateOpenSource` profile in your operating system's application-data directory. It stores settings, imported avatars, local conversation histories and optional voice packages there, without reading the commercial edition's profile.

The renderer uses a constrained custom protocol for bundled and explicitly imported assets, with web security, sandboxing and context isolation enabled. Screen capture requires an explicit screen or window selection.

- `AIKOMATE_PYTHON`: select another Python interpreter.
- `AIKOMATE_OSS_USER_DATA_DIR`: select an isolated profile for testing.

Keep private configuration, profiles, conversation data and model caches out of commits. Read the [security boundaries](SECURITY.md) and [validation notes](VALIDATION.md) for the tested scope and remaining platform checks.

## Contribute

Start with [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout and contribution guidelines.

```sh
npm run lint
npm run test:security
npm run build
PYTHONPATH=python myenv/bin/python -m unittest discover -s python -p 'test*.py'
npm audit
```

The static project website lives in [`docs/`](docs/). Preview it with `python3 -m http.server 8080 --directory docs`. See [website maintenance](docs/MAINTAINING.md) for GitHub Pages setup.

## Licenses & credits

The **code is [MIT licensed](LICENSE)**. Project branding and imported characters have their own terms. See [ASSET_LICENSE.md](ASSET_LICENSE.md).

[See the original AikoMate desktop showcase](https://github.com/fenandoDesu/aikomate/tree/5904eabe1d7508c44e2c75521453212026970cfd).
