/** Own one backend URL lookup, socket and retry chain for the renderer lifetime. */
export function createBackendConnection({ resolveUrl, createSocket = url => new WebSocket(url),
  onReset, onMessage, onConnected = () => console.log('Connected to Python'),
  onError = error => console.warn('WS error', error), onConnectError = error => console.error('Failed to connect WS:', error),
  onHandshakeTimeout = () => console.warn('[viewer] Python WS handshake stalled; closing and retrying'),
  setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout,
  handshakeMs = 20000, retryMs = 1000, missingUrlRetryMs = 200 }) {
  let attempt = null, current = null, retryTimer = null, connectedOnce = false, disposed = false;
  const owns = request => !disposed && current === request;
  function clearRetry() {
    if (retryTimer !== null) clearTimeoutFn(retryTimer);
    retryTimer = null;
  }
  function schedule(delay) {
    clearRetry();
    if (disposed) return;
    const timer = retryTimer = setTimeoutFn(() => {
      if (disposed || retryTimer !== timer) return;
      retryTimer = null; void connect();
    }, delay);
  }
  function detach(request) {
    if (request.watchdog !== null) clearTimeoutFn(request.watchdog);
    request.watchdog = null;
    request.socket.onopen = request.socket.onmessage = request.socket.onerror = request.socket.onclose = null;
  }
  function retire(request, { close = false, retry = false } = {}) {
    if (!owns(request)) return;
    detach(request); current = null; attempt = null;
    if (close) {
      try { request.socket.close(); } catch (error) { onError(error); }
    }
    onReset();
    if (retry) schedule(retryMs);
  }
  async function connect() {
    if (disposed || attempt || current) return;
    clearRetry();
    const lookup = attempt = {};
    try {
      const url = await resolveUrl(connectedOnce ? { recover: true } : {});
      if (disposed || attempt !== lookup) return;
      if (!url) { attempt = null; schedule(missingUrlRetryMs); return; }
      const request = { socket: createSocket(url), watchdog: null };
      current = request;
      const socket = request.socket;
      socket.binaryType = 'arraybuffer';
      onReset();
      request.watchdog = setTimeoutFn(() => {
        if (!owns(request)) return;
        onHandshakeTimeout();
        // Retire independently of onclose: a stalled native close must not block retries.
        retire(request, { close: true, retry: true });
      }, handshakeMs);
      socket.onopen = () => {
        if (!owns(request)) return;
        if (request.watchdog !== null) clearTimeoutFn(request.watchdog);
        request.watchdog = null; attempt = null;
        if (!connectedOnce) { connectedOnce = true; onConnected(); }
      };
      socket.onmessage = event => {
        if (!owns(request)) return;
        try { Promise.resolve(onMessage(event.data)).catch(onError); }
        catch (error) { onError(error); }
      };
      socket.onerror = error => { if (owns(request)) onError(error); };
      socket.onclose = () => retire(request, { retry: true });
    } catch (error) {
      if (disposed || attempt !== lookup) return;
      if (current) retire(current, { close: true });
      attempt = null; onConnectError(error); schedule(retryMs);
    }
  }
  function dispose() {
    if (disposed) return;
    clearRetry();
    const request = current;
    if (request) retire(request, { close: true });
    disposed = true; attempt = null;
  }
  return { connect, getSocket: () => current?.socket ?? null, dispose };
}
