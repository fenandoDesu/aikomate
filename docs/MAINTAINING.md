# Website maintenance

`docs/` is a static website. It needs no framework, package installation, tracking service, external font, or build step. Paths are relative so it works under a GitHub Pages project subpath.

## Preview

From the repository root:

```sh
python3 -m http.server 8080 --directory docs
```

Open `http://localhost:8080`. Check a desktop viewport and a narrow mobile viewport. Test the platform tabs with both a mouse and arrow keys, the command copy button, FAQ disclosures, and all source/documentation links.

## Publish on GitHub Pages

The repository is `fenandoDesu/aikomate`; update the repository links in `docs/index.html` if a different name is chosen. After the repository exists, select **Settings → Pages → Source → GitHub Actions**. The workflow in `.github/workflows/pages.yml` deploys `docs/` when run manually from GitHub Actions.

## Media and licensing

- `assets/banner.png`: approved 920 × 430 header, used by the README without cropping the desktop/taskbar.
- `assets/companions.webp`: optimized copy of the approved 1232 × 706 main art, shown in full on desktop and mobile.
- `assets/logo.png`: clean transparent standalone logo, without the three white accent strokes.
- Artwork is illustration, not a screenshot or a claim that the open-source app has the commercial interface.
- Website layout and scripts use the repository's code license. Artwork terms are in `../ASSET_LICENSE.md`.

The site describes the capabilities of the current local edition: VRM, Ollama/LM Studio, requested group turns, explicit screen selection and optional local speech. Do not reuse commercial feature screenshots or imply Live2D/account/store support without implementing and verifying those features in this edition.
