export const loadGeneralConfig = () => window.electronAPI.getGeneralConfig();
export const saveGeneralConfigPatch = (patch) =>
  window.electronAPI.updateGeneralConfig(patch);
export const buildSettingsPatch = (fields) => ({ ...fields });
export const buildAiPatch = (fields) => ({
  ...fields,
  aiMode: "local",
  voiceInputMode: "local",
});
export const normalizeGeneralConfig = (value) =>
  value?.generalConfig || value || {};
