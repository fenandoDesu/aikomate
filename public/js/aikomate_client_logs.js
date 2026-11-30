const STORAGE_KEY = "aikomate_client_log_ring_v1";
const MAX_LINES = 200;
const MAX_STORE_CHARS = 120000;

function readLines() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLines(lines) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // ignore quota / private mode
  }
}

/** Append one log line (callers may include their own timestamps). */
export function appendAikoMateClientLog(line) {
  const text = typeof line === "string" ? line.trimEnd() : String(line);
  if (!text) return;

  let lines = readLines();
  lines.push(text);
  while (lines.length > MAX_LINES) lines.shift();

  let total = lines.reduce((a, l) => a + l.length + 1, 0);
  while (total > MAX_STORE_CHARS && lines.length > 1) {
    lines.shift();
    total = lines.reduce((a, l) => a + l.length + 1, 0);
  }
  writeLines(lines);
}

/** Join stored lines for API `logs` (default cap matches server max). */
export function getAikoMateClientLogText(maxLen = 50000) {
  const text = readLines().join("\n");
  if (text.length <= maxLen) return text;
  return text.slice(-maxLen);
}

export function clearAikoMateClientLogs() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
