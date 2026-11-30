const listeners = new Map();
let socket,
  connecting,
  pending = new Map(),
  priorityUntil = 0;
export function onBackendWsEvent(type, callback) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(callback);
  return () => listeners.get(type)?.delete(callback);
}
export function offBackendWsEvent(type, callback) {
  listeners.get(type)?.delete(callback);
}
export async function connectBackendWs() {
  if (socket?.readyState === WebSocket.OPEN) return socket;
  if (connecting) return connecting;
  connecting = window.electronAPI
    .getWebSocketUrl()
    .then(
      (url) =>
        new Promise((resolve, reject) => {
          socket = new WebSocket(typeof url === "string" ? url : url.url);
          socket.onopen = () => resolve(socket);
          socket.onerror = () =>
            reject(
              new Error("Local AI backend is unavailable. Check Python setup."),
            );
          socket.onmessage = (event) => {
            let data;
            try {
              data = JSON.parse(event.data);
            } catch {
              return;
            }
            for (const key of new Set([data.type, data.event, "*"]))
              for (const listener of listeners.get(key) || []) listener(data);
            if (
              data.requestId &&
              pending.has(data.requestId) &&
              /result$/.test(data.type || "")
            ) {
              pending.get(data.requestId).resolve(data);
              pending.delete(data.requestId);
            }
          };
          socket.onclose = () => {
            for (const request of pending.values())
              request.reject(new Error("Local backend disconnected."));
            pending.clear();
            socket = null;
          };
        }),
    )
    .finally(() => {
      connecting = null;
    });
  return connecting;
}
export async function sendBackendMessage(payload) {
  const connection = await connectBackendWs();
  const requestId = payload.requestId || crypto.randomUUID();
  const result = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error("Local model request timed out."));
    }, 600000);
    pending.set(requestId, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
  });
  connection.send(JSON.stringify({ ...payload, requestId }));
  return result;
}
export const requestBackendWsOnce = sendBackendMessage;
export function markUserTurnPriority() {
  priorityUntil = Date.now() + 10000;
}
export function clearUserTurnPriority() {
  priorityUntil = 0;
}
export function isUserTurnPriorityActive() {
  return Date.now() < priorityUntil;
}
export function markTurnStarted() {
  markUserTurnPriority();
}
export function clearTurnPending() {
  clearUserTurnPriority();
}
export function dispatchTurnComplete() {
  clearUserTurnPriority();
}
export const getVoiceInputMode = async () => "local";
export function cancelActiveProactiveTurn() {
  return sendBackendMessage({ type: "cancel_turn" });
}
