/** Route accepted backend messages after the speech gate has admitted them.
 * Avatar identity comes from each update; asynchronous persistence must never
 * roll the local roster back or overwrite another avatar's dashboard state.
 */
export function createBackendEvents({ speechEvents, controller, reaction,
  roster, active, persist }) {
  let disposed = false;
  function intimacy(data) {
    const current = active();
    const level = Number(data.intimacy) || current.state.level;
    const id = data.avatar_id || data.avatarId || current.id;
    // Update the roster before config IPC: dashboard refreshes can run while
    // that asynchronous write is still pending.
    if (id) roster.write(roster.read().map(avatar => avatar?.id === id
      ? { ...avatar, intimacy: level, petProgress: 0 } : avatar));
    if (!current.id || current.id === id) {
      current.state.level = level;
      current.state.petProgress = 0;
    }
    persist({ intimacy: level, petProgress: 0, intimacyAvatarId: id });
  }
  function dispatch(type, data) {
    if (disposed) return;
    if (speechEvents.has(type)) { controller()?.handleSpeechEvent(type, data); return; }
    switch (type) {
      case 'reaction': reaction(data); break;
      case 'intimacy_update': intimacy(data); break;
    }
  }
  return { dispatch, dispose() { disposed = true; } };
}
