# Security and privacy

The renderer uses a secure `aikomate://app` origin, sandboxing, context isolation, disabled Node integration and enabled web security. Content Security Policy restricts resources to the application, embedded blobs/data and its own loopback WebSocket. Imported VRMs are copied into the private profile and addressed by generated identifiers. The asset handler rejects other origins, traversal and symlink escapes; it does not expose arbitrary filesystem paths.

Privileged IPC accepts only the main application document. External navigation and new windows are blocked. The local backend binds to `127.0.0.1`, checks the application origin and requires a random per-launch capability. This capability is process-local transport protection, not an account or login system.

Only loopback Ollama/LM Studio endpoints are accepted. Redirect following and environment HTTP proxies are disabled for inference requests. AikoMate checks Ollama’s installed model list before sending prompts and rejects cloud aliases. The backend restricts Python socket connections to the computer and uses installed or cached speech models. Install packages and download model weights outside the app.

Settings and histories are outside the repository. Do not attach these files, environment variables, imported private avatars, recordings or raw logs to a public issue. Credentials accidentally committed anywhere should be revoked; deleting a current file does not remove it from Git history.

Keep the lockfile, tests and audits updated together. Dependency overrides for `glob` and `minimatch` select patched versions; package creation and live application checks cover the upgraded toolchain. An audit is a dated check against known advisories, not proof that every dependency or model is safe.
