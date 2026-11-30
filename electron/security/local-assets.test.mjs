import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createLocalAssetHandler } from "./local-assets.js";

test("asset origin serves only canonical bundle and explicitly imported VRM paths", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aikomate-assets-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const root = path.join(dir, "app"),
    importedRoot = path.join(dir, "imports");
  await fs.mkdir(root);
  await fs.mkdir(importedRoot);
  await fs.writeFile(path.join(root, "index.html"), "viewer");
  await fs.writeFile(path.join(dir, "private.txt"), "private");
  await fs.symlink(
    path.join(dir, "private.txt"),
    path.join(root, "escape.txt"),
  );
  const id = "12345678-1234-1234-1234-123456789abc.vrm";
  await fs.writeFile(path.join(importedRoot, id), "avatar");
  const calls = [];
  const handler = createLocalAssetHandler({
    root,
    importedRoot,
    backendPort: 8765,
    fetchFile: async (url) => {
      calls.push(url);
      return new Response("safe");
    },
  });
  const run = (url) => handler({ url, method: "GET" });
  const page = await run("aikomate://app/index.html");
  assert.equal(page.status, 200);
  assert.match(
    page.headers.get("Content-Security-Policy"),
    /object-src 'none'/,
  );
  assert.equal((await run("aikomate://app/user-assets/" + id)).status, 200);
  assert.equal((await run("aikomate://other/index.html")).status, 403);
  assert.equal((await run("aikomate://app/escape.txt")).status, 403);
  assert.equal((await run("aikomate://app/%2e%2e%2fprivate.txt")).status, 403);
  assert.equal(
    (await run("aikomate://app/user-assets/private.txt")).status,
    404,
  );
  assert.equal(calls.length, 2);
});
