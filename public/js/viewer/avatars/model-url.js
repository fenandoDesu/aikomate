/** Repair the old packaged VRM location before URL classification. */
export function repairAsarAvatarPath(value) {
  if (!value || typeof value !== 'string') return value;
  const path = value.trim().replace(/\\/g, '/');
  if (path.includes('.asar') && /\/assets\/vrm\//.test(path) && !/\/public\/assets\/vrm\//.test(path)) {
    return path.replace(/\/assets\/vrm\//, '/public/assets/vrm/');
  }
  return value.trim();
}

/** Convert stored avatar locations for Three's loader. Explicit URLs retain
 * their query/fragment contract; absolute filesystem paths encode literal
 * percent signs, # and ? rather than interpreting them as URL syntax.
 */
export function resolveAvatarModelUrl(value, { documentUrl, platform } = {}) {
  if (!value || typeof value !== 'string') return value;
  const path = repairAsarAvatarPath(value.trim());
  if (/^(?:https?:\/\/|blob:|data:|file:)/i.test(path)) return path;
  const normalized = path.replace(/\\/g, '/');
  const drive = /^[A-Za-z]:\//.test(normalized);
  const unc = value.trim().startsWith('\\\\') || (platform === 'win32' && normalized.startsWith('//'));
  if (drive || normalized.startsWith('/')) {
    try {
      // URL pathname assignment escapes path delimiters, but treats existing
      // % escapes as encoded. A filesystem percent is always literal here.
      if (unc) {
        const [host, ...segments] = normalized.slice(2).split('/');
        const url = new URL(`file://${host}/`);
        url.pathname = '/' + segments.join('/').replace(/%/g, '%25');
        return url.href;
      }
      const url = new URL('file:///');
      url.pathname = normalized.replace(/%/g, '%25');
      return url.href;
    } catch { return path; }
  }
  // Inventory-relative URLs resolve inside public/ or renderer/, preserving
  // the stored asset convention rather than escaping above that directory.
  const relative = normalized.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  try { return new URL(relative, new URL('./', documentUrl)).href; }
  catch { return path; }
}
