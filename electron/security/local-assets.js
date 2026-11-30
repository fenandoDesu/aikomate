import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const APP_SCHEME = "aikomate";
export const APP_ORIGIN = "aikomate://app";

/** Serve bundled resources and explicitly imported avatars from one secure origin.
 * Canonical paths prevent symlinks from widening either root. Imported files use
 * opaque generated names; the renderer cannot request arbitrary machine paths.
 */
export function createLocalAssetHandler({
  root,
  importedRoot,
  fetchFile,
  backendPort,
}) {
  const inside = (base, file) =>
    file === base || file.startsWith(base + path.sep);
  const csp = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob: ws://127.0.0.1:${backendPort}; worker-src 'self' blob:; media-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`;
  return async (request) => {
    try {
      const url = new URL(request.url);
      if (
        url.origin !== APP_ORIGIN &&
        `${url.protocol}//${url.host}` !== APP_ORIGIN
      )
        return new Response(null, { status: 403 });
      if (
        url.username ||
        url.password ||
        !["GET", "HEAD"].includes(request.method)
      )
        return new Response(null, { status: 403 });
      const relative = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      if (relative.includes("\0") || relative.includes("\\"))
        return new Response(null, { status: 400 });
      const imported = relative.startsWith("user-assets/");
      const base = await fs.realpath(imported ? importedRoot : root);
      const fileName = imported
        ? relative.slice("user-assets/".length)
        : relative || "index.html";
      if (imported && !/^[a-f0-9-]{36}\.vrm$/.test(fileName))
        return new Response(null, { status: 404 });
      const resolved = path.resolve(base, fileName);
      if (!inside(base, resolved)) return new Response(null, { status: 403 });
      const real = await fs.realpath(resolved);
      if (!inside(base, real) || !(await fs.stat(real)).isFile())
        return new Response(null, { status: 403 });
      const response = await fetchFile(pathToFileURL(real).href, {
        method: request.method,
      });
      const headers = new Headers(response.headers);
      headers.set("Content-Security-Policy", csp);
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, { status: response.status, headers });
    } catch {
      return new Response(null, { status: 404 });
    }
  };
}
