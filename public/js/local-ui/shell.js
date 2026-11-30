import { loadGeneralConfig, saveGeneralConfigPatch } from "./config.js";
import { sendBackendMessage, connectBackendWs } from "./transport.js";
let panel, button, config;
const value = (tag, text, parent) => {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
};
function field(parent, name, initial, type = "text") {
  const label = value("label", name, parent),
    input = document.createElement(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") input.type = type;
  input.value = initial ?? "";
  label.append(input);
  return input;
}
async function mountShell() {
  if (panel) return panel;
  config = await loadGeneralConfig();
  button = value("button", "AikoMate", document.body);
  button.className = "local-launcher";
  button.onclick = toggleHomeIsland;
  panel = value("section", "", document.body);
  panel.className = "local-panel";
  const heading = value("header", "", panel);
  value("strong", "AikoMate · Local AI", heading);
  const close = value("button", "Hide", heading);
  close.onclick = closeHomeIsland;
  const drag = { x: 0, y: 0, left: 0, top: 0, active: false };
  heading.onpointerdown = (event) => {
    if (event.target.closest("button")) return;
    Object.assign(drag, {
      x: event.clientX,
      y: event.clientY,
      left: panel.offsetLeft,
      top: panel.offsetTop,
      active: true,
    });
    heading.setPointerCapture(event.pointerId);
  };
  heading.onpointermove = (event) => {
    if (drag.active) {
      panel.style.left = `${drag.left + event.clientX - drag.x}px`;
      panel.style.top = `${drag.top + event.clientY - drag.y}px`;
    }
  };
  heading.onpointerup = () => {
    drag.active = false;
  };
  const roster = value("div", "", panel);
  const emptyScene = value("p", "Import a VRM to add a desktop companion.", roster);
  const avatarLabel = value("label", "Character", roster);
  const avatarSelect = value("select", "", avatarLabel);
  avatarSelect.onchange = async () => {
    try {
      updateRoster(await saveGeneralConfigPatch({ focusedAvatarId: avatarSelect.value }));
    } catch (error) {
      status.textContent = error.message;
    }
  };
  const importButton = value("button", "Import VRM", roster);
  importButton.onclick = async () => {
    importButton.disabled = true;
    try {
      const updated = await window.electronAPI.importAvatar();
      if (updated) {
        updateRoster(updated);
        status.textContent = "Character imported.";
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      importButton.disabled = false;
    }
  };
  const transcript = value("div", "", panel);
  transcript.className = "local-messages";
  let attachedImage = null;
  const groupLabel = value("label", "Group reply (up to 4 avatars) ", panel);
  const group = document.createElement("input");
  group.type = "checkbox";
  groupLabel.append(group);
  const attach = value("button", "Attach screen/window", panel);
  attach.onclick = async () => {
    try {
      attachedImage = await window.electronAPI.captureLocalImage();
      attach.textContent = attachedImage
        ? "Image attached — click to replace"
        : "Attach screen/window";
    } catch (error) {
      status.textContent = error.message;
    }
  };
  const input = field(panel, "Message", "", "textarea");
  const send = value("button", "Send", panel),
    status = value("p", "", panel);
  status.setAttribute("role", "status");
  const stop = value("button", "Stop reply", panel);
  stop.onclick = () => {
    void sendBackendMessage({ type: "cancel_turn" }).catch((error) => {
      status.textContent = error.message;
    });
  };
  send.onclick = async () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    value("p", `You: ${text}`, transcript);
    send.disabled = true;
    status.textContent = "Thinking locally…";
    try {
      const result = await sendBackendMessage({
        type: group.checked ? "submit_group_turn" : "submit_text_turn",
        text,
        ...(attachedImage ? { image: attachedImage } : {}),
      });
      if (!result.ok)
        throw new Error(
          result.error || result.message || "Local request failed.",
        );
      value(
        "p",
        `Companion: ${result.reply_text || result.speech || ""}`,
        transcript,
      );
      status.textContent = result.speechWarning || "Ready";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      send.disabled = false;
    }
  };
  let recorder, stream;
  const microphone = value("button", "Record voice", panel);
  microphone.onclick = async () => {
    if (recorder?.state === "recording") {
      recorder.stop();
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        microphone.textContent = "Record voice";
        send.disabled = true;
        status.textContent = "Transcribing locally…";
        try {
          const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
          let raw = "";
          for (let offset = 0; offset < bytes.length; offset += 32768)
            raw += String.fromCharCode(
              ...bytes.subarray(offset, offset + 32768),
            );
          const result = await sendBackendMessage({
            type: "submit_audio_turn",
            audio: btoa(raw),
          });
          if (!result.ok)
            throw new Error(result.error || "Local transcription failed.");
          value("p", `You: ${result.transcript}`, transcript);
          value("p", `Companion: ${result.reply_text}`, transcript);
          status.textContent = result.speechWarning || "Ready";
        } catch (error) {
          status.textContent = error.message;
        } finally {
          send.disabled = false;
        }
      };
      recorder.start();
      microphone.textContent = "Stop recording";
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      status.textContent = error.message;
    }
  };
  const settings = value("details", "", panel);
  value("summary", "Local AI & character settings", settings);
  const provider = value("select", "", settings);
  for (const name of ["ollama", "lmstudio"]) {
    const option = value(
      "option",
      name === "ollama" ? "Ollama" : "LM Studio",
      provider,
    );
    option.value = name;
  }
  provider.value = config.provider || "ollama";
  const endpoint = field(
    settings,
    "Local server URL",
    config[provider.value]?.base_url || "http://127.0.0.1:11434",
  );
  const model = field(settings, "Model", config[provider.value]?.model || "");
  provider.onchange = () => {
    endpoint.value =
      config[provider.value]?.base_url ||
      (provider.value === "ollama"
        ? "http://127.0.0.1:11434"
        : "http://127.0.0.1:1234/v1");
    model.value = config[provider.value]?.model || "";
  };
  const name = field(settings, "Character name", config.name || "AikoMate");
  const personality = field(
    settings,
    "Personality",
    config.currentPersonality || "",
    "textarea",
  );
  const voice = value("select", "", settings);
  for (const engine of ["none", "kokoro", "pocket"]) {
    const option = value(
      "option",
      engine === "none" ? "Text only" : engine,
      voice,
    );
    option.value = engine;
  }
  voice.value = config.tts?.engine || "none";
  const quality = field(
    settings,
    "Rendering quality (0–3)",
    config.quality ?? 3,
    "number",
  );
  quality.min = 0;
  quality.max = 3;
  const performance = field(
    settings,
    "Performance level (0–3)",
    config.performance ?? 3,
    "number",
  );
  performance.min = 0;
  performance.max = 3;
  const save = value("button", "Save settings", settings);
  save.onclick = async () => {
    try {
      config = await saveGeneralConfigPatch({
        quality: Math.max(0, Math.min(3, Number(quality.value))),
        performance: Math.max(0, Math.min(3, Number(performance.value))),
        provider: provider.value,
        [provider.value]: { base_url: endpoint.value, model: model.value },
        ...(config.focusedAvatarId
          ? { avatars: config.avatars.map((avatar) =>
              avatar.id === config.focusedAvatarId
                ? { ...avatar, name: name.value, personality: personality.value }
                : avatar,
            ) }
          : { name: name.value, currentPersonality: personality.value }),
        tts: { ...config.tts, engine: voice.value },
      });
      status.textContent =
        "Settings saved. Local models and optional voice packages must be installed.";
    } catch (error) {
      status.textContent = error.message;
    }
  };
  function updateRoster(next) {
    const previousFocus = config.focusedAvatarId;
    config = next;
    const avatars = config.avatars;
    const focused = avatars.find((avatar) => avatar.id === config.focusedAvatarId);
    const existing = avatarSelect.options;
    if (avatars.length !== existing.length || avatars.some((avatar, index) =>
      existing[index].value !== avatar.id ||
      existing[index].text !== (avatar.name || avatar.id)
    )) {
      avatarSelect.replaceChildren(...avatars.map((avatar) =>
        new Option(avatar.name || avatar.id, avatar.id)
      ));
    }
    avatarSelect.value = config.focusedAvatarId || "";
    avatarLabel.hidden = !avatars.length;
    emptyScene.hidden = avatars.length > 0;
    group.disabled = avatars.length < 2;
    if (group.disabled) group.checked = false;
    if (previousFocus !== config.focusedAvatarId) {
      name.value = focused?.name || config.name || "AikoMate";
      personality.value = focused?.personality || config.currentPersonality || "";
    }
  }

  updateRoster(config);
  const initialAvatar = config.avatars.find((avatar) => avatar.id === config.focusedAvatarId);
  if (initialAvatar) {
    name.value = initialAvatar.name;
    personality.value = initialAvatar.personality || "";
  }
  window.electronAPI.onJsonUpdated(({ generalConfig }) => updateRoster(generalConfig));
  const quit = value("button", "Quit AikoMate", panel);
  quit.onclick = () => window.electronAPI.quitApp();
  void connectBackendWs().catch((error) => {
    status.textContent = error.message;
  });
  return panel;
}
export async function openHomeIsland() {
  await initHomeIslandShell();
  panel.hidden = false;
}
export function closeHomeIsland() {
  if (panel) panel.hidden = true;
}
export function toggleHomeIsland() {
  if (!panel || panel.hidden) void openHomeIsland();
  else closeHomeIsland();
}
export const isHomeIslandVisible = () => Boolean(panel && !panel.hidden);
export const getHomeIslandMode = () =>
  isHomeIslandVisible() ? "open" : "closed";
export const isHomeIslandPanelTarget = (target) =>
  Boolean(target?.closest?.(".local-panel, .local-launcher, .local-error"));
export const isHomeIslandDropZoneVisible = () => false;
export function refreshHomeIslandDropZonePosition() {}

let mounting;
export function initHomeIslandShell() {
  return (mounting ||= mountShell());
}
