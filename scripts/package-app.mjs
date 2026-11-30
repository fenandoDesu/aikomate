import { packager } from "@electron/packager";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const electronVersion = require("electron/package.json").version;
const staging = await fs.mkdtemp(path.join(os.tmpdir(), "aikomate-package-"));
try {
  for (const name of [
    "index.js",
    "preload.cjs",
    "electron",
    "renderer",
    "general_config.defaults.json",
    "python",
    "LICENSE",
    "ASSET_LICENSE.md",
    "README.md",
    "SECURITY.md",
  ])
    await fs.cp(name, path.join(staging, name), {
      recursive: true,
      filter: (source) =>
        !["__pycache__", ".DS_Store"].includes(path.basename(source)) &&
        path.extname(source) !== ".pyc",
    });
  const source = JSON.parse(await fs.readFile("package.json", "utf8"));
  await fs.writeFile(
    path.join(staging, "package.json"),
    JSON.stringify({
      name: source.name,
      version: source.version,
      main: "index.js",
      type: "module",
      description: source.description,
      license: "MIT",
    }),
  );
  const outputs = await packager({
    dir: staging,
    electronVersion,
    name: "AikoMate Open Source",
    appBundleId: "org.aikomate.opensource",
    out: "dist",
    overwrite: true,
    asar: false,
    prune: false,
  });
  console.log(outputs.join("\n"));
} finally {
  await fs.rm(staging, { recursive: true, force: true });
}
