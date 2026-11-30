import electron from "electron";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import netServer from "node:net";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createViewerWindow } from "./electron/desktop/viewer-window.js";
import { createCursorTracking } from "./electron/desktop/cursor-tracking.js";
import { registerViewerWindowIpc } from "./electron/desktop/viewer-window-ipc.js";
import {
  createLocalAssetHandler,
  APP_SCHEME,
  APP_ORIGIN,
} from "./electron/security/local-assets.js";

const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  protocol,
  net,
  dialog,
  session,
  desktopCapturer,
} = electron;
const root = path.dirname(fileURLToPath(import.meta.url));
app.setName("AikoMate Open Source");
app.commandLine.appendSwitch("disable-background-networking");
const profile =
  process.env.AIKOMATE_OSS_USER_DATA_DIR ||
  path.join(app.getPath("appData"), "AikoMateOpenSource");
fs.mkdirSync(profile, { recursive: true, mode: 0o700 });
app.setPath("userData", profile);
if (!app.requestSingleInstanceLock()) app.exit(0);
const imports = path.join(profile, "avatars");
fs.mkdirSync(imports, { recursive: true });
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);
const trusted = (event) =>
  event.senderFrame === event.sender.mainFrame &&
  event.senderFrame.url === APP_ORIGIN + "/index.html";
const ipc = {
  handle(channel, handler) {
    ipcMain.handle(channel, (event, ...args) => {
      if (!trusted(event)) throw new Error("Untrusted document");
      return handler(event, ...args);
    });
  },
  on(channel, handler) {
    ipcMain.on(channel, (event, ...args) => {
      if (!trusted(event)) {
        event.returnValue = null;
        return;
      }
      handler(event, ...args);
    });
  },
};
const configPath = path.join(profile, "general_config.json");
const defaults = JSON.parse(
  fs.readFileSync(path.join(root, "general_config.defaults.json"), "utf8"),
);
let config = structuredClone(defaults),
  viewer,
  child,
  backendPort,
  backendReady,
  window;
