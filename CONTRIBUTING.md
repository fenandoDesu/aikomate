# Contributing

Read the [setup guide](README.md), [security boundaries](SECURITY.md) and [asset licenses](ASSET_LICENSE.md) first. Keep this edition independent of hosted AikoMate services, account entitlements and store integrations.

Main process: `index.js` and `electron/`. Viewer: `public/js/viewer.js` and its focused modules. Local UI: `public/js/local-ui/`. Local inference/transcription/speech server: `python/app.py`, with optional engines under `python/tts/`.

Run the README checks before proposing a change. Test visible changes in Electron as well as with focused tests. Keep profiles, secrets, model caches and generated builds out of commits. New assets need explicit redistribution terms and attribution.
