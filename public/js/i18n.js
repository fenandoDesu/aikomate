/** English fallback strings for the local edition; no account/store catalogue. */
function t(key, fallback = "", values = {}) {
  if (fallback && typeof fallback === "object") {
    values = fallback;
    fallback = "";
  }
  const source = String(fallback || key);
  return source.replace(/\{(\w+)\}/g, (_match, name) =>
    String(values[name] ?? `{${name}}`),
  );
}
let language = "en";
window.i18n = {
  t,
  applyI18n() {},
  normalizeLanguage: (value) => String(value || "en"),
  getLanguage: () => language,
  getLanguageFromConfig: (config) => config?.language || "en",
  setLanguage: (value) => {
    language = String(value || "en");
  },
  initI18n: async () => {},
};
window.i18nReady = Promise.resolve();