try {
  config = { ...config, ...JSON.parse(fs.readFileSync(configPath, "utf8")) };
} catch (error) {
  if (error.code !== "ENOENT")
    console.warn("[config] using defaults:", error.message);
}
function localEndpoint(value) {
  const url = new URL(value);
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("Model servers must use an HTTP loopback address.");
  return url.href.replace(/\/$/, "");
}
function save(patch) {
  const next = {
    ...config,
    ...patch,
    aiMode: "local",
    voiceInputMode: "local",
    provider: patch.provider || config.provider || "ollama",
  };
  if (!["ollama", "lmstudio"].includes(next.provider))
    throw new Error("Only local Ollama and LM Studio are supported.");
  for (const provider of ["ollama", "lmstudio"]) {
    const settings = { ...defaults[provider], ...config[provider], ...patch[provider] };
    next[provider] = {
      base_url: localEndpoint(settings.base_url),
      model: settings.model,
    };
  }
  // Retire the old starter without changing the IDs of imported companions.
  const wasStarter = (value) =>
    typeof value === "string" && /(?:^|\/)assets\/vrm\/haruna\.vrm$/i.test(value);
  if (wasStarter(next.avatar)) delete next.avatar;
  const avatars = Array.isArray(next.avatars) ? next.avatars : [];
  next.avatars = avatars.filter((entry) => entry?.id &&
    !wasStarter(entry.avatarPath || entry.avatar || entry.path));
  if (!next.avatars.some((entry) => entry.id === next.focusedAvatarId))
    next.focusedAvatarId = next.avatars[0]?.id ?? null;
  const temp = configPath + "." + crypto.randomUUID() + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(next, null, 2), { mode: 0o600 });
  fs.renameSync(temp, configPath);
  config = next;
  if (window && !window.isDestroyed())
    window.webContents.send("json-updated", { generalConfig: config });
  return structuredClone(config);
}
save({});
ipc.handle("get-general-config", () => structuredClone(config));
ipc.handle("update-general-config", (_event, patch) => save(patch || {}));
ipc.handle("import-avatar", async () => {
  const selected = await dialog.showOpenDialog(window, {
    properties: ["openFile"],
    filters: [{ name: "VRM avatar", extensions: ["vrm"] }],
  });
  if (selected.canceled || !selected.filePaths[0]) return null;
  const source = selected.filePaths[0];
  const fd = fs.openSync(source, "r");
  const invalid = () => new Error("Choose a valid VRM 0 or VRM 1 file.");
  try {
    // A GLB header alone also accepts ordinary 3D models with no VRM rig.
    const header = Buffer.alloc(20);
    if (
      fs.readSync(fd, header, 0, header.length, 0) !== header.length ||
      header.toString("ascii", 0, 4) !== "glTF" ||
      header.readUInt32LE(4) !== 2 ||
      header.readUInt32LE(8) !== fs.fstatSync(fd).size ||
      header.toString("ascii", 16, 20) !== "JSON"
    ) throw invalid();
    const jsonLength = header.readUInt32LE(12);
    if (jsonLength > header.readUInt32LE(8) - header.length) throw invalid();
    const bytes = Buffer.alloc(jsonLength);
    if (fs.readSync(fd, bytes, 0, jsonLength, header.length) !== jsonLength)
      throw invalid();
    let model;
    try {
      model = JSON.parse(bytes.toString("utf8"));
    } catch {
      throw invalid();
    }
    if (!(model?.extensions?.VRM?.humanoid || model?.extensions?.VRMC_vrm?.humanoid))
      throw invalid();
  } finally {
    fs.closeSync(fd);
  }
  const id = crypto.randomUUID();
  const destination = path.join(imports, id + ".vrm");
  const url = `${APP_ORIGIN}/user-assets/${id}.vrm`;
  const avatar = {
    id,
    name: path.basename(source, path.extname(source)),
    avatar: url,
    avatarPath: url,
    path: url,
    intimacy: 1,
    petProgress: 0,
    position: { x: Math.min(1.8, config.avatars.length * 0.9), y: 0, z: 0 },
    stats: { hunger: 80, thirst: 80, energy: 80 },
  };
  fs.copyFileSync(source, destination);
  try {
    return save({ avatars: [...config.avatars, avatar], focusedAvatarId: id });
  } catch (error) {
    fs.rmSync(destination, { force: true });
    throw error;
  }
});
ipc.handle("capture-local-image", async () => {
  const sources = await desktopCapturer.getSources({
    types: ["screen", "window"],
    thumbnailSize: { width: 1280, height: 720 },
  });
  const available = sources
    .filter((source) => !source.thumbnail.isEmpty())
    .slice(0, 12);
  if (!available.length)
    throw new Error(
      "No screen/window capture is available. Check OS permission.",
    );
  const selection = await dialog.showMessageBox(window, {
    type: "question",
    message: "Choose an image to attach to your local model request",
    buttons: ["Cancel", ...available.map((source) => source.name)],
    cancelId: 0,
    defaultId: 0,
    noLink: true,
  });
  if (!selection.response) return null;
  return available[selection.response - 1].thumbnail.toPNG().toString("base64");
});
const sessionToken = crypto.randomBytes(32).toString("hex");
function startBackend() {
  if (backendReady) return backendReady;
  backendReady = new Promise((resolve, reject) => {
    const python =
      process.env.AIKOMATE_PYTHON ||
      (fs.existsSync(
        path.join(
          root,
          "myenv",
          process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
        ),
      )
        ? path.join(
            root,
            "myenv",
            process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
          )
        : process.platform === "win32"
          ? "python"
          : "python3");
    child = spawn(python, ["-u", path.join(root, "python/app.py")], {
      cwd: root,
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONDONTWRITEBYTECODE: "1",
        HF_HUB_OFFLINE: "1",
        HF_HUB_DISABLE_TELEMETRY: "1",
        AIKOMATE_USER_DATA_DIR: profile,
        AIKOMATE_SESSION_TOKEN: sessionToken,
        AIKOMATE_BACKEND_PORT: String(backendPort),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            "Local Python backend did not start. Run the Python setup in the README.",
          ),
        ),
      15000,
    );
    child.stdout.on("data", (data) => {
      output += data.toString();
      let end;
      while ((end = output.indexOf("\n")) >= 0) {
        const line = output.slice(0, end);
        output = output.slice(end + 1);
        try {
          if (JSON.parse(line).event === "listening") {
            clearTimeout(timer);
            resolve();
          }
        } catch {}
      }
    });
    child.stderr.on("data", (data) =>
      console.error("[local backend]", data.toString().trim()),
    );
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
      backendReady = null;
    });
    child.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("Local Python backend stopped. Check Python setup."));
      backendReady = null;
      child = null;
    });
  });
  return backendReady;
}
ipc.handle("get-ws-url", async () => {
  await startBackend();
  return `ws://127.0.0.1:${backendPort}/?session=${sessionToken}`;
});
ipc.on("quit-app", () => app.quit());
const tracking = createCursorTracking({ screen });
ipc.on("get-taskbars", (event) => {
  event.returnValue = [];
});
ipc.on("get-window-tops", (event) => {
  event.returnValue = [];
});
ipc.handle("get-taskbars-async", () => []);
ipc.handle("get-window-tops-async", () => []);
ipc.handle("get-global-mouse-async", () => screen.getCursorScreenPoint());
function attachSafeNavigation(contents) {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event, url) => {
    if (url !== APP_ORIGIN + "/index.html") event.preventDefault();
  });
  contents.on("will-attach-webview", (event) => event.preventDefault());
}
app.on("web-contents-created", (_event, contents) =>
  attachSafeNavigation(contents),
);
app
  .whenReady()
  .then(async () => {
    backendPort = await new Promise((resolve) => {
      const server = netServer.createServer();
      server.listen(0, "127.0.0.1", () => {
        const port = server.address().port;
        server.close(() => resolve(port));
      });
    });
    protocol.handle(
      APP_SCHEME,
      createLocalAssetHandler({
        root: path.join(root, "renderer"),
        importedRoot: imports,
        backendPort,
        fetchFile: (url, options) => net.fetch(url, options),
      }),
    );
    session.defaultSession.setPermissionRequestHandler(
      (_contents, permission, callback) =>
        callback(
          permission === "media" &&
            _contents.getURL() === APP_ORIGIN + "/index.html",
        ),
    );
    viewer = createViewerWindow({
      BrowserWindow,
      screen,
      isDev: true,
      devUrl: APP_ORIGIN + "/index.html",
      rendererFile: "",
      getIcon: () => undefined,
      webPreferences: {
        preload: path.join(root, "preload.cjs"),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        webSecurity: true,
        backgroundThrottling: false,
      },
      onWindow: (value) => {
        window = value;
        if (!value) tracking.stop();
      },
    });
    registerViewerWindowIpc({ ipc, viewer, tracking, screen });
    viewer.create();
  })
  .catch((error) => {
    console.error(error);
    app.quit();
  });
app.on("before-quit", () => {
  tracking.stop();
  child?.kill();
});
app.on("window-all-closed", () => app.quit());
