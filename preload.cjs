const { contextBridge, ipcRenderer } = require("electron");
const subscribe = (channel) => (callback) => {
  const handler = (_event, data) => callback(data);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};
contextBridge.exposeInMainWorld("electronAPI", {
  platform: process.platform,
  captureLocalImage: () => ipcRenderer.invoke("capture-local-image"),
  getGeneralConfig: () => ipcRenderer.invoke("get-general-config"),
  updateGeneralConfig: (patch) =>
    ipcRenderer.invoke("update-general-config", patch),
  onJsonUpdated: subscribe("json-updated"),
  getWebSocketUrl: () => ipcRenderer.invoke("get-ws-url"),
  importAvatar: () => ipcRenderer.invoke("import-avatar"),
  getGlobalMousePos: () => ipcRenderer.sendSync("get-global-mouse"),
  getTaskbars: () => ipcRenderer.sendSync("get-taskbars"),
  getWindowTops: () => ipcRenderer.sendSync("get-window-tops"),
  getTaskbarsAsync: () => ipcRenderer.invoke("get-taskbars-async"),
  getWindowTopsAsync: () => ipcRenderer.invoke("get-window-tops-async"),
  getWindowBounds: () => ipcRenderer.sendSync("get-window-bounds"),
  getInitialWindowBounds: () => ipcRenderer.invoke("get-window-bounds-async"),
  getDisplays: () => ipcRenderer.sendSync("get-displays"),
  getDisplaysAsync: () => ipcRenderer.invoke("get-displays-async"),
  onWindowBounds: subscribe("window-bounds"),
  onGlobalMouse: subscribe("global-mouse"),
  startGlobalTracking: () => ipcRenderer.send("start-global-tracking"),
  stopGlobalTracking: () => ipcRenderer.send("stop-global-tracking"),
  setGlobalTrackingActive: (active) =>
    ipcRenderer.send("set-global-tracking-active", active),
  setClickLock: (locked) => ipcRenderer.invoke("set-click-lock", locked),
  restartRenderWindow: () => ipcRenderer.send("restart-render-window"),
  quitApp: () => ipcRenderer.send("quit-app"),
});
