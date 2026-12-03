// Inkbound networking: connects to Claude's live `room` (who has the page open right now),
// `user` (who you are) and `db` (your saved profile). #mock uses a local BroadcastChannel stand-in for testing.
window.InkNet = (function () {
  function mockRoom() {
    const me = Math.random().toString(36).slice(2, 10);
    function makeRoom(name) {
      const bc = new BroadcastChannel('ink-mock-' + name);
      const peers = new Map(); let mine = {}; const subs = new Set(); let last = [];
      const self = () => ({ peer: me, isMe: true, guest: false, presence: Object.freeze({ ...mine }), updatedAt: Date.now() });
      const snapshot = () => Object.freeze([self(), ...[...peers.values()].map(p => Object.freeze({ peer: p.peer, isMe: false, guest: false, presence: p.presence, updatedAt: p.at }))]);
      const deliver = () => { last = snapshot(); for (const f of subs) f({ peers: last }); };
      const send = () => bc.postMessage({ peer: me, presence: mine });
      const iv = setInterval(() => { send(); const now = Date.now(); for (const [k, p] of peers) if (now - p.at > 6000) { peers.delete(k); deliver(); } }, 400);
      bc.onmessage = e => { const m = e.data; if (m.peer === me) return; if (m.bye) { if (peers.delete(m.peer)) deliver(); return; } peers.set(m.peer, { peer: m.peer, presence: Object.freeze(m.presence), at: Date.now() }); deliver(); };
      let pend = null;
      return {
        name,
        presence(patch) { for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; } if (!pend) pend = setTimeout(() => { pend = null; send(); deliver(); }, 30); return Promise.resolve(); },
        peers: () => (last.length ? last : snapshot()),
        onPeers(fn) { subs.add(fn); setTimeout(() => deliver(), 0); return () => subs.delete(fn); },
        emit: () => Promise.resolve(), on: () => () => {},
        leave() { clearInterval(iv); bc.postMessage({ peer: me, bye: 1 }); bc.close(); subs.clear(); return Promise.resolve(); },
      };
    }
    const lobby = makeRoom('lobby'); const rooms = new Map();
    lobby.join = async n => { if (!rooms.has(n)) rooms.set(n, makeRoom(n)); return rooms.get(n); };
    return lobby;
  }
  const wait = ms => new Promise(r => setTimeout(() => r(null), ms));
  async function use(name) {
    try { return await Promise.race([window.claude.use(name), wait(10000)]); } catch (e) { return null; }
  }
  async function connect() {
    if (location.hash.indexOf('mock') >= 0) return { room: mockRoom(), user: null, db: null, mock: true };
    for (let i = 0; i < 15 && !(window.claude && window.claude.use); i++) await wait(200);
    if (!(window.claude && window.claude.use)) return { room: null, user: null, db: null };
    const [room, user, db] = await Promise.all([use('room'), use('user'), use('db')]);
    return { room, user, db };
  }
  return { connect, mockRoom };
})();
