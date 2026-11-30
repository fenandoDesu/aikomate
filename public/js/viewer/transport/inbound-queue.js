/** Ordered payload handling with per-frame error recovery and connection-owned cancellation. */
export function createInboundQueue({ onJson, onBinary, onError = error => console.warn('WS payload handling failed:', error),
  getBinaryContext = () => undefined,
  decodeBinary = payload => payload instanceof ArrayBuffer ? payload : payload.arrayBuffer() }) {
  const newSession = () => ({ items: [], current: null, running: false, active: true });
  let session = newSession(), disposed = false;
  async function drain(owner) {
    try {
      while (owner.active && owner.items.length) {
        const item = owner.current = owner.items.shift(), { payload } = item;
        try {
          if (typeof payload === 'string') {
            await onJson(JSON.parse(payload));
          } else if (payload instanceof ArrayBuffer || (typeof Blob !== 'undefined' && payload instanceof Blob)) {
            const context = getBinaryContext();
            const buffer = await decodeBinary(payload);
            // A slow Blob from a closed connection must not reach a replacement stream.
            if (owner.active) await onBinary(buffer, context);
          }
        } catch (error) {
          if (owner.active) {
            try { onError(error); } catch { /* A diagnostic observer cannot stall the wire queue. */ }
          }
        } finally {
          owner.current = null; item.complete();
        }
      }
    } finally { owner.running = false; }
  }
  function reset() {
    session.active = false;
    session.current?.complete();
    for (const item of session.items) item.complete();
    session.items.length = 0;
    session = newSession();
  }
  function enqueue(payload) {
    if (disposed) return Promise.resolve();
    const owner = session;
    return new Promise(complete => {
      owner.items.push({ payload, complete });
      if (!owner.running) { owner.running = true; void drain(owner); }
    });
  }
  return { enqueue, reset, dispose() { reset(); disposed = true; } };
}
