# Local-only build validation

## macOS arm64

- Built and packaged the renderer and verified that the app resources contain no avatars, VRMA clips, poses, props, or model weights.
- Launched the source and the packaged app with fresh profiles. The desktop scene was empty, with VRM import available in the standard controls.
- Exercised the import action using temporary files. A malformed file was rejected. An existing VRM was imported, rendered, and restored on restart.
- Reopened a profile containing the former starter avatar and a locally imported character. The imported character kept its ID and became the focused avatar.
- Sent chat through a loopback test server. An Ollama cloud alias was rejected before the app submitted a prompt. Electron made no HTTP or HTTPS resource requests during the smoke test.
- Sent a chat from the packaged app to a real Ollama model running on loopback with cloud features disabled. The reply was generated and saved to the app’s local profile.
- JavaScript lint, the asset protocol test, and the Python backend suite passed. One optional speech test was skipped because the minimal Python environment lacks its dependencies.

Running from source requires a Python environment and a local Ollama or LM Studio model. Live LM Studio, speech synthesis, microphone input, screen capture, and Windows/Linux runtime behavior still need platform testing.
