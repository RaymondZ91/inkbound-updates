// Inkbound — a hand-drawn ink platformer with an online lobby and party multiplayer.
(function () {
'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
let W = 0, H = 0, DPR = 1, S = 1;
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; S = Math.max(.55, Math.min(H / 640, W / 560)); }
addEventListener('resize', resize); resize();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const T = 40, VERSION = 2;

/* ============ hand-drawn helpers ============ */
const hash = n => { n = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return n - Math.floor(n); };
let boil = 0; const J = s => hash(s + boil * 17.31) * 2 - 1;
const INK = '#18181e';
function polyPath(pts, c = ctx) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function edge(pts, x1, y1, x2, y2, s, a) { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 38)); for (let i = 0; i < n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t + J(s + i * 7.1) * a, y1 + (y2 - y1) * t + J(s + i * 3.3 + 50) * a]); } }
function rectPts(x, y, w, h, s, a = 1.8) { const p = []; edge(p, x, y, x + w, y, s, a); edge(p, x + w, y, x + w, y + h, s + 100, a); edge(p, x + w, y + h, x, y + h, s + 200, a); edge(p, x, y + h, x, y, s + 300, a); return p; }
function sketchRect(x, y, w, h, s, fill, lw = 3) { polyPath(rectPts(x, y, w, h, s)); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
function line(x1, y1, x2, y2, s, lw = 3, col = INK, a = 1.5) { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 30)); ctx.beginPath(); ctx.moveTo(x1 + J(s) * a, y1 + J(s + 1) * a); for (let i = 1; i <= n; i++) { const t = i / n; ctx.lineTo(x1 + (x2 - x1) * t + J(s + i * 5) * a, y1 + (y2 - y1) * t + J(s + i * 9) * a); } ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); }
function blob(x, y, r, s, fill, lw = 3, n = 14) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r + J(s + i) * r * .07; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } polyPath(p); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); } }
function glowAt(x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ============ areas ============ */
const AREA = {
  gutter: { bg: '#4a5574', far: 'rgba(22,27,46,.4)', mid: 'rgba(12,15,28,.6)', fog: 'rgba(74,85,116,', rock: '#1c2133', hatch: 'rgba(160,180,230,.13)', edge: '#8fa3d6', mote: '200,215,255', sil: 'bottle' },
  margins: { bg: '#ad9c7e', far: 'rgba(70,52,38,.3)', mid: 'rgba(42,30,20,.5)', fog: 'rgba(173,156,126,', rock: '#33261d', hatch: 'rgba(255,230,190,.12)', edge: '#e8cf9e', mote: '255,245,220', sil: 'pencil' },
  works: { bg: '#94705a', far: 'rgba(70,35,25,.32)', mid: 'rgba(38,18,12,.55)', fog: 'rgba(148,112,90,', rock: '#2b1b16', hatch: 'rgba(255,200,170,.12)', edge: '#e0a07a', mote: '255,215,180', sil: 'gear' },
  spire: { bg: '#6a648c', far: 'rgba(28,22,52,.38)', mid: 'rgba(16,12,34,.6)', fog: 'rgba(106,100,140,', rock: '#1b162d', hatch: 'rgba(210,200,255,.12)', edge: '#c9bdf2', mote: '230,220,255', sil: 'spire', moon: true },
  void: { bg: '#07060d', far: 'rgba(20,16,40,.5)', mid: 'rgba(10,8,20,.7)', fog: 'rgba(40,30,80,', rock: '#15121f', hatch: 'rgba(150,130,255,.1)', edge: '#8c7cd6', mote: '170,150,255', sil: 'spire' },
  cave: { bg: '#1a1b26', far: 'rgba(0,0,0,.4)', mid: 'rgba(0,0,0,.6)', fog: 'rgba(30,32,48,', rock: '#0f1018', hatch: 'rgba(120,140,200,.08)', edge: '#4b5680', mote: '140,255,200', sil: 'bottle' },
  plaza: { bg: '#5b5577', far: 'rgba(30,24,50,.35)', mid: 'rgba(18,14,30,.55)', fog: 'rgba(91,85,119,', rock: '#221d33', hatch: 'rgba(255,220,180,.1)', edge: '#e8c48f', mote: '255,220,160', sil: 'spire', moon: true },
};

/* ============ world: stages of rooms ============ */
const STAGES = [
  { name: 'The Ink Gutter', sub: 'where spilled things settle', boss: 'eraser' },
  { name: 'The Margins', sub: 'notes nobody finished', boss: 'stapler' },
  { name: 'The Crown Spire', sub: 'the top of the notebook', boss: 'king' },
];
// Stepping platforms added so every adventure jump is comfortable (room index: [x, y, width, tile]).
const EXTRA = {
  1: [[4,15,3,"="], [19,15,3,"="], [29,12,3,"="]],
  2: [[14,19,3,"="], [19,17,3,"="], [18,14,3,"="], [19,10,3,"="]],
  3: [[2,15,3,"="]],
  7: [[2,15,3,"="], [24,12,3,"="]],
  8: [[1,27,3,"="], [1,25,3,"="], [4,21,3,"="], [2,17,3,"="], [2,15,3,"="]],
  9: [[19,15,3,"="]],
  10: [[13,23,3,"="], [14,15,3,"="], [6,12,3,"="], [8,8,3,"="]],
  15: [[12,28,3,"="], [13,11,3,"="]],
  16: [[8,12,3,"="]],
  17: [[17,9,3,"="]]
};
// Benches: an ink fountain at a reachable spot in each adventure level. Resting there heals you and saves the checkpoint.
const BENCH = { 0: [20, 14], 1: [24, 13], 2: [19, 16], 3: [24, 12], 7: [21, 16], 8: [9, 28], 9: [22, 13], 10: [14, 22], 14: [20, 9], 15: [12, 27], 16: [16, 13], 17: [11, 28] };
const ROOMS = [];
function makeRoom(stage, kind, w, h, area, fn) {
  const g = []; for (let j = 0; j < h; j++) { const r = []; for (let i = 0; i < w; i++) r.push(i === 0 || j === 0 || i === w - 1 || j === h - 1 ? '#' : '.'); g.push(r); }
  const R = { stage, kind, w, h, area, g, signs: [], spawns: [], spinners: [], movers: [], start: { x: 2, y: h - 2 }, boss: null };
  const api = { voidRoom() { R.isVoid = true; }, f(x, y, w, h, c = '#') { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = c; }, s(x, y, c) { g[y][x] = c; }, sign(x, y, t) { R.signs.push({ x, y, t }); }, start(x, y) { R.start = { x, y }; }, door(x, y) { g[y][x] = 'E'; g[y - 1][x] = 'E'; }, boss(b) { R.boss = b; } };
  fn(api);
  let si = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = g[j][i];
    if ('bftg$S'.includes(c)) { R.spawns.push({ c, x: i * T, y: j * T, id: 's' + R.spawns.length }); g[j][i] = '.'; }
    if (c === 'O') { const easy = kind === 'park' ? 1 : .7; R.spinners.push({ cx: i * T + 20, cy: j * T + 20, len: kind === 'park' ? 100 : 80, spd: (si++ % 2 ? -1.9 : 1.7) * easy }); g[j][i] = '.'; }
    if (c === 'P') { const k = R.movers.length; R.movers.push({ ox: i * T, oy: j * T, x: i * T, y: j * T, py: j * T, w: 3 * T, h: 16, dx: 0, dy: -3 * T, per: 3.6 + (k % 3) * .6, vx: 0, vy: 0, id: k, pillar: true }); g[j][i] = '.'; }
    if (c === 'H' || c === 'I') { const k = R.movers.length; R.movers.push({ ox: i * T, oy: j * T, x: i * T, y: j * T, py: j * T, w: 3 * T, h: 16, dx: c === 'H' ? 5 * T : 0, dy: c === 'I' ? -4 * T : 0, per: 3.2 + (k % 3) * .5, vx: 0, vy: 0, id: k }); g[j][i] = '.'; } }
  return R;
}
const LORE_PREP = ['the eraser ate the first page. it never stopped being hungry.', 'the stapler was a pencil case once. it still remembers.', 'the Ink King wrote all of this. the ink is his tears.'];
function prepRoom(stage, area) { return makeRoom(stage, 'prep', 30, 14, area, r => { r.f(1, 1, 28, 2); r.start(2, 12); r.s(4, 12, 'S'); r.s(17, 12, 'S'); r.sign(3, 10, LORE_PREP[stage]); r.s(6, 12, 'L'); r.s(9, 12, 'Q'); r.s(11, 12, 'K'); r.s(15, 12, 'F'); r.s(19, 12, 'N'); r.s(22, 12, 'Q'); r.s(24, 12, 'U'); r.s(25, 12, 'U'); r.s(13, 4, 'Y'); r.s(21, 4, 'Y'); r.door(28, 12); }); }
function tunnelRoom(stage) { return makeRoom(stage, 'tunnel', 36, 10, 'cave', r => { r.f(1, 1, 34, 3); r.start(2, 8); r.sign(4, 7, 'the dark is just the page turned over.'); r.f(10, 8, 2, 1); r.f(20, 8, 3, 1); for (const x of [6, 15, 26, 31]) r.s(x, 8, 'M'); for (const x of [8, 18, 28]) r.s(x, 4, 'V'); r.door(34, 8); }); }
function add(r) { r.i = ROOMS.length; const bn = BENCH[r.i]; if (bn) r.g[bn[1]][bn[0]] = 'F'; const ex = EXTRA[r.i]; if (ex) for (const [x, y, w, c] of ex) for (let i = x; i < x + w; i++) if (r.g[y][i] === '.') r.g[y][i] = c; ROOMS.push(r); }
// ---- Stage 1: The Ink Gutter
add(makeRoom(0, 'level', 44, 16, 'gutter', r => { r.f(1, 1, 42, 2); r.start(2, 14); r.sign(2, 14, 'A D run · Space jump'); r.f(10, 13, 3, 2); r.sign(13, 14, 'click to slash where you aim'); r.s(18, 14, 'b'); r.f(21, 14, 3, 1, '^'); r.f(20, 11, 5, 1, '=');
  r.sign(26, 14, 'hit rocks for shards'); r.s(29, 14, '$'); r.f(31, 13, 4, 2); r.s(34, 8, 'f'); r.sign(36, 14, 'press 2 for the bow'); r.door(42, 14); }));
add(makeRoom(0, 'level', 50, 18, 'gutter', r => { r.f(1, 1, 48, 2); r.start(2, 16); r.sign(2, 16, 'in the air, press Space again to glide'); r.f(8, 16, 7, 1, '~'); r.f(10, 13, 3, 1, '='); r.s(20, 16, 't'); r.f(24, 14, 4, 3); r.s(31, 12, 'O');
  r.f(34, 16, 7, 1, '^'); r.s(35, 13, 'C'); r.s(37, 12, 'C'); r.s(39, 13, 'C'); r.s(44, 16, 'b'); r.s(40, 6, 'f'); r.s(46, 16, '$'); r.door(48, 16); }));
add(makeRoom(0, 'level', 40, 22, 'gutter', r => { r.f(1, 1, 38, 2); r.start(2, 20); r.f(6, 18, 4, 1); r.f(12, 15, 4, 1); r.f(18, 12, 4, 1); r.f(25, 9, 4, 1); r.f(31, 7, 8, 1); r.f(14, 20, 6, 1, '^');
  r.s(15, 6, 'f'); r.s(30, 14, 'f'); r.s(23, 20, 'b'); r.s(20, 11, '$'); r.sign(2, 20, 'up and over'); r.door(38, 6); }));
add(makeRoom(0, 'level', 52, 18, 'gutter', r => { r.f(1, 1, 50, 2); r.start(2, 16); r.f(5, 14, 3, 1, '='); r.sign(2, 16, 'sticky notes move: ride them'); r.f(8, 16, 30, 1, '~'); r.s(10, 13, 'H'); r.s(20, 13, 'C'); r.s(22, 12, 'C'); r.s(24, 13, 'C'); r.f(27, 11, 3, 1, '='); r.s(31, 13, 'H');
  r.s(16, 7, 'f'); r.s(29, 6, 'f'); r.s(42, 16, 'b'); r.s(47, 16, 't'); r.s(44, 16, '$'); r.door(50, 16); }));
add(prepRoom(0, 'gutter')); add(tunnelRoom(0));
add(makeRoom(0, 'boss', 22, 14, 'gutter', r => { r.f(3, 9, 4, 1, '='); r.f(15, 9, 4, 1, '='); r.start(2, 12); r.door(20, 12); r.boss('eraser'); }));
// ---- Stage 2: The Margins
add(makeRoom(1, 'level', 46, 18, 'margins', r => { r.f(1, 1, 44, 2); r.start(2, 16); r.sign(2, 16, 'Sticky Gloves: jump off walls!'); r.f(8, 14, 5, 3); r.f(15, 12, 4, 1, '='); r.f(22, 10, 4, 1, '='); r.s(26, 16, 'g');
  r.f(30, 14, 4, 3); r.s(32, 13, 't'); r.f(36, 16, 4, 1, '^'); r.s(37, 13, 'C'); r.s(20, 5, 'f'); r.s(41, 16, 'b'); r.s(42, 16, '$'); r.door(44, 16); }));
add(makeRoom(1, 'level', 20, 30, 'margins', r => { r.start(2, 28); r.f(4, 26, 3, 1, '='); r.f(3, 23, 3, 1, '='); r.f(3, 19, 2, 1, '='); r.f(4, 13, 3, 1, '='); r.f(5, 9, 3, 1, '='); r.f(11, 6, 3, 1, '='); r.f(9, 8, 2, 19); r.f(1, 22, 3, 1); r.f(6, 16, 3, 1); r.f(1, 11, 3, 1); r.f(14, 5, 5, 1); r.f(11, 28, 8, 1, '^'); r.s(5, 19, 'f'); r.s(14, 12, 'f'); r.sign(2, 28, 'climb!'); r.door(18, 4); }));
add(makeRoom(1, 'level', 48, 18, 'works', r => { r.f(1, 1, 46, 2); r.start(2, 16); r.s(12, 16, 'g'); r.f(8, 13, 3, 1, '='); r.s(18, 12, 'O'); r.f(22, 14, 3, 3); r.f(26, 16, 8, 1, '~'); r.s(28, 13, 'C'); r.s(31, 13, 'C');
  r.s(36, 16, 't'); r.s(40, 16, 'g'); r.s(30, 5, 'f'); r.s(44, 16, '$'); r.sign(2, 16, 'the knights hit hard'); r.door(46, 16); }));
add(makeRoom(1, 'level', 30, 26, 'works', r => { r.f(1, 1, 28, 1); r.start(2, 24); r.f(8, 22, 5, 1); r.s(15, 21, 'I'); r.f(20, 16, 8, 1); r.s(24, 15, 'g'); r.f(12, 13, 6, 1); r.s(13, 12, 't'); r.f(5, 10, 5, 1); r.s(10, 7, 'H'); r.f(18, 5, 10, 1);
  r.f(14, 24, 14, 1, '^'); r.s(20, 8, 'f'); r.s(4, 4, 'f'); r.s(26, 15, '$'); r.sign(2, 24, 'up the shredder shaft'); r.door(28, 4); }));
add(prepRoom(1, 'works')); add(tunnelRoom(1));
add(makeRoom(1, 'boss', 24, 16, 'works', r => { r.f(4, 12, 4, 1, '='); r.f(12, 12, 4, 1, '='); r.f(17, 8, 3, 1, '='); r.start(2, 14); r.door(22, 14); r.boss('stapler'); }));
// ---- Stage 3: The Crown Spire
add(makeRoom(2, 'level', 44, 22, 'spire', r => { r.f(1, 1, 42, 2); r.start(2, 20); r.sign(2, 20, 'Paper Wings: jump again in mid-air'); r.f(6, 18, 4, 1); r.f(13, 14, 4, 1); r.f(20, 10, 4, 1); r.f(10, 20, 30, 1, '^'); r.f(27, 12, 4, 1); r.f(34, 9, 4, 1); r.f(39, 8, 4, 1);
  r.s(18, 6, 'f'); r.s(32, 4, 'f'); r.s(22, 9, 't'); r.s(36, 8, '$'); r.door(42, 7); }));
add(makeRoom(2, 'level', 26, 34, 'spire', r => { r.start(2, 32); r.f(19, 28, 6, 1); r.f(9, 24, 6, 1); r.f(1, 20, 5, 1); r.f(9, 16, 6, 1); r.f(19, 12, 6, 1); r.s(21, 11, 't'); r.f(9, 8, 6, 1, 'C'); r.f(1, 4, 5, 1);
  r.s(16, 14, 'O'); r.s(14, 15, '^'); r.s(5, 15, 'f'); r.s(12, 5, 'f'); r.s(11, 20, 'f'); r.door(1, 3); }));
add(makeRoom(2, 'level', 50, 20, 'spire', r => { r.f(1, 1, 48, 2); r.start(2, 18); r.f(6, 18, 40, 1, '^'); r.f(7, 15, 3, 1); r.s(12, 12, 'O'); r.f(14, 14, 3, 1); r.s(19, 13, 'H'); r.s(27, 10, 'O'); r.f(29, 12, 3, 1); r.s(34, 15, 'I'); r.f(39, 9, 4, 1); r.s(41, 8, 't');
  r.s(22, 6, 'f'); r.s(38, 4, 'f'); r.s(30, 11, '$'); r.sign(2, 18, 'the spinning gauntlet'); r.door(48, 18); }));
add(makeRoom(2, 'level', 28, 30, 'spire', r => { r.f(1, 1, 26, 1); r.start(2, 28); r.f(6, 25, 4, 1); r.s(12, 24, 'I'); r.f(17, 18, 5, 1); r.s(19, 17, 't'); r.f(23, 14, 4, 1); r.f(14, 11, 4, 1, 'C'); r.f(6, 8, 4, 1); r.s(12, 6, 'O'); r.f(14, 4, 13, 1);
  r.f(12, 28, 15, 1, '^'); r.s(20, 10, 'f'); r.s(8, 14, 'f'); r.s(24, 13, '$'); r.door(26, 3); }));
add(prepRoom(2, 'spire')); add(tunnelRoom(2));
add(makeRoom(2, 'boss', 24, 17, 'spire', r => { r.f(4, 13, 4, 1, '='); r.f(16, 13, 4, 1, '='); r.f(10, 9, 4, 1, '='); r.start(2, 15); r.door(22, 15); r.boss('king'); }));
// ---- Peaceful: parkour courses (no enemies, every ability, checkpoints, a finish banner)
const COURSES = [];
function course(name, area, w, h, fn) { const r = makeRoom(-2, 'park', w, h, area, fn); r.course = COURSES.length; r.cname = name; add(r); COURSES.push(r); }
course('First Steps', 'plaza', 50, 16, r => { r.start(2, 14); r.sign(2, 14, 'reach the banner!'); r.f(8, 13, 3, 2); r.f(14, 12, 3, 3); r.f(18, 14, 4, 1, '^'); r.f(23, 11, 3, 1, '='); r.f(28, 13, 2, 2); r.s(31, 14, 'k'); r.f(33, 14, 5, 1, '~'); r.f(35, 11, 2, 1, '='); r.f(41, 12, 3, 3); r.s(47, 14, 'W'); });
course('Ink Pools', 'gutter', 56, 18, r => { r.start(2, 16); r.f(6, 16, 46, 1, '~'); r.f(8, 14, 2, 1); r.f(13, 13, 2, 1); r.s(17, 13, 'H'); r.f(27, 12, 2, 1); r.s(28, 11, 'k'); r.s(31, 12, 'C'); r.s(33, 11, 'C'); r.s(35, 12, 'C'); r.f(38, 13, 3, 1); r.s(43, 15, 'I'); r.f(48, 10, 3, 1); r.s(53, 16, 'W'); });
course('Crumble Climb', 'margins', 30, 30, r => { r.start(2, 28); r.f(8, 28, 20, 1, '^'); r.f(6, 25, 3, 1, 'C'); r.f(11, 22, 3, 1, 'C'); r.f(16, 19, 3, 1, 'C'); r.f(21, 16, 3, 1); r.s(22, 15, 'k'); r.f(16, 13, 3, 1, 'C'); r.f(11, 10, 3, 1, 'C'); r.f(6, 7, 3, 1, 'C'); r.f(11, 4, 8, 1); r.s(17, 3, 'W'); });
course('Wall Runner', 'works', 34, 32, r => { r.start(2, 30); r.sign(2, 30, 'jump off the walls'); r.f(6, 20, 2, 10); r.f(12, 12, 2, 12); r.f(6, 4, 2, 12); r.f(14, 4, 19, 1); r.f(8, 30, 24, 1, '^'); r.s(12, 11, 'k'); r.s(31, 3, 'W'); });
course('Spinning Mills', 'works', 54, 18, r => { r.start(2, 16); r.f(6, 16, 44, 1, '^'); r.f(7, 13, 3, 1); r.s(12, 11, 'O'); r.f(14, 13, 3, 1); r.s(19, 12, 'H'); r.s(28, 9, 'O'); r.f(29, 12, 3, 1); r.s(30, 11, 'k'); r.f(35, 10, 3, 1); r.s(40, 8, 'O'); r.s(41, 14, 'I'); r.f(46, 9, 3, 1); r.s(51, 16, 'W'); });
course('The Endless Void', 'void', 66, 15, r => { r.voidRoom(); r.f(1, 14, 64, 1, '.'); r.start(2, 11); r.sign(2, 11, 'the void is endless. pillars rise for you.'); r.f(1, 12, 5, 2); for (const x of [8, 13, 18, 23, 28, 33, 38, 49, 54, 59]) r.s(x, 13, 'P'); r.s(24, 11, 'k'); r.f(43, 12, 6, 2); r.s(45, 11, 'k'); r.f(62, 12, 3, 2); r.s(63, 11, 'W'); });
course('Sky Gauntlet', 'spire', 60, 24, r => { r.start(2, 22); r.sign(2, 22, 'glide across the big gap'); r.f(5, 22, 52, 1, '^'); r.f(6, 19, 3, 1); r.f(14, 19, 2, 1); r.f(22, 16, 2, 1); r.s(22, 15, 'k'); r.f(34, 17, 3, 1); r.s(39, 15, 'C'); r.s(41, 14, 'C'); r.s(43, 13, 'C'); r.s(47, 10, 'O'); r.f(46, 12, 3, 1); r.s(50, 12, 'H'); r.s(57, 22, 'W'); });
const stageFirst = s => ROOMS.findIndex(r => r.stage === s);
const LOBBY = makeRoom(-1, 'lobby', 48, 16, 'plaza', r => { r.f(1, 12, 46, 3); r.start(24, 11); r.s(24, 11, 'Z'); r.s(6, 11, 'L'); r.s(42, 11, 'L'); r.s(13, 11, 'j'); r.s(35, 11, 'j'); r.s(18, 11, 'N'); r.s(3, 11, 'T'); r.s(30, 11, 'T'); r.s(45, 11, 'T');
  r.f(8, 8, 4, 1, '='); r.f(36, 8, 4, 1, '='); r.f(20, 5, 8, 1, '='); r.s(10, 11, 'Q'); r.s(38, 11, 'Q'); r.s(16, 3, 'Y'); r.s(32, 3, 'Y'); });
LOBBY.i = -1;

/* ============ profile / save ============ */
const NEWPROF = () => ({ v: VERSION, name: '', color: '#d9553f', credits: 0, up: { sword: 0, bow: 0, hp: 0, spd: 0, ink: 0 }, beat: {}, seen: {}, unlocked: 0, cp: null, deaths: 0, time: 0, park: {}, parkClear: {}, charms: { owned: [], eq: [] } });
let prof = NEWPROF(), net = { room: null, user: null, db: null }, uid = null, profDoc = null, saveTimer = 0;
function loadLocal() { try { const s = JSON.parse(localStorage.getItem('inkbound.profile') || 'null'); if (s && s.v) return Object.assign(NEWPROF(), s); } catch (e) {} return null; }
function persist() { try { localStorage.setItem('inkbound.profile', JSON.stringify(prof)); } catch (e) {} if (profDoc && !saveTimer) saveTimer = setTimeout(() => { saveTimer = 0; profDoc.set(JSON.parse(JSON.stringify(prof))).catch(() => {}); }, 1500); }
const UPG = [
  { k: 'sword', name: 'Sharper Sword', d: '+4 sword damage', max: 5, cost: [40, 80, 140, 220, 320] },
  { k: 'bow', name: 'Stronger Bow', d: '+4 arrow damage', max: 5, cost: [40, 80, 140, 220, 320] },
  { k: 'hp', name: 'Extra Heart', d: '+1 max heart', max: 4, cost: [60, 120, 200, 300] },
  { k: 'spd', name: 'Quick Hands', d: 'attack 10% faster', max: 3, cost: [80, 160, 260] },
  { k: 'ink', name: 'Bigger Ink Pot', d: '+1 heal worth of ink', max: 3, cost: [50, 110, 190] },
];
const CHARMS = [
  { id: 'swift', name: 'Swift Ink', d: 'run 15% faster', cost: 60 },
  { id: 'thick', name: 'Thick Ink', d: '+1 max heart', cost: 90 },
  { id: 'deep', name: 'Deep Pockets', d: '+50% shards', cost: 120 },
  { id: 'quill', name: 'Quick Quill', d: 'attacks 15% faster', cost: 100 },
];
const charmOn = id => !!(prof.charms && prof.charms.eq.includes(id));
const beats = () => Object.keys(prof.beat).length;
const maxHp = () => 5 + prof.up.hp + beats() + (charmOn('thick') ? 1 : 0);
const swordDmg = () => 12 + prof.up.sword * 4 + beats() * 3;
const bowDmg = () => 9 + prof.up.bow * 4 + beats() * 3;
const cdMul = () => (1 - .1 * prof.up.spd) * (charmOn('quill') ? .85 : 1);
const inkMax = () => 99 + 33 * prof.up.ink;
const COLORS = ['#d9553f', '#4f7fd0', '#e0a83a', '#5aa05a', '#a05ad0', '#e070a0', '#30b0b0', '#f6efdc'];

/* ============ state ============ */
let state = 'loading', mode = 'sp', cur = LOBBY, curIdx = -1, lock = false, cam = { x: 0, y: 0, z: 1 }, gt = 0, fade = 0, shake = 0, hs = 0, slow = 1;
let parts = [], ghosts = [], floats = [], ens = [], proj = [], boss = null, cut = null, weapon = 1, diff = null, runStage = 0, advT = 0, crumb = {}, runSeenCut = {};
const pl = { x: 0, y: 0, w: 26, h: 40, vx: 0, vy: 0, ground: false, face: 1, coyote: 0, buf: 0, dash: 0, dashCD: 0, canDash: true, dbl: false, jumping: false, wall: 0, wallC: 0, wallD: 0, wlock: 0, dead: 0, sx: 1, sy: 1, run: 0, blink: 2, scarf: [], hp: 5, ink: 0, inv: 0, kbT: 0, atk: 0, atkCD: 0, atkDir: 'side', atkAng: 0, hit: null, focus: 0, safe: null, safeT: 0, onOne: false, drop: 0, glide: false, shoot: 0 };

/* ============ audio ============ */
let ac = null; function sfx(f, d = .1, type = 'square', v = .06, slide = 0) { if (!ac) return; try { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), ac.currentTime + d); g.gain.value = v; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {} }
function audioOn() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }

/* ============ UI helpers ============ */
const OVS = ['account', 'playMenu', 'shop', 'help', 'pause', 'finale'];
function showOv(id) { OVS.forEach(o => $(o).classList.toggle('hidden', o !== id)); }
function setScreen(s) { // which chrome is visible
  $('titleScr').classList.toggle('hidden', s !== 'title');
  $('lobbyUI').classList.toggle('hidden', s !== 'lobby');
  const game = s === 'play';
  $('hud').classList.toggle('hidden', !game); $('hudBtns').classList.toggle('hidden', !game); $('partyHud').classList.toggle('hidden', !(game && mode === 'mp'));
  if (!game) { $('bossBar').classList.add('hidden'); $('prompt').classList.add('hidden'); }
  $('pop').classList.add('hidden');
}
let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastT = 2.2; }
let titleT = 0; function bigTitle(t, sub, d = 2.6) { const e = $('bigTitle'); e.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.appendChild(s); } e.classList.add('on'); titleT = d; }
function curtain(on) { $('curtain').classList.toggle('on', on); }
function hud() {
  let h = ''; for (let i = 0; i < maxHp(); i++) h += i < pl.hp ? '<span class="f">♥</span>' : '<span class="e">♥</span>'; $('hH').innerHTML = h;
  $('hCr').textContent = prof.credits; $('inkM').firstChild.style.width = (pl.ink / inkMax() * 100) + '%';
  $('slot1').classList.toggle('on', weapon === 1); $('slot2').classList.toggle('on', weapon === 2);
  const pz = mode === 'peace'; $('hH').parentElement.style.display = pz ? 'none' : ''; $('inkM').parentElement.style.display = pz ? 'none' : ''; $('slot1').parentElement.parentElement.style.display = pz ? 'none' : '';
  if (pz && cur.kind === 'park') $('stageLbl').textContent = 'Peaceful · course ' + (cur.course + 1) + ': ' + cur.cname + ' · ' + fmtT(park.t) + ' · ' + park.falls + ' falls';
  if (cur && cur.stage >= 0) { const st = STAGES[cur.stage], rooms = ROOMS.filter(r => r.stage === cur.stage), k = rooms.indexOf(cur) + 1; $('stageLbl').textContent = 'Page ' + (cur.stage + 1) + ' · ' + st.name + ' · ' + (cur.kind === 'boss' ? 'boss' : cur.kind === 'prep' ? 'rest stop' : cur.kind === 'tunnel' ? 'the dark' : 'room ' + k) + (mode === 'mp' && diff ? ' · ' + diff.label : ''); }
}
function award(n, x, y) { if (!n) return; if (charmOn('deep')) n = Math.round(n * 1.5); prof.credits += n; floats.push({ x: x != null ? x : pl.x + 13, y: y != null ? y : pl.y - 10, t: 1.2, s: '+' + n }); sfx(1300 + Math.random() * 300, .05, 'triangle', .03); persist(); $('hCr').textContent = prof.credits; }

/* ============ input ============ */
const keys = { l: 0, r: 0, u: 0, dn: 0, j: 0, d: 0, a: 0, h: 0 }; let jumpPress = 0, dashPress = 0, atkPress = 0, upPress = 0;
const KMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'dn', KeyS: 'dn', Space: 'j', KeyK: 'j', ShiftLeft: 'd', ShiftRight: 'd', KeyL: 'd', KeyJ: 'a', KeyX: 'a', KeyF: 'h', KeyQ: 'h' };
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
let uLock = false; // after a death, a held W must be released and pressed again before it counts
function press(k, v) { if (v && !keys[k]) { if (k === 'j') jumpPress = 1; if (k === 'd') dashPress = 1; if (k === 'a') atkPress = 1; if (k === 'u' && !uLock) upPress = 1; } if (k === 'u' && !v) uLock = false; keys[k] = v; }
const canMove = () => (state === 'play' || state === 'lobby') && !cut;
addEventListener('keydown', e => { audioOn(); if (typing()) return; const k = KMAP[e.code];
  if (k && canMove()) { e.preventDefault(); press(k, 1); }
  if (state === 'play' && !cut) { if (e.code === 'Digit1') setWeapon(1); if (e.code === 'Digit2') setWeapon(2); }
  if (e.code === 'KeyB' && (state === 'play' || state === 'lobby')) openShop();
  if (e.code === 'Escape') { if (state === 'pauseO' || state === 'shopO' || state === 'helpO' || state === 'menuO') closeOv(); else if (state === 'play' && !cut) openPause(); else if (cut && cut.t > .8) cut.skip = true; }
  if ((e.code === 'Space' || e.code === 'Enter') && cut && cut.t > .8) cut.skip = true;
});
addEventListener('keyup', e => { const k = KMAP[e.code]; if (k) press(k, 0); });
let mouse = { x: 0, y: 0, on: false };
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } });
cv.addEventListener('pointerleave', () => { mouse.on = false; });
cv.addEventListener('pointerdown', e => { audioOn(); if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }
  if (cut && cut.t > .8) { cut.skip = true; return; }
  if (state === 'lobby') { lobbyClick(e.clientX, e.clientY); return; }
  if (state === 'play' && e.pointerType === 'mouse' && e.button === 0) atkPress = 1; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (state === 'play' && mode === 'sp' && !cut) openPause(); });
const touchMode = (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) && !matchMedia('(pointer:fine)').matches;
document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); audioOn(); b.setPointerCapture(e.pointerId); b.classList.add('on');
    if (k === 'w1') setWeapon(1); else if (k === 'w2') setWeapon(2); else if (k === 'b') openShop(); else if (canMove()) press(k, 1); });
  const up = () => { if (KMAP && k.length <= 2) press(k, 0); b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); });
function setWeapon(n) { if (weapon === n) return; weapon = n; sfx(n === 1 ? 700 : 500, .07, 'triangle', .04); hud(); }

/* ============ effects ============ */
function puff(x, y, n, col = '#8a7d66', sp = 120) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp, life: .4 + Math.random() * .3, r: 3 + Math.random() * 4, col, g: 300 }); }
function splat(x, y, n, col = INK, sp = 380) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 100 + Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: .5 + Math.random() * .5, r: 3 + Math.random() * 6, col: i % 4 ? col : '#d9553f', g: 900 }); } }
function confetti(x, y, n, sp = 300) { for (let j = 0; j < n; j++) parts.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp * 1.5, life: 1.4, r: 5, col: ['#d9553f', '#4f7fd0', '#ecc94b', '#f6efdc'][j % 4], g: 500, sq: 1 }); }
function shardBurst(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 200; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, life: .7, r: 4, col: '#b9c0d4', g: 700, sq: 1 }); } }

/* ============ tiles ============ */
function rawTile(tx, ty) { if (tx < 0 || ty < 0 || tx >= cur.w) return '#'; if (ty >= cur.h) return cur.isVoid ? '.' : '#'; return cur.g[ty][tx]; }
function tile(tx, ty) { let c = rawTile(tx, ty);
  if (lock && (tx === 0 || ty === 0 || tx === cur.w - 1 || ty === cur.h - 1)) return '#';
  if (c === 'C') { const k = crumb[tx + ',' + ty]; if (k && k.gone > 0) return '.'; }
  return c; }
const solidC = c => c === '#' || c === 'C';
const solidAt = (px, py) => solidC(tile(Math.floor(px / T), Math.floor(py / T)));
function rectSolid(x, y, w, h) { for (let ty = Math.floor(y / T); ty <= Math.floor((y + h - .01) / T); ty++) for (let tx = Math.floor(x / T); tx <= Math.floor((x + w - .01) / T); tx++) if (solidC(tile(tx, ty))) return { tx, ty }; return null; }
const ov = (a, b) => a.x < b.x + b.w - .01 && a.x + a.w > b.x + .01 && a.y < b.y + b.h - .01 && a.y + a.h > b.y + .01;
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function circRect(cx, cy, r, b) { const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h); return Math.hypot(cx - nx, cy - ny) < r; }

/* ============ difficulty ============ */
function makeDiff(n) {
  if (mode !== 'mp' || n <= 1) return { hp: 1, boss: .55, spd: 1, cd: 1, extra: 0, label: 'Normal', n: 1 };
  const t = { 2: { hp: .9, boss: 1.3, spd: 1, cd: 1, extra: 0, label: 'Easy' }, 3: { hp: 1.2, boss: 2, spd: 1.08, cd: .9, extra: .35, label: 'Normal' }, 4: { hp: 1.5, boss: 2.8, spd: 1.15, cd: .8, extra: .65, label: 'Hard' }, 5: { hp: 1.8, boss: 3.6, spd: 1.25, cd: .7, extra: 1, label: 'Very hard' } }[Math.min(5, n)];
  return Object.assign({ n }, t);
}

/* ============ rooms: enter / spawn ============ */
const amHost = () => mode !== 'mp' || (run && run.host === myPeer);
// A statue: four rocks of health (16 hits). Each hit gives 4 shards, so breaking one gives about three rocks' worth. It comes back 20 seconds after it breaks.
function statueAt(x, floorY) { return { type: 'statue', x, y: floorY - 20, w: 40, h: 60, hp: 16, max: 16, homeX: x, homeY: floorY - 20, cr: 4, id: 'st' + Math.random().toString(36).slice(2, 8) }; }
function statueFrom(h) { return statueAt(h.x, h.y + 20); }
function spawnEnemies() {
  ens = []; const d = diff || makeDiff(1); let k = 0;
  const mk = (s, id, dx) => { const x = s.x + dx;
    if (s.c === 'b') return { type: 'bug', x, y: s.y + 14, w: 40, h: 26, hp: 20, dir: -1, kb: 0, cr: 4 };
    if (s.c === 'f') return { type: 'bat', hx: x, hy: s.y, x, y: s.y, w: 30, h: 24, hp: 18, vx: 0, vy: 0, cr: 4 };
    if (s.c === 't') return { type: 'turret', x: x + 1, y: s.y + 2, w: 38, h: 38, hp: 30, cd: 1.5, face: -1, cr: 6 };
    if (s.c === 'g') return { type: 'guard', x, y: s.y - 12, w: 34, h: 52, hp: 80, dir: -1, st: 'walk', t: 0, kb: 0, cr: 10 };
    if (s.c === 'S') return statueAt(x, s.y); return { type: 'rock', x, y: s.y, w: 40, h: 40, hp: 4, cr: 3 }; };
  for (const s of cur.spawns) {
    const add1 = (id, dx) => { const e = mk(s, id, dx); if (e.type !== 'rock') e.hp = Math.round(e.hp * d.hp); e.id = id; e.max = e.hp; e.flash = 0; e.ph = hash(k++ * 3.7) * 6; ens.push(e); };
    add1(s.id, 0);
    if (s.c !== '$' && d.extra > 0 && hash(cur.i * 31 + k * 7.3) < d.extra) { const dx = s.c === 'f' ? 60 : (solidAt(s.x + 50, s.y + 20) ? -40 : 40); add1(s.id + 'x', dx); }
  }
}
let runNo = 0;
function enterRoom(idx, how) {
  curIdx = idx; cur = idx < 0 ? LOBBY : ROOMS[idx]; lock = false; boss = null; proj = []; crumb = {}; advT = 0; $('bossBar').classList.add('hidden');
  if (amHost()) spawnEnemies(); else ens = [];
  pl.x = cur.start.x * T + 7; pl.y = (cur.start.y + 1) * T - pl.h; pl.vx = pl.vy = 0; pl.dead = 0; pl.dash = 0; pl.glide = false; pl.scarf = []; pl.safe = { x: pl.x, y: pl.y }; pl.inv = .6;
  if (how !== 'keep') pl.hp = Math.max(pl.hp, 1);
  fade = how === 'quiet' ? 0 : .5; camSnap();
  if (cur.stage >= 0 && mode === 'sp' && (cur.kind === 'prep' || idx === stageFirst(cur.stage))) { prof.cp = { room: idx }; persist(); if (cur.kind === 'prep') { pl.hp = maxHp(); pl.ink = inkMax(); toast('Checkpoint saved · fully healed'); } }
  if (cur.kind === 'prep' && mode === 'mp') { pl.hp = maxHp(); pl.ink = inkMax(); toast('Rest stop · fully healed'); }
  if (cur.kind === 'park' && how !== 'quiet') bigTitle(cur.cname, 'peaceful · reach the finish banner', 2.6);
  if (cur.stage >= 0) { const first = idx === stageFirst(cur.stage); if (first && how !== 'quiet') bigTitle(STAGES[cur.stage].name, 'page ' + (cur.stage + 1) + ' · ' + STAGES[cur.stage].sub, 3); if (cur.kind === 'tunnel') bigTitle('…', 'something waits at the end of the dark', 2.2); }
  hud();
}
function camBounds() { const vw = W / S / cam.z, vh = H / S / cam.z, Rw = cur.w * T, Rh = cur.h * T; let tx = pl.x + 13 + pl.face * 60, ty = pl.y - 10;
  if (cut) { tx = cut.cx; ty = cut.cy; }
  tx = Rw <= vw ? Rw / 2 : clamp(tx, vw / 2, Rw - vw / 2); ty = Rh <= vh ? Rh / 2 : clamp(ty, vh / 2, Rh - vh / 2); return { tx, ty }; }
function camSnap() { const b = camBounds(); cam.x = b.tx; cam.y = b.ty; }

/* ============ player ============ */
const G = 2300, JV = 790, RUN = 340;
const abil = () => ({ wall: curIdx < 0 || cur.kind === 'park' || cur.stage >= 1, dbl: curIdx < 0 || cur.kind === 'park' || cur.stage >= 2 });
function hurt(fromX, amt = 1) { if (pl.inv > 0 || pl.dead || cut) return; if (mode === 'peace') return hazard(); pl.hp -= amt; pl.focus = 0; pl.glide = false; hud(); if (pl.hp <= 0) return die(); pl.inv = 1.1; hs = .1; shake = .28; pl.vx = (pl.x + 13 < fromX ? -1 : 1) * 420; pl.vy = -480; pl.dash = 0; pl.kbT = .2; pl.jumping = false; splat(pl.x + 13, pl.y + 20, 8, INK, 200); sfx(160, .2, 'sawtooth', .07, -80); }
function hazard() { if (pl.inv > .9 || pl.dead || cut) return; if (mode === 'peace') { park.falls++; park.t += 3; splat(pl.x + 13, pl.y + 30, 14, INK, 260); sfx(200, .25, 'sawtooth', .07, -120); fade = .45; hs = .15; pl.x = park.cp.x; pl.y = park.cp.y; pl.vx = pl.vy = 0; pl.dash = 0; pl.glide = false; pl.inv = 1; pl.scarf = []; pl.onMover = null; return; } pl.hp--; hud(); splat(pl.x + 13, pl.y + 30, 14, INK, 260); sfx(200, .25, 'sawtooth', .07, -120); shake = .25; if (pl.hp <= 0) return die(); hs = .25; fade = .5; pl.x = pl.safe.x; pl.y = pl.safe.y; pl.vx = pl.vy = 0; pl.dash = 0; pl.glide = false; pl.inv = 1.2; pl.scarf = []; }
function die() { if (pl.dead) return; pl.dead = mode === 'mp' ? 4 : 1.2; prof.deaths++; if (keys.u) uLock = true;
  if (mode === 'sp' && curIdx >= 0 && prof.credits > 0) { const amt = Math.max(1, Math.floor(prof.credits * .25)); prof.credits -= amt; prof.lost = { r: curIdx, x: pl.x, y: pl.y, n: amt }; toast('You dropped ' + amt + ' shards. Reach them to get them back.'); }
  persist(); shake = .35; pl.hp = 0; pl.glide = false; hud(); splat(pl.x + 13, pl.y + 20, 30); sfx(220, .4, 'sawtooth', .08, -160); if (mode === 'mp') toast('Splatted! Back in 4…'); }
function respawnSP() { const idx = prof.cp ? prof.cp.room : stageFirst(runStage); pl.hp = maxHp(); pl.ink = Math.min(pl.ink, inkMax()); enterRoom(idx, 'quiet'); fade = .7; }
function respawnMP() { pl.dead = 0; pl.hp = maxHp(); pl.x = cur.start.x * T + 7; pl.y = (cur.start.y + 1) * T - pl.h; pl.vx = pl.vy = 0; pl.inv = 1.5; pl.safe = { x: pl.x, y: pl.y }; hud(); }
function pogo() { pl.vy = -720; pl.jumping = false; pl.canDash = true; pl.dbl = false; pl.sx = .75; pl.sy = 1.3; pl.atk = Math.min(pl.atk, .06); sfx(700, .08, 'square', .04, 200); }
function atkBox() { const r = 1.1, s2 = 64 * r, c = Math.cos(pl.atkAng), n = Math.sin(pl.atkAng), d = s2 / 2 + 8, cx = pl.x + 13 + c * d, cy = pl.y + 20 + n * d; return { x: cx - s2 / 2, y: cy - s2 / 2, w: s2, h: s2 }; }
// hits are applied by the host; in multiplayer clients queue them
let hitSeq = 0, myHits = [];
function dealHit(id, dmg, kx, ky) { if (amHost()) applyHit(id, dmg, kx, ky, true); else { myHits.push([++hitSeq, id, dmg, Math.round(kx * 10), Math.round(ky * 10)]); if (myHits.length > 30) myHits.shift(); const e = ens.find(e => e.id === id); if (e) { e.flash = .12; splat(e.x + e.w / 2, e.y + e.h / 2, 5, INK, 180); } if (id === 'B' && boss) boss.flash = .1; } }
function attackUpdate() {
  if (pl.atk <= 0) return; const box = atkBox(), dmg = swordDmg(), c = Math.cos(pl.atkAng), n = Math.sin(pl.atkAng); let pg = false;
  for (const e of ens) { if (pl.hit.has(e.id) || e.hp <= 0 || !ov(box, e)) continue; pl.hit.add(e.id); dealHit(e.id, dmg, c, n); hs = Math.max(hs, .045); sfx(180, .07, 'square', .06, -60); pl.ink = Math.min(inkMax(), pl.ink + 8);
    if (pl.atkDir === 'down') pg = true; else if (pl.atkDir === 'side') pl.vx -= c * 140; }
  if (boss && !pl.hit.has('B') && ov(box, bossBox(boss))) { pl.hit.add('B'); dealHit('B', dmg, c, n); hs = Math.max(hs, .05); pl.ink = Math.min(inkMax(), pl.ink + 8); sfx(180, .07, 'square', .06, -60); if (pl.atkDir === 'down') pg = true; else if (pl.atkDir === 'side') pl.vx -= c * 200; }
  for (const p of proj) { if (p.k === 'wave' || p.friendly) continue; if (ov(box, { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })) { p.life = 0; p.cut = 1; splat(p.x, p.y, 5, '#555', 150); } }
  if (pl.atkDir === 'down') { for (let ty = Math.floor(box.y / T); ty <= Math.floor((box.y + box.h) / T); ty++) for (let tx = Math.floor(box.x / T); tx <= Math.floor((box.x + box.w) / T); tx++) if (tile(tx, ty) === '^') pg = true; }
  if (pg && !pl.hit.has('pogo')) { pl.hit.add('pogo'); pogo(); }
}
let arrows = [];
function playerStep(dt) {
  const A = abil();
  pl.shoot = Math.max(0, pl.shoot - dt); pl.inv = Math.max(0, pl.inv - dt); pl.kbT = Math.max(0, pl.kbT - dt); pl.atkCD -= dt; pl.wlock = Math.max(0, pl.wlock - dt); pl.dashCD -= dt;
  const frozen = !!cut || state !== 'play' && state !== 'lobby';
  const dir = frozen ? 0 : keys.r - keys.l;
  if (!frozen && keys.h && pl.ground && pl.ink >= 33 && pl.hp < maxHp() && !dir && pl.atk <= 0) { pl.focus += dt; pl.vx *= .8; if (Math.random() < .5) parts.push({ x: pl.x + 13 + (Math.random() - .5) * 50, y: pl.y + 40, vx: 0, vy: -90, life: .5, r: 3, col: '#9fb6e0', g: 0 });
    if (pl.focus >= .95 - .1 * prof.up.ink) { pl.focus = 0; pl.ink -= 33; pl.hp++; hud(); sfx(700, .25, 'sine', .07, 400); puff(pl.x + 13, pl.y + 10, 12, '#f6efdc', 120); } } else pl.focus = 0;
  if (dir && pl.atk <= 0 && pl.wlock <= 0) pl.face = dir;
  if (jumpPress && !frozen) { pl.buf = .12; } jumpPress = 0; pl.buf -= dt;
  if (dashPress && !frozen && pl.canDash && pl.dash <= 0 && pl.dashCD <= 0 && pl.kbT <= 0 && pl.focus <= 0) { pl.dash = .16; pl.dashCD = .35; pl.canDash = false; pl.jumping = false; pl.glide = false; if (pl.wall) pl.face = -pl.wall; shake = Math.max(shake, .08); sfx(660, .14, 'triangle', .05, -300); } dashPress = 0;
  const sliding = A.wall && !pl.ground && pl.wall && pl.vy > 0 && (keys.l && pl.wall < 0 || keys.r && pl.wall > 0);
  if (pl.dash > 0) { pl.dash -= dt; pl.vx = pl.face * 780; pl.vy = 0; ghosts.push({ x: pl.x, y: pl.y, life: .25 }); }
  else if (pl.glide) { const tg = pl.kbT > 0 ? pl.vx : dir * 560; pl.vx += Math.sign(tg - pl.vx) * Math.min(Math.abs(tg - pl.vx), 1500 * dt); pl.vy = pl.vy < 0 ? pl.vy + G * 1.2 * dt : Math.min(110, pl.vy + G * .35 * dt); }
  else { const acc = pl.ground ? 3200 : 2100, tg = pl.kbT > 0 || pl.wlock > 0 ? pl.vx : (pl.focus > 0 ? 0 : dir * RUN * (charmOn('swift') ? 1.15 : 1)); pl.vx += Math.sign(tg - pl.vx) * Math.min(Math.abs(tg - pl.vx), acc * dt); pl.vy = Math.min(1150, pl.vy + G * dt); if (sliding) { pl.vy = Math.min(pl.vy, 150); if (Math.random() < .3) puff(pl.x + (pl.wall > 0 ? 26 : 0), pl.y + 10, 1, '#ddd', 30); } }
  if (pl.ground) { pl.coyote = .1; pl.canDash = true; pl.dbl = false; pl.glide = false; } else pl.coyote -= dt; if (sliding || pl.kbT > 0) pl.glide = false;
  if (pl.buf > 0 && pl.kbT <= 0) {
    if (pl.coyote > 0 && !(keys.dn && pl.onOne)) { pl.vy = -JV; pl.ground = false; pl.coyote = 0; pl.buf = 0; pl.jumping = true; pl.sx = .72; pl.sy = 1.3; puff(pl.x + 13, pl.y + 40, 5); sfx(520, .09, 'square', .04, 300); }
    else if (pl.coyote > 0 && keys.dn && pl.onOne) { pl.drop = .25; pl.buf = 0; pl.y += 2; }
    else if (A.wall && pl.wallC > 0 && !pl.ground) { const wd = pl.wallD; pl.wallC = 0; pl.vy = -JV * .97; pl.vx = -wd * 330; pl.wlock = .12; pl.face = -wd; pl.buf = 0; pl.jumping = true; pl.canDash = true; pl.glide = false; puff(pl.x + (wd > 0 ? 26 : 0), pl.y + 20, 6, '#ddd', 90); sfx(560, .09, 'square', .04, 300); }
    else if (A.dbl && !pl.dbl && !pl.ground && !pl.glide) { pl.vy = -730; pl.dbl = true; pl.buf = 0; pl.jumping = true; pl.sx = .7; pl.sy = 1.35; for (const s of [-1, 1]) parts.push({ x: pl.x + 13 + s * 14, y: pl.y + 24, vx: s * 120, vy: 60, life: .4, r: 6, col: '#fffdf6', g: 0, sq: 1 }); sfx(760, .12, 'triangle', .05, 400); }
    else if (!pl.ground && pl.coyote <= 0) { pl.glide = !pl.glide; pl.buf = 0; pl.jumping = false; if (pl.glide) { if (pl.vy > 0) pl.vy *= .3; sfx(500, .15, 'sine', .05, 250); } else sfx(350, .1, 'sine', .04, -150); }
  }
  if (pl.jumping && !pl.glide && !keys.j && pl.vy < -280) pl.vy = -280;
  if (pl.vy >= 0) pl.jumping = false; pl.drop = Math.max(0, pl.drop - dt);
  // attack
  if (atkPress && !frozen && state === 'play' && pl.atkCD <= 0 && pl.kbT <= 0) {
    if (mouse.on && !touchMode) { const wx = cam.x + (mouse.x - W / 2) / (S * cam.z), wy = cam.y + (mouse.y - H / 2) / (S * cam.z); pl.atkAng = Math.atan2(wy - (pl.y + 20), wx - (pl.x + 13)); }
    else { if (sliding) pl.face = -pl.wall; pl.atkAng = keys.u ? -Math.PI / 2 : (keys.dn && !pl.ground) ? Math.PI / 2 : (pl.face > 0 ? 0 : Math.PI); }
    const sn = Math.sin(pl.atkAng), cs = Math.cos(pl.atkAng); pl.atkDir = sn < -.7 ? 'up' : (sn > .7 && !pl.ground) ? 'down' : 'side'; if (Math.abs(cs) > .2) pl.face = cs > 0 ? 1 : -1;
    pl.hit = new Set(); pl.focus = 0;
    if (weapon === 1) { pl.atk = .16; pl.atkCD = .3 * cdMul(); sfx(1200, .08, 'triangle', .04, -700); }
    else { pl.shoot = .2; pl.atkCD = .45 * cdMul(); arrows.push({ x: pl.x + 13 + cs * 14, y: pl.y + 18 + sn * 14, vx: cs * 1000, vy: sn * 1000, life: .8, dmg: bowDmg(), hit: false }); sfx(420, .1, 'triangle', .05, 400); }
  }
  atkPress = 0;
  if (pl.atk > 0) { pl.atk -= dt; attackUpdate(); }
  if (pl.onMover) { pl.x += pl.onMover.vx; pl.y += pl.onMover.vy; }
  // move x
  pl.x += pl.vx * dt;
  { const s = rectSolid(pl.x, pl.y, pl.w, pl.h); if (s) { if (pl.vx > 0) pl.x = s.tx * T - pl.w; else if (pl.vx < 0) pl.x = (s.tx + 1) * T; else pl.x = pl.x + 13 < s.tx * T + 20 ? s.tx * T - pl.w : (s.tx + 1) * T; pl.vx = 0; if (pl.dash > 0) pl.dash = 0; } }
  const wasG = pl.ground, fallV = pl.vy, prevBot = pl.y + pl.h; pl.ground = false; pl.onOne = false; pl.onMover = null; pl.y += pl.vy * dt;
  { const s = rectSolid(pl.x, pl.y, pl.w, pl.h); if (s) { if (pl.vy >= 0) { pl.y = s.ty * T - pl.h; pl.ground = true; } else pl.y = (s.ty + 1) * T; pl.vy = 0; } }
  if (pl.vy >= 0 && !pl.ground && pl.drop <= 0) { const by = pl.y + pl.h, ty = Math.floor(by / T); if (prevBot <= ty * T + 1) for (let tx = Math.floor((pl.x + 2) / T); tx <= Math.floor((pl.x + pl.w - 2) / T); tx++) if (tile(tx, ty) === '=') { pl.y = ty * T - pl.h; pl.vy = 0; pl.ground = true; pl.onOne = true; break; } }
  if (pl.vy >= 0 && !pl.ground) for (const m of cur.movers) { if (pl.x + pl.w > m.x + 2 && pl.x < m.x + m.w - 2 && prevBot <= Math.max(m.y, m.py) + 3 && pl.y + pl.h >= m.y) { pl.y = m.y - pl.h; pl.vy = 0; pl.ground = true; pl.onMover = m; break; } }
  if (pl.ground && !wasG && fallV > 300) { pl.sx = 1.3; pl.sy = .72; puff(pl.x + 13, pl.y + 40, 6); sfx(140, .06, 'triangle', .05); }
  pl.wall = 0; if (!pl.ground) { if (rectSolid(pl.x + pl.w, pl.y + 6, 6, pl.h - 12)) pl.wall = 1; else if (rectSolid(pl.x - 6, pl.y + 6, 6, pl.h - 12)) pl.wall = -1; } if (pl.wall) { pl.wallC = .14; pl.wallD = pl.wall; } else pl.wallC -= dt;
  if (pl.ground) { const fy = Math.floor((pl.y + pl.h + 2) / T); let safe = true;
    for (const fx of [Math.floor((pl.x + 2) / T), Math.floor((pl.x + pl.w - 2) / T)]) { const c = tile(fx, fy); if (c === 'C') { const k = fx + ',' + fy; if (!crumb[k]) { crumb[k] = { t: .45, gone: 0 }; sfx(900, .05, 'square', .02); } safe = false; } else if (c !== '#') safe = false; }
    for (let dx = -1; dx <= 1; dx++) { const c1 = tile(Math.floor((pl.x + 13) / T) + dx, fy - 1), c2 = tile(Math.floor((pl.x + 13) / T) + dx, fy); if (c1 === '^' || c1 === '~' || c2 === '~') safe = false; }
    if (safe && !lock) { pl.safeT -= dt; if (pl.safeT <= 0) { pl.safe = { x: pl.x, y: pl.y }; pl.safeT = .2; } } }
  const tx0 = Math.floor(pl.x / T), tx1 = Math.floor((pl.x + pl.w) / T), ty0 = Math.floor(pl.y / T), ty1 = Math.floor((pl.y + pl.h) / T), hb = { x: pl.x + 4, y: pl.y + 6, w: pl.w - 8, h: pl.h - 8 };
  let atDoor = false, nearN = false;
  for (let ty = ty0 - 1; ty <= ty1; ty++) for (let tx = tx0 - 1; tx <= tx1 + 1; tx++) { const c = tile(tx, ty), X = tx * T, Y = ty * T;
    if (ty >= ty0 && tx >= tx0 && tx <= tx1) {
      if (c === '^' && ov(hb, { x: X + 5, y: Y + 18, w: 30, h: 22 })) return hazard();
      if (c === '~' && ov(hb, { x: X, y: Y + 12, w: T, h: 28 })) return hazard();
      if (c === 'E' && doorOpen()) atDoor = true;
      if (c === 'k' && mode === 'peace' && park.cpKey !== tx + ',' + ty) { park.cpKey = tx + ',' + ty; park.cp = { x: X + 7, y: (ty + 1) * T - pl.h }; toast('Checkpoint!'); sfx(660, .1, 'sine', .06); setTimeout(() => sfx(990, .15, 'sine', .05), 90); puff(X + 20, Y - 20, 12, '#5aa05a', 120); }
      if (c === 'W' && mode === 'peace' && !park.done) finishCourse();
      if (c === 'F' && Math.random() < dt * 3 && (pl.hp < maxHp() || (mode === 'sp' && curIdx >= 0 && cur.stage >= 0 && cur.kind !== 'prep' && !(prof.cp && prof.cp.room === curIdx)))) { const saved = mode === 'sp' && curIdx >= 0 && cur.stage >= 0 && cur.kind !== 'prep'; pl.hp = maxHp(); pl.ink = inkMax(); if (saved) { prof.cp = { room: curIdx }; persist(); toast('Rested at the bench. Checkpoint saved.'); } else toast('The ink fountain heals you'); hud(); sfx(880, .2, 'sine', .06, 300); puff(X + 20, Y, 14, '#9fb6e0', 120); }
    }
    if (c === 'Z' || c === 'N') nearN = c; }
  if (curIdx < 0) { const pr = $('prompt'); if (nearN === 'Z') { pr.textContent = '↑  open the Play book'; pr.classList.remove('hidden'); if (upPress) openPlay(); } else pr.classList.add('hidden'); }
  else if (cur.kind === 'prep' && nearN === 'N') { const pr = $('prompt'); pr.textContent = 'Press B to open the shop'; pr.classList.remove('hidden'); }
  else $('prompt').classList.add('hidden');
  upPress = 0;
  const px = pl.x + 13, py = pl.y + 20;
  for (const r of cur.spinners) { const a = gt * r.spd, dx = Math.cos(a) * r.len, dy = Math.sin(a) * r.len; if (segDist(px, py, r.cx - dx, r.cy - dy, r.cx + dx, r.cy + dy) < 24) { hurt(r.cx); break; } }
  if (pl.y > cur.h * T + 200) hazard();
  pl.atDoor = atDoor;
  pl.run += Math.abs(pl.vx) * dt * .05;
}
const doorOpen = () => cur.kind !== 'boss' || (runBeat[cur.boss]);
let runBeat = {};
function arrowsStep(dt) {
  for (const a of arrows) { a.life -= dt; a.vy += 300 * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (solidAt(a.x, a.y)) { a.life = 0; puff(a.x, a.y, 4, '#ecc94b', 80); continue; }
    const box = { x: a.x - 7, y: a.y - 7, w: 14, h: 14 };
    for (const e of ens) if (e.hp > 0 && ov(box, e)) { dealHit(e.id, a.dmg, Math.sign(a.vx), 0); a.life = 0; pl.ink = Math.min(inkMax(), pl.ink + 5); sfx(220, .06, 'square', .05); break; }
    if (a.life > 0 && boss && ov(box, bossBox(boss))) { dealHit('B', a.dmg, Math.sign(a.vx), 0); a.life = 0; pl.ink = Math.min(inkMax(), pl.ink + 5); sfx(220, .06, 'square', .05); } }
  arrows = arrows.filter(a => a.life > 0);
}

/* ============ host simulation: enemies, boss, projectiles ============ */
let kills = []; // [id, credits] recent, for clients
function players() { const L = []; if (!pl.dead) L.push({ x: pl.x + 13, y: pl.y + 20, me: 1 }); if (mode === 'mp' && run) for (const p of gamePeers) { const q = p.presence; if (q && q.room === curIdx && !q.dead && q.x != null) L.push({ x: q.x + 13, y: q.y + 20 }); } return L; }
function nearest(x, y) { let b = null, bd = 1e9; for (const p of players()) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b ? { p: b, d: bd } : null; }
function applyHit(id, dmg, kx, ky, mine) {
  if (id === 'B') { if (boss && boss.hp > 0 && !cut) hitBoss(dmg); return; }
  const e = ens.find(e => e.id === id); if (!e || e.hp <= 0) return;
  if (e.type === 'statue') { e.hp--; e.flash = .12; shake = .06; sfx(260, .05, 'square', .05); shardBurst(e.x + 20, e.y + 20, 3); giveKill(e.id + ':' + e.hp, 4, e.x + 20, e.y);
    if (e.hp <= 0) { puff(e.x + 20, e.y + 30, 22, '#8b8fa3', 280); giveKill(e.id, 2, e.x + 20, e.y); const ri = curIdx, home = { x: e.homeX, y: e.homeY }; setTimeout(() => { if (curIdx === ri && cur && !cut) ens.push(statueFrom(home)); }, 20000); }
    return; }
  if (e.type === 'rock') { e.hp--; e.flash = .12; shake = .08; sfx(300, .06, 'square', .05); shardBurst(e.x + 20, e.y + 10, 3); giveKill(e.id + ':' + e.hp, 3, e.x + 20, e.y); if (e.hp <= 0) { puff(e.x + 20, e.y + 20, 16, '#8b93a6', 260); giveKill(e.id, 10, e.x + 20, e.y); } return; }
  e.hp -= dmg; e.flash = .12; splat(e.x + e.w / 2, e.y + e.h / 2, 6, INK, 200);
  if (e.type === 'bug' || e.type === 'guard') { if (kx) e.kb = Math.sign(kx) * (e.type === 'guard' ? 260 : 500); } if (e.type === 'bat') { e.vx += kx * 420; e.vy += ky * 420; }
  if (e.hp <= 0) { splat(e.x + e.w / 2, e.y + e.h / 2, 18, INK, 320); sfx(120, .2, 'triangle', .08, -60); shardBurst(e.x + e.w / 2, e.y + e.h / 2, 5); if (!e.summoned) giveKill(e.id, e.cr, e.x + e.w / 2, e.y); }
}
function giveKill(id, cr, x, y) { award(cr, x, y); kills.push([id + '#' + runNo + ':' + curIdx, cr]); if (kills.length > 40) kills.shift(); }
function enemiesStep(dt) {
  const d = diff || makeDiff(1);
  for (const e of ens) { e.flash = Math.max(0, e.flash - dt); if (e.type === 'rock' || e.type === 'statue' || e.hp <= 0) continue; const tgt = nearest(e.x + e.w / 2, e.y + e.h / 2), px = tgt ? tgt.p.x : -1e5, py = tgt ? tgt.p.y : -1e5;
    if (e.type === 'bug' || e.type === 'guard') { let sp = (e.type === 'bug' ? 70 : 55) * d.spd;
      if (e.type === 'guard') { const dxp = px - (e.x + 17), near = Math.abs(dxp) < 420 && Math.abs(py - (e.y + 26)) < 90; e.t -= dt;
        if (e.st === 'walk') { if (near) { e.dir = Math.sign(dxp) || 1; sp = 95 * d.spd; if (Math.abs(dxp) < 150) { e.st = 'tele'; e.t = .45 * d.cd; sfx(250, .2, 'square', .04, -100); } } }
        else if (e.st === 'tele') { sp = 0; if (e.t <= 0) { e.st = 'lunge'; e.t = .32; } } else if (e.st === 'lunge') { sp = 620; if (e.t <= 0) { e.st = 'rest'; e.t = .6 * d.cd; } } else { sp = 0; if (e.t <= 0) e.st = 'walk'; } }
      const nx = e.x + e.dir * sp * dt + e.kb * dt; e.kb *= Math.pow(.02, dt); const fx = e.dir > 0 ? nx + e.w + 2 : nx - 2;
      if (solidAt(fx, e.y + e.h - 8) || !(solidAt(fx, e.y + e.h + 6) || tile(Math.floor(fx / T), Math.floor((e.y + e.h + 6) / T)) === '=') || tile(Math.floor(fx / T), Math.floor((e.y + e.h - 4) / T)) === '^') { if (e.st !== 'lunge') e.dir *= -1; else { e.st = 'rest'; e.t = .6; } e.kb = 0; } else e.x = nx; }
    else if (e.type === 'bat') { const dx = px - (e.x + 15), dy = py - (e.y + 12), dd = Math.hypot(dx, dy) || 1; let tx, ty; if (dd < 420 || e.summoned) { const sp = (e.summoned ? 200 : 175) * d.spd; tx = dx / dd * sp; ty = dy / dd * sp; } else { tx = (e.hx - e.x) * 1.5; ty = (e.hy + Math.sin(gt * 2 + e.ph) * 20 - e.y) * 1.5; }
      e.vx += (tx - e.vx) * Math.min(1, dt * 2.5); e.vy += (ty - e.vy) * Math.min(1, dt * 2.5); const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt; if (!rectSolid(nx, e.y, e.w, e.h)) e.x = nx; else e.vx *= -.5; if (!rectSolid(e.x, ny, e.w, e.h)) e.y = ny; else e.vy *= -.5; }
    else if (e.type === 'turret') { e.face = px < e.x + 19 ? -1 : 1; if (Math.abs(px - e.x) < 620 && Math.abs(py - e.y) < 220) { e.cd -= dt; if (e.cd <= 0) { e.cd = 1.8 * d.cd; proj.push({ k: 'shave', x: e.x + 19 + e.face * 22, y: e.y + 17, vx: e.face * 340, vy: 0, r: 8, g: 0, life: 4 }); sfx(800, .06, 'square', .03, -400); } } }
  }
  ens = ens.filter(e => e.hp > 0);
  for (const p of proj) { p.life -= dt; if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) p.g = 1700; continue; } p.x += p.vx * dt;
    if (p.k === 'wave') { if (!boss || p.x < boss.a.L || p.x > boss.a.R) p.life = 0; else if (Math.random() < .4) puff(p.x, p.y, 1, '#8a7d66', 60); continue; }
    p.vy += p.g * dt; p.y += p.vy * dt; if (solidAt(p.x, p.y)) { p.life = 0; splat(p.x, p.y, 4, '#444', 120); } }
  proj = proj.filter(p => p.life > 0);
}
// local damage checks (every client checks itself against what it sees)
function selfDamage() {
  if (pl.dead || cut) return; const hb = { x: pl.x + 4, y: pl.y + 6, w: pl.w - 8, h: pl.h - 8 };
  for (const e of ens) if (e.type !== 'rock' && e.type !== 'statue' && e.hp > 0 && ov(hb, e)) { hurt(e.x + e.w / 2); break; }
  for (const p of proj) { if (p.delay > 0) continue; if (p.k === 'wave') { if (ov(hb, { x: p.x - 13, y: p.y - 30, w: 26, h: 30 })) hurt(p.x - p.vx); } else if (circRect(p.x, p.y, p.r * .8, hb)) { hurt(p.x - p.vx); if (amHost()) p.life = 0; } }
  if (boss && boss.st !== 'intro' && boss.st !== 'dead') { const b = boss; if (b.type === 'king' ? circRect(b.x, b.y, b.r * .85, hb) : ov(hb, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 6 })) hurt(b.type === 'king' ? b.x : b.x + b.w / 2); }
}

/* ============ bosses ============ */
const BOSS = {
  eraser: { name: 'THE BIG ERASER', sub: 'rubs out everything', hp: 270, cr: 80, line: 'Another doodle? I\'ll rub you right off the page.', mpline: 'So many scribbles… I\'ll erase you ALL.', reward: 'STICKY GLOVES', rsub: 'you can now wall-jump · +3 damage · +1 heart' },
  stapler: { name: 'THE STAPLER', sub: 'snaps shut on everything', hp: 460, cr: 120, line: 'Hold still. This will only pinch… forever.', mpline: 'Line up nicely. I\'ll staple you all together.', reward: 'PAPER WINGS', rsub: 'you can now double jump · +3 damage · +1 heart' },
  king: { name: 'THE INK KING', sub: 'ruler of the spilled pot', hp: 650, cr: 160, line: 'You climbed my notebook? Then drown in my ink.', mpline: 'A whole party? The ink is deep enough for everyone.', reward: 'THE NOTEBOOK IS FREE', rsub: 'you beat Inkbound' },
};
function arenaOf() { return { L: T, R: (cur.w - 1) * T, fl: (cur.h - 1) * T }; }
function makeBoss(type) { const a = arenaOf(), mx = (a.L + a.R) / 2, d = diff || makeDiff(1), B = BOSS[type];
  const b = type === 'eraser' ? { type, x: mx + 60, y: a.fl - 760, w: 150, h: 90, vx: 0, vy: 0, st: 'intro', t: 9, dir: -1 }
    : type === 'stapler' ? { type, x: mx + 60, y: a.fl - 760, w: 170, h: 70, vx: 0, vy: 0, st: 'intro', t: 9, dir: -1, n: 0, jaw: 0 }
    : { type, x: mx + 120, y: a.fl - 700, r: 56, vx: 0, vy: 0, st: 'intro', t: 9, n: 0 };
  b.hp = b.max = Math.round(B.hp * d.boss); b.flash = 0; b.a = a; return b; }
function bossBox(b) { return b.type === 'king' ? { x: b.x - b.r * .85, y: b.y - b.r * .85, w: b.r * 1.7, h: b.r * 1.7 } : { x: b.x, y: b.y - (b.type === 'stapler' ? (b.jaw || 0) * 30 : 0), w: b.w, h: b.h + (b.type === 'stapler' ? (b.jaw || 0) * 30 : 0) }; }
function bossBarUpd() { if (!boss) return; $('bossName').textContent = BOSS[boss.type].name; $('bossHp').style.width = Math.max(0, boss.hp / boss.max * 100) + '%'; }
function startBossFight() { // host: begins the encounter (with cutscene the first time)
  lock = true; boss = makeBoss(cur.boss); bossBarUpd(); $('bossBar').classList.remove('hidden');
  const seen = mode === 'sp' ? prof.seen[cur.boss] : runSeenCut[cur.boss];
  if (!seen) { if (mode === 'sp') { prof.seen[cur.boss] = true; persist(); } else runSeenCut[cur.boss] = true; startCut('intro', cur.boss, Date.now()); }
  else { boss.st = 'drop'; bigTitle(BOSS[cur.boss].name, BOSS[cur.boss].sub, 1.8); sfx(90, .8, 'sawtooth', .08, -40); }
}
function hitBoss(dmg) { const b = boss; b.hp -= dmg; b.flash = .1; bossBarUpd(); const bb = bossBox(b), col = b.type === 'king' ? '#1f2440' : b.type === 'eraser' ? '#ef9aa8' : '#c0392b'; splat(bb.x + bb.w / 2, bb.y + bb.h / 2, 5, col, 220);
  if (b.hp <= 0) { b.hp = 0; b.st = 'dead'; proj = []; ens = ens.filter(e => !e.summoned); runBeat[b.type] = true; giveKill('BOSS-' + b.type, BOSS[b.type].cr, bb.x + bb.w / 2, bb.y); startCut('win', b.type, Date.now()); } }
function bossStep(dt) {
  const b = boss; if (!b || b.st === 'dead') return; const a = b.a, Lx = a.L, Rx = a.R, fl = a.fl, d = diff || makeDiff(1), cdm = d.cd, tg = nearest(b.type === 'king' ? b.x : b.x + b.w / 2, b.type === 'king' ? b.y : b.y + b.h / 2), px = tg ? tg.p.x : (Lx + Rx) / 2, py = tg ? tg.p.y : fl - 40, p2 = b.hp <= b.max / 2;
  b.t -= dt; b.flash = Math.max(0, b.flash - dt);
  if (b.type !== 'king') {
    b.vy = Math.min(1500, b.vy + G * dt); b.y += b.vy * dt; let landed = false; if (b.y + b.h >= fl) { if (b.vy > 400) landed = true; b.y = fl - b.h; b.vy = 0; }
    b.x += b.vx * dt; let wall = false; if (b.x < Lx) { b.x = Lx; wall = true; } if (b.x + b.w > Rx) { b.x = Rx - b.w; wall = true; }
    if (landed) { shake = Math.max(shake, .3); puff(b.x + b.w / 2, fl, 14, '#8a7d66', 260); sfx(70, .25, 'triangle', .1); }
    const waves = sp => proj.push({ k: 'wave', x: b.x + b.w / 2, y: fl, vx: sp, life: 3, r: 13 }, { k: 'wave', x: b.x + b.w / 2, y: fl, vx: -sp, life: 3, r: 13 });
    if (b.st === 'intro') return;
    if (b.st === 'drop') { if (landed || b.y + b.h >= fl - 1) { b.st = 'idle'; b.t = .6; } return; }
    if (cut) return;
    if (b.type === 'eraser') {
      if (b.st === 'idle') { b.vx = 0; b.dir = px < b.x + b.w / 2 ? -1 : 1; if (b.t <= 0) { const r = Math.random(); if (r < .45) { b.st = 'tele'; b.t = (p2 ? .3 : .5) * cdm; } else if (r < .8 || !p2) { b.st = 'hop'; b.n = p2 ? 2 : 1; b.vy = -1100; b.vx = clamp((px - (b.x + b.w / 2)) / .95, -560, 560); sfx(200, .2, 'square', .05, 200); }
        else { b.st = 'crumbs'; b.t = 1.2; for (let i = 0; i < 9; i++) proj.push({ k: 'crumb', x: Lx + 40 + Math.random() * (Rx - Lx - 80), y: fl - 520, vx: 0, vy: 0, g: 0, r: 10, life: 4, delay: .4 + i * .1 }); } } }
      else if (b.st === 'tele') { b.vx = 0; if (b.t <= 0) { b.st = 'charge'; b.vx = b.dir * (p2 ? 900 : 700) * d.spd; sfx(120, .4, 'sawtooth', .06, 200); } }
      else if (b.st === 'charge') { if (wall) { b.vx = 0; shake = .35; sfx(60, .3, 'triangle', .12); puff(b.dir > 0 ? Rx : Lx, fl - 40, 12, '#8a7d66', 220); if (p2 && !b.chain) { b.chain = true; b.st = 'tele'; b.dir *= -1; b.t = .25; } else { b.chain = false; b.st = 'idle'; b.t = (p2 ? .45 : .8) * cdm; } } }
      else if (b.st === 'hop') { if (landed) { b.vx = 0; waves(p2 ? 540 : 440); b.n--; if (b.n > 0) { b.vy = -1000; b.vx = clamp((px - (b.x + b.w / 2)) / .9, -560, 560); } else { b.st = 'idle'; b.t = (p2 ? .5 : .85) * cdm; } } }
      else if (b.st === 'crumbs') { if (b.t <= 0) { b.st = 'idle'; b.t = .4; } }
    } else {
      b.jaw += ((b.st === 'spray' || b.st === 'stele' ? 1 : 0) - b.jaw) * Math.min(1, dt * 10);
      if (b.st === 'idle') { b.vx = 0; b.dir = px < b.x + b.w / 2 ? -1 : 1; if (b.t <= 0) { const r = Math.random(); if (r < .38) { b.st = 'stele'; b.t = .45 * cdm; b.n = p2 ? 6 : 4; } else if (r < .68) { b.st = 'hops'; b.n = p2 ? 3 : 2; b.t = 0; } else { b.st = 'leap'; b.vy = -1500; b.vx = 0; sfx(300, .3, 'square', .05, 300); } } }
      else if (b.st === 'stele') { if (b.t <= 0) { b.st = 'spray'; b.t = 0; } }
      else if (b.st === 'spray') { if (b.t <= 0) { const low = b.n % 2 === 0; proj.push({ k: 'staple', x: b.x + (b.dir > 0 ? b.w : 0), y: fl - (low ? 16 : 72), vx: b.dir * (p2 ? 600 : 490) * d.spd, vy: 0, g: 0, r: 9, life: 3, rot: 0 }); sfx(900, .06, 'square', .05, -500); b.n--; b.t = (p2 ? .36 : .5) * cdm; if (b.n <= 0) { b.st = 'idle'; b.t = (p2 ? .45 : .75) * cdm; } } }
      else if (b.st === 'hops') { if (b.t <= 0 && b.vy === 0 && !landed) { if (b.n <= 0) { b.st = 'idle'; b.t = .55 * cdm; } else { b.n--; b.dir = px < b.x + b.w / 2 ? -1 : 1; b.vy = -760; b.vx = clamp((px - (b.x + b.w / 2)) / .62, -500, 500); b.t = .1; } } if (landed) { b.vx = 0; if (p2) waves(480); } }
      else if (b.st === 'leap') { b.vy = -1500; if (b.y < fl - 900) { b.st = 'rain'; b.t = 1.5; const n = p2 ? 10 : 7; for (let i = 0; i < n; i++) proj.push({ k: 'staple', x: Lx + 40 + Math.random() * (Rx - Lx - 80), y: fl - 560, vx: 0, vy: 0, g: 0, r: 9, life: 4, delay: .45 + i * .1, rot: Math.PI / 2 }); } }
      else if (b.st === 'rain') { b.vy = 0; b.y = fl - 1000; if (b.t <= 0) { b.st = 'fall'; b.x = clamp(px - b.w / 2, Lx, Rx - b.w); b.y = fl - 760; b.vy = 300; } }
      else if (b.st === 'fall') { if (landed) { b.vx = 0; waves(p2 ? 560 : 460); b.st = 'idle'; b.t = (p2 ? .55 : .9) * cdm; } }
    }
  } else {
    const hoverY = fl - 280;
    if (b.st === 'intro') { b.y += (hoverY - b.y) * dt * 2; return; }
    if (b.st === 'drop') { b.y += (hoverY - b.y) * dt * 3; if (Math.abs(b.y - hoverY) < 8 && !cut) { b.st = 'float'; b.t = .8; } return; }
    if (cut) return;
    if (b.st === 'float') { const tx = clamp(px + Math.sin(gt * .9) * 230, Lx + 80, Rx - 80); b.x += (tx - b.x) * dt * 1.6; b.y += (hoverY + Math.sin(gt * 2) * 20 - b.y) * dt * 2;
      if (b.t <= 0) { const bats = ens.filter(e => e.summoned).length, r = Math.random();
        if (r < .38) { b.st = 'vtele'; b.t = .4 * cdm; b.n = p2 ? 3 : 2; } else if (r < .58 && bats < 2 + d.n) { b.st = 'summon'; b.t = .8; for (const s of [-1, 1]) ens.push({ type: 'bat', id: 'sb' + Math.random().toString(36).slice(2, 7), hx: b.x + s * 90, hy: b.y, x: b.x + s * 40, y: b.y, w: 30, h: 24, hp: 15, max: 15, vx: s * 200, vy: -100, flash: 0, ph: Math.random() * 6, summoned: true, cr: 0 }); sfx(300, .3, 'square', .05, -200); }
        else if (r < .8 || !p2) { b.st = 'dtele'; b.t = .6 * cdm; } else { b.st = 'ring'; b.t = .7 * cdm; } } }
    else if (b.st === 'vtele') { if (b.t <= 0) { const n = p2 ? 7 : 5, base = Math.atan2(py - b.y, px - b.x); for (let i = 0; i < n; i++) { const an = base + (i / (n - 1) - .5) * 1.15; proj.push({ k: 'drop', x: b.x + Math.cos(an) * 50, y: b.y + Math.sin(an) * 50, vx: Math.cos(an) * 420 * d.spd, vy: Math.sin(an) * 420 * d.spd, r: 10, g: 260, life: 4 }); } sfx(500, .15, 'square', .05, -300); b.n--; if (b.n > 0) b.t = .45 * cdm; else { b.st = 'float'; b.t = (p2 ? .7 : 1.1) * cdm; } } }
    else if (b.st === 'ring') { b.y += (fl - 380 - b.y) * dt * 3; if (b.t <= 0) { for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2 + gt; proj.push({ k: 'drop', x: b.x, y: b.y, vx: Math.cos(an) * 300, vy: Math.sin(an) * 300, r: 9, g: 0, life: 3.5 }); } shake = .3; sfx(300, .4, 'sawtooth', .06, -200); b.st = 'float'; b.t = 1 * cdm; } }
    else if (b.st === 'summon') { if (b.t <= 0) { b.st = 'float'; b.t = .9 * cdm; } }
    else if (b.st === 'dtele') { b.x += (clamp(px, Lx + 60, Rx - 60) - b.x) * dt * 4; b.y += (fl - 360 - b.y) * dt * 3; if (b.t <= 0) { b.st = 'dive'; b.vy = 250; sfx(400, .4, 'sawtooth', .05, -340); } }
    else if (b.st === 'dive') { b.vy += 2800 * dt; b.y += b.vy * dt; if (b.y + b.r * .8 >= fl) { b.y = fl - b.r * .8; shake = .45; sfx(60, .35, 'triangle', .12); splat(b.x, fl, 20, '#1f2440', 300); const n = p2 ? 9 : 6; for (let i = 0; i < n; i++) { const an = -Math.PI + .35 + i / (n - 1) * (Math.PI - .7); proj.push({ k: 'drop', x: b.x + Math.cos(an) * 40, y: fl - 30, vx: Math.cos(an) * 450, vy: Math.sin(an) * 580, r: 9, g: 900, life: 3 }); } b.st = 'rest'; b.t = (p2 ? .45 : .7) * cdm; } }
    else if (b.st === 'rest') { if (b.t <= 0) b.st = 'rise'; }
    else if (b.st === 'rise') { b.y -= 400 * dt; if (b.y <= hoverY) { b.st = 'float'; b.t = (p2 ? .6 : 1) * cdm; } }
    b.x = clamp(b.x, Lx + b.r, Rx - b.r);
  }
}

/* ============ cutscenes ============ */
function partyNames() { const L = [prof.name || 'You']; if (mode === 'mp') for (const p of gamePeers) if (p.presence && p.presence.n) L.push(p.presence.n); return L; }
function startCut(k, b, t0) {
  const a = arenaOf(); cut = { k, b, t: 0, t0, mp: mode === 'mp', names: partyNames(), dur: k === 'intro' ? (mode === 'mp' ? 5.4 : 4.6) : (mode === 'mp' ? 5.2 : 4.6), cx: pl.x, cy: pl.y, skip: false };
  for (const k2 in keys) keys[k2] = 0; pl.atk = 0; pl.glide = false; $('prompt').classList.add('hidden');
  if (k === 'intro') { sfx(70, 1.2, 'sawtooth', .08, -30); }
  else { slow = .25; shake = .8; hs = .3; const bb = boss ? bossBox(boss) : { x: (a.L + a.R) / 2, y: a.fl - 100, w: 0, h: 0 }; splat(bb.x + bb.w / 2, bb.y + bb.h / 2, 90, boss && boss.type === 'king' ? '#1f2440' : boss && boss.type === 'eraser' ? '#ef9aa8' : '#c0392b', 700);
    sfx(523, .2); setTimeout(() => sfx(659, .2), 180); setTimeout(() => sfx(784, .2), 360); setTimeout(() => sfx(1046, .5), 540); }
}
function cutStep(dt) {
  if (!cut) return; cut.t += dt; const a = arenaOf(), B = BOSS[cut.b];
  if (cut.k === 'intro') {
    const bx = boss ? (boss.type === 'king' ? boss.x : boss.x + boss.w / 2) : (a.L + a.R) / 2, by = boss ? (boss.type === 'king' ? boss.y : boss.y) : a.fl - 120;
    const k = clamp((cut.t - .2) / .8, 0, 1), e = k * k * (3 - 2 * k); cut.cx = pl.x + (bx - pl.x) * e; cut.cy = pl.y + (by - pl.y) * e - 40 * e;
    if (cut.t > .7 && boss && boss.st === 'intro' && !cut.dropped) { cut.dropped = true; boss.st = 'drop'; }
    cam.z += ((cut.t < cut.dur - .6 ? 1.18 : 1) - cam.z) * Math.min(1, dt * 3);
    if (cut.t >= cut.dur || cut.skip) { cut = null; cam.z = 1; if (boss && (boss.st === 'intro' || boss.st === 'drop')) { if (boss.type === 'king') { boss.st = 'drop'; } else { boss.y = Math.min(boss.y, a.fl - boss.h); boss.st = 'idle'; boss.t = .6; } } bigTitle('FIGHT!', '', 1); sfx(880, .2, 'square', .05); }
  } else {
    slow = Math.min(1, slow + dt * .6); cut.cx += (pl.x + 13 - cut.cx) * Math.min(1, dt * 3); cut.cy += (pl.y - 20 - cut.cy) * Math.min(1, dt * 3);
    cam.z += (1.35 - cam.z) * Math.min(1, dt * 2);
    if (Math.random() < dt * (cut.mp ? 6 : 3)) confetti(cut.cx + (Math.random() - .5) * 500, cut.cy - 200, 14, 260);
    if (cut.t >= cut.dur || cut.skip) { const b = cut.b; cut = null; cam.z = 1; slow = 1; boss = null; lock = false; $('bossBar').classList.add('hidden'); afterBossWin(b); }
  }
}
function afterBossWin(b) {
  const st = ['eraser', 'stapler', 'king'].indexOf(b);
  const first = !prof.beat[b]; prof.beat[b] = true; prof.unlocked = Math.max(prof.unlocked, Math.min(2, st + 1)); pl.hp = maxHp(); pl.ink = inkMax(); persist(); hud();
  if (b === 'king') { setTimeout(() => endRun(true), 400); return; }
  toast(first ? 'New power unlocked! Head through the door' : 'Head through the door');
}

/* ============ room flow ============ */
function nextRoom() { const n = curIdx + 1; if (n >= ROOMS.length) { endRun(true); return; } curtain(true); setTimeout(() => { enterRoom(n); curtain(false); }, 350); }
function hostRoomLogic(dt) {
  // door → next room (SP: right away; MP: 3s countdown once anyone is at the door)
  const anyDoor = pl.atDoor || (mode === 'mp' && gamePeers.some(p => p.presence && p.presence.room === curIdx && p.presence.door));
  if (mode === 'sp') { if (pl.atDoor && !advT) { advT = 1; nextRoom(); } }
  else { if (anyDoor && doorOpen() && !advT) { advT = Date.now() + 3000; } if (advT && Date.now() >= advT) { advT = 0; enterRoom(curIdx + 1 < ROOMS.length ? curIdx + 1 : curIdx); runNo++; } }
  // boss trigger
  if (cur.kind === 'boss' && !boss && !runBeat[cur.boss] && !cut) { const a = arenaOf(); if (players().some(p => p.x > a.L + 200)) startBossFight(); }
  // party wipe
  if (mode === 'mp') { const alive = players().length; if (!alive && !wipeT) wipeT = Date.now() + 2500; if (wipeT && Date.now() > wipeT) { wipeT = 0; wipes++; resetRoomForWipe(); } }
}
let wipeT = 0, wipes = 0;
function resetRoomForWipe() { boss = null; lock = false; $('bossBar').classList.add('hidden'); spawnEnemies(); proj = []; respawnMP(); toast('The whole party was splatted. Try again!'); }

/* ============ runs ============ */
let run = null; // {id, host, stage, n}
let park = { t: 0, falls: 0, cp: null, cpKey: null, done: false, i: 0 };
const fmtT = t => { const m = Math.floor(t / 60), s2 = t - m * 60; return m + ':' + (s2 < 10 ? '0' : '') + s2.toFixed(1); };
function startCourse(i) { mode = 'peace'; run = null; diff = null; runBeat = {}; arrows = []; weapon = 1; for (const k in keys) keys[k] = 0;
  curtain(true); setTimeout(() => { state = 'play'; setScreen('play'); showOv(null); pl.hp = maxHp(); enterRoom(COURSES[i].i); park = { t: 0, falls: 0, cp: { x: pl.x, y: pl.y }, cpKey: null, done: false, i }; curtain(false); hud(); }, 400); lobbyPresence(); }
function finishCourse() { park.done = true; const i = park.i, best = prof.park[i], nb = !best || park.t < best; if (nb) prof.park[i] = park.t; const first = !prof.parkClear[i]; prof.parkClear[i] = true; persist();
  confetti(pl.x + 13, pl.y - 40, 60, 360); sfx(523, .15); setTimeout(() => sfx(659, .15), 120); setTimeout(() => sfx(784, .3), 240); if (first) award(25 + i * 10);
  setTimeout(() => { $('finTitle').textContent = 'Course complete!'; $('finText').textContent = COURSES[i].cname + ' · time ' + fmtT(park.t) + ' · ' + park.falls + ' falls' + (nb ? ' · new best!' : ' · best ' + fmtT(best)) + (first ? ' · +' + (25 + i * 10) + ' shards' : '');
    $('finNext').classList.toggle('hidden', i + 1 >= COURSES.length); $('finRetry').classList.remove('hidden'); state = 'finaleO'; showOv('finale'); }, 1200); }
function startRun(opts) {
  mode = opts.mp ? 'mp' : 'sp'; run = opts.mp ? opts.run : null; runStage = opts.stage; runBeat = {}; runSeenCut = {}; kills = []; awarded = new Set(); diff = makeDiff(opts.mp ? opts.run.n : 1); weapon = 1; arrows = []; wipes = 0; runNo++;
  for (const k in keys) keys[k] = 0;
  curtain(true); setTimeout(() => { state = 'play'; setScreen('play'); showOv(null); pl.hp = maxHp(); pl.ink = 0; enterRoom(opts.room != null ? opts.room : stageFirst(opts.stage)); curtain(false); hud(); if (mode === 'mp') bigTitle('PARTY OF ' + diff.n, 'difficulty: ' + diff.label, 2.4); }, 400);
  lobbyPresence(); }
function endRun(won) {
  const wasMP = mode === 'mp';
  $('finNext').classList.add('hidden'); $('finRetry').classList.add('hidden');
  if (won) { $('finTitle').textContent = wasMP ? 'Party victory!' : 'The notebook is free'; $('finText').textContent = wasMP ? 'Your party scribbled out the Ink King together: ' + partyNames().join(', ') + '.' : 'You climbed all three pages and beat the Ink King. ' + prof.credits + ' shards in your pocket. Replay any page from the Play book.'; state = 'finaleO'; showOv('finale'); }
  else toLobby();
}
async function toLobby() {
  if (gameRoom) { try { await gameRoom.leave(); } catch (e) {} gameRoom = null; gamePeers = []; }
  mode = 'sp'; run = null; diff = null; boss = null; cut = null; cam.z = 1; slow = 1;
  curtain(true); setTimeout(() => { state = 'lobby'; showOv(null); setScreen('lobby'); pl.hp = maxHp(); enterRoom(-1, 'quiet'); curtain(false); lobbyRender(); lobbyPresence(); }, 350);
}

/* ============ networking ============ */
let myPeer = null, lobbyPeers = [], myParty = null, gameRoom = null, gamePeers = [], lastGo = 0, seenInv = {}, awarded = new Set(), lastSnap = null, lastHostSeen = 0, sentT = 0, lastHitSeq = {};
function lobbyPresence() { if (!net.room) return; net.room.presence({ n: prof.name, c: prof.color, x: Math.round(pl.x), y: Math.round(pl.y), f: pl.face, a: pl.ground ? (Math.abs(pl.vx) > 20 ? 1 : 0) : 2, p: myParty, s: state === 'play' ? 'game' : 'lobby', inv: pendingInv, go: myGo }).catch(() => {}); }
let pendingInv = null, myGo = null;
function onLobbyPeers(ev) {
  const peers = ev.peers || net.room.peers(); const me = peers.find(p => p.isMe); if (me && !myPeer) { myPeer = me.peer; if (!myParty) myParty = myPeer; lobbyPresence(); }
  lobbyPeers = peers.filter(p => !p.isMe && p.presence && p.presence.n);
  // incoming invites
  for (const p of lobbyPeers) { const inv = p.presence.inv; if (inv && inv.to === myPeer && inv.t > (seenInv[p.peer] || 0)) { seenInv[p.peer] = inv.t; showInvite(p.peer, p.presence.n, inv.pid); } }
  // party maintenance: if my leader left or changed party, fall back to my own party
  if (myParty && myParty !== myPeer) { const leader = lobbyPeers.find(p => p.peer === myParty); if (!leader || leader.presence.p !== myParty) { myParty = myPeer; toast('Your party leader left the party'); lobbyPresence(); } }
  // leader started a run
  if (myParty && myParty !== myPeer && state === 'lobby') { const leader = lobbyPeers.find(p => p.peer === myParty); const go = leader && leader.presence.go; if (go && go.t > lastGo && Date.now() - go.t < 20000) { lastGo = go.t; joinRun(go); } }
  lobbyRender();
}
function partyMembers() { const L = []; if (myParty) { L.push({ peer: myPeer, n: prof.name, c: prof.color, me: true }); for (const p of lobbyPeers) if (p.presence.p === myParty) L.push({ peer: p.peer, n: p.presence.n, c: p.presence.c, playing: p.presence.s === 'game' }); } return L; }
function showInvite(peer, name, pid) {
  const box = document.createElement('div'); box.className = 'paper'; const t = document.createElement('div'); t.textContent = name + ' invited you to their party'; box.appendChild(t);
  const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '6px';
  const yes = document.createElement('button'); yes.className = 'pbtn'; yes.textContent = 'Join'; yes.onclick = () => { myParty = pid; lobbyPresence(); box.remove(); toast('You joined ' + name + '\'s party'); lobbyRender(); sfx(660, .1, 'triangle', .05); };
  const no = document.createElement('button'); no.className = 'pbtn'; no.textContent = 'No thanks'; no.onclick = () => box.remove();
  row.appendChild(yes); row.appendChild(no); box.appendChild(row); $('invites').appendChild(box); sfx(880, .12, 'triangle', .05); setTimeout(() => box.remove(), 25000);
}
function invite(peer) { if (!net.room || !myPeer) return; if (myParty !== myPeer && partyMembers().length > 1) { toast('Only your party leader can invite'); return; } myParty = myPeer; pendingInv = { to: peer, pid: myPeer, t: Date.now() }; lobbyPresence(); toast('Invite sent'); sfx(660, .08, 'triangle', .04); }
async function hostRun(stage) {
  const members = partyMembers(); if (members.length < 2) return; const id = myPeer + '-' + Date.now().toString(36);
  myGo = { run: id, stage, n: members.length, host: myPeer, t: Date.now() }; lobbyPresence(); await joinRun(myGo);
}
async function joinRun(go) {
  if (!net.room || !net.room.join) { toast('Online play is not available here'); return; }
  try { gameRoom = await net.room.join('ib-' + go.run); } catch (e) { toast('Could not join the run'); return; }
  gameRoom.onPeers(ev => { gamePeers = (ev.peers || gameRoom.peers()).filter(p => !p.isMe); });
  lastHostSeen = Date.now(); lastHitSeq = {}; awarded = new Set();
  startRun({ mp: true, run: go, stage: go.stage });
}
function gameSend() {
  if (!gameRoom) return; const now = Date.now(); if (now - sentT < 90) return; sentT = now;
  const me = { n: prof.name, c: prof.color, x: Math.round(pl.x), y: Math.round(pl.y), vx: Math.round(pl.vx), f: pl.face, a: pl.ground ? (Math.abs(pl.vx) > 20 ? 1 : 0) : 2, hp: pl.hp, mh: maxHp(), dead: pl.dead > 0 ? 1 : 0, room: curIdx, gl: pl.glide ? 1 : 0, w: weapon, ak: pl.atk > 0 || pl.shoot > 0 ? Math.round(pl.atkAng * 100) : null, door: pl.atDoor ? 1 : 0, hits: myHits };
  if (amHost() && curIdx >= 0) me.H = { r: curIdx, ens: ens.map(e => [e.id, e.type, Math.round(e.x), Math.round(e.y), e.hp, e.max, e.dir || e.face || 1, e.flash > 0 ? 1 : 0, e.st || '', e.summoned ? 1 : 0]),
    b: boss ? { t: boss.type, x: Math.round(boss.x), y: Math.round(boss.y), hp: boss.hp, mx: boss.max, d: boss.dir || 1, st: boss.st, j: +(boss.jaw || 0).toFixed(2), fl: boss.flash > 0 ? 1 : 0 } : null,
    pr: proj.map(p => [p.k, Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.r, p.delay > 0 ? +p.delay.toFixed(2) : 0, p.g || 0, +(p.rot || 0).toFixed(2)]), k: kills.slice(-25), adv: advT, cut: cut ? { k: cut.k, b: cut.b, t0: cut.t0 } : null, beat: runBeat, wipe: wipes, lock: lock ? 1 : 0, ts: now };
  gameRoom.presence(me).catch(() => {});
}
function hostReadClients() { for (const p of gamePeers) { const q = p.presence; if (!q || !q.hits) continue; const last = lastHitSeq[p.peer] || 0; let mx = last; for (const h of q.hits) if (h[0] > last) { mx = Math.max(mx, h[0]); applyHit(h[1], h[2], h[3] / 10, h[4] / 10, false); } lastHitSeq[p.peer] = mx; } }
let snapT = 0, lastCutT0 = 0, lastWipe = 0;
function clientApplySnapshot(dt) {
  const hp = gamePeers.find(p => p.peer === run.host), H2 = hp && hp.presence && hp.presence.H;
  if (!H2) { if (Date.now() - lastHostSeen > 8000) { toast('The host left the run'); toLobby(); } return; }
  lastHostSeen = Date.now();
  if (H2.r !== curIdx) { curtain(true); const r = H2.r; setTimeout(() => { enterRoom(r); curtain(false); }, 300); }
  if (H2.ts !== snapT) { snapT = H2.ts;
    const map = new Map(ens.map(e => [e.id, e])); const next = [];
    for (const a of H2.ens) { let e = map.get(a[0]); if (!e) e = { id: a[0], type: a[1], x: a[2], y: a[3], w: a[1] === 'bug' ? 40 : a[1] === 'bat' ? 30 : a[1] === 'guard' ? 34 : a[1] === 'turret' ? 38 : 40, h: a[1] === 'bug' ? 26 : a[1] === 'bat' ? 24 : a[1] === 'guard' ? 52 : 40, ph: hash(next.length) * 6, flash: 0 };
      e.tx = a[2]; e.ty = a[3]; e.hp = a[4]; e.max = a[5]; e.dir = a[6]; e.face = a[6]; if (a[7]) e.flash = .1; e.st = a[8]; e.summoned = !!a[9]; next.push(e); }
    for (const e of ens) if (!H2.ens.some(a => a[0] === e.id)) splat(e.x + e.w / 2, e.y + e.h / 2, 14, INK, 300);
    ens = next;
    if (H2.b) { if (!boss || boss.type !== H2.b.t) { boss = makeBoss(H2.b.t); boss.x = H2.b.x; boss.y = H2.b.y; $('bossBar').classList.remove('hidden'); } boss.tx = H2.b.x; boss.ty = H2.b.y; boss.hp = H2.b.hp; boss.max = H2.b.mx; boss.dir = H2.b.d; boss.st = H2.b.st; boss.jaw = H2.b.j; if (H2.b.fl) boss.flash = .1; bossBarUpd(); }
    else if (boss) { boss = null; $('bossBar').classList.add('hidden'); }
    proj = H2.pr.map(a => ({ k: a[0], x: a[1], y: a[2], vx: a[3], vy: a[4], r: a[5], delay: a[6], g: a[7], rot: a[8], life: 1 }));
    for (const k of H2.k) if (!awarded.has(k[0])) { awarded.add(k[0]); if (!k[0].startsWith('init')) award(k[1]); }
    runBeat = H2.beat || {}; lock = !!H2.lock; advT = H2.adv || 0;
    if (H2.cut && H2.cut.t0 !== lastCutT0) { lastCutT0 = H2.cut.t0; if (!cut) startCut(H2.cut.k, H2.cut.b, H2.cut.t0); }
    if (H2.wipe !== lastWipe) { lastWipe = H2.wipe; respawnMP(); }
  }
  for (const e of ens) { if (e.tx != null) { e.x += (e.tx - e.x) * Math.min(1, dt * 12); e.y += (e.ty - e.y) * Math.min(1, dt * 12); } e.flash = Math.max(0, (e.flash || 0) - dt); }
  if (boss && boss.tx != null) { boss.x += (boss.tx - boss.x) * Math.min(1, dt * 12); boss.y += (boss.ty - boss.y) * Math.min(1, dt * 12); boss.flash = Math.max(0, boss.flash - dt); }
  for (const p of proj) { if (p.delay > 0) { p.delay -= dt; continue; } p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
}
// on first join of a run, mark existing kills as seen so late joiners aren't paid for old kills
function markExistingKills() { const hp = gamePeers.find(p => p.peer === run.host), H2 = hp && hp.presence && hp.presence.H; if (H2) for (const k of H2.k) awarded.add(k[0]); }

/* ============ lobby UI ============ */
function lobbyRender() {
  if (state !== 'lobby' && state !== 'menuO') return;
  $('myName').textContent = prof.name; $('myInfo').textContent = prof.credits + ' shards · page ' + (prof.unlocked + 1) + ' unlocked';
  const av = $('myAv').getContext('2d'); av.clearRect(0, 0, 88, 88); av.fillStyle = '#2b3152'; av.fillRect(0, 0, 88, 88); drawMiniHead(av, 44, 48, 26, prof.color);
  const L = $('partyList'); L.innerHTML = ''; const mem = partyMembers();
  if (!net.room) { const d = document.createElement('div'); d.textContent = 'Offline: party play needs the online version.'; L.appendChild(d); }
  else for (const m of mem) { const d = document.createElement('div'); const i = document.createElement('i'); i.style.background = m.c; d.appendChild(i); const s = document.createElement('span'); s.textContent = m.n + (m.me ? ' (you)' : '') + (m.peer === myParty ? ' ★' : '') + (m.playing ? ' · playing' : ''); d.appendChild(s); L.appendChild(d); }
  $('leaveParty').classList.toggle('hidden', !(myParty && mem.length > 1));
  const on = lobbyPeers.filter(p => p.presence.s !== 'game').length, play = lobbyPeers.filter(p => p.presence.s === 'game').length;
  $('onlineInfo').textContent = !net.room ? 'You are offline. Single player works; open the online version to meet other players.' : (lobbyPeers.length ? (on + ' other player' + (on === 1 ? '' : 's') + ' in the plaza' + (play ? ', ' + play + ' playing' : '')) : 'Nobody else is here right now. Share the game link with friends to play together.');
}
function lobbyClick(cx, cy) {
  const wx = cam.x + (cx - W / 2) / S, wy = cam.y + (cy - H / 2) / S;
  for (const p of lobbyPeers) { const q = p.presence; if (q.s === 'game' || q.x == null) continue; const r = { x: q.x - 10, y: q.y - 40, w: 46, h: 84 }; if (wx > r.x && wx < r.x + r.w && wy > r.y && wy < r.y + r.h) { openPop(p, cx, cy); return; } }
  $('pop').classList.add('hidden');
}
let popPeer = null;
function openPop(p, cx, cy) { popPeer = p.peer; $('popName').textContent = p.presence.n; const inParty = p.presence.p === myParty; $('popInfo').textContent = inParty ? 'in your party' : 'in the plaza';
  $('popInvite').classList.toggle('hidden', inParty); const e = $('pop'); e.classList.remove('hidden'); e.style.left = clamp(cx - 100, 8, W - 220) + 'px'; e.style.top = clamp(cy - 140, 8, H - 160) + 'px'; }
$('popInvite').onclick = () => { if (popPeer) invite(popPeer); $('pop').classList.add('hidden'); };
$('leaveParty').onclick = () => { myParty = myPeer; pendingInv = null; lobbyPresence(); lobbyRender(); toast('You left the party'); };

/* ============ menus ============ */
let ovReturn = 'lobby';
function closeOv() { showOv(null); state = ovReturn; if (state === 'lobby') { setScreen('lobby'); lobbyRender(); } }
function openPause() { ovReturn = 'play'; state = 'pauseO'; $('pauseInfo').textContent = (mode === 'mp' ? 'Party of ' + (diff ? diff.n : 1) + ' · ' + (diff ? diff.label : '') + ' · ' : '') + prof.credits + ' shards'; showOv('pause'); }
function openShop() { if (cut) return; ovReturn = state === 'play' ? 'play' : 'lobby'; state = 'shopO'; renderShop(); showOv('shop'); }
function pips(n, max) { let s = ''; for (let i = 0; i < max; i++) s += i < n ? '●' : '○'; return s; }
function renderShop() { $('shopCr').textContent = prof.credits; const g = $('shopGrid'); g.innerHTML = '';
  for (const u of UPG) { const lv = prof.up[u.k], d = document.createElement('div'); d.className = 'tile'; const b = document.createElement('b'); b.textContent = u.name; d.appendChild(b); const s = document.createElement('small'); s.textContent = u.d; d.appendChild(s);
    const p = document.createElement('span'); p.className = 'pips'; p.textContent = pips(lv, u.max); d.appendChild(p);
    const btn = document.createElement('button'); btn.className = 'pbtn'; if (lv >= u.max) { btn.textContent = 'Maxed'; btn.disabled = true; } else { const c = u.cost[lv]; btn.textContent = 'Buy · ' + c; btn.disabled = prof.credits < c; btn.onclick = () => { if (prof.credits < c) return; prof.credits -= c; prof.up[u.k]++; if (u.k === 'hp') pl.hp++; persist(); renderShop(); hud(); sfx(880, .15, 'sine', .06, 300); }; }
    d.appendChild(btn); g.appendChild(d); }
  for (const c of CHARMS) { const own = prof.charms.owned.includes(c.id), on = charmOn(c.id), d = document.createElement('div'); d.className = 'tile'; const b = document.createElement('b'); b.textContent = 'Charm: ' + c.name; d.appendChild(b); const sm = document.createElement('small'); sm.textContent = c.d + (own ? '' : ' · costs ' + c.cost + ' shards'); d.appendChild(sm); const btn = document.createElement('button'); btn.className = 'pbtn';
    if (!own) { btn.textContent = 'Buy · ' + c.cost; btn.disabled = prof.credits < c.cost; btn.onclick = () => { if (prof.credits < c.cost) return; prof.credits -= c.cost; prof.charms.owned.push(c.id); if (prof.charms.eq.length < 2) prof.charms.eq.push(c.id); persist(); renderShop(); hud(); sfx(880, .15, 'sine', .06, 300); }; }
    else if (on) { btn.textContent = 'Unequip'; btn.onclick = () => { prof.charms.eq = prof.charms.eq.filter(x => x !== c.id); persist(); renderShop(); hud(); }; }
    else { btn.textContent = 'Equip (' + prof.charms.eq.length + '/2)'; btn.disabled = prof.charms.eq.length >= 2; btn.onclick = () => { if (prof.charms.eq.length >= 2) return; prof.charms.eq.push(c.id); persist(); renderShop(); hud(); }; }
    d.appendChild(btn); g.appendChild(d); }
  const w = document.createElement('div'); w.className = 'tile'; w.innerHTML = '<b>Your weapons</b><small></small>'; w.querySelector('small').textContent = 'Sword (key 1): ' + swordDmg() + ' damage. Bow (key 2): ' + bowDmg() + ' damage per arrow. Beating bosses makes both stronger.'; g.appendChild(w); }
$('shopDone').onclick = closeOv; $('shopBtn').onclick = openShop; $('lShop').onclick = openShop;
$('pauseBtn').onclick = () => { if (state === 'play') openPause(); };
$('resumeBtn').onclick = closeOv; $('pHelp').onclick = () => { ovReturn = 'play'; state = 'helpO'; showOv('help'); };
$('helpClose').onclick = closeOv; $('lHelp').onclick = () => { ovReturn = 'lobby'; state = 'helpO'; showOv('help'); };
$('leaveRun').onclick = () => { showOv(null); toLobby(); };
$('finBtn').onclick = () => { showOv(null); toLobby(); };
$('finNext').onclick = () => { showOv(null); startCourse(park.i + 1); };
$('finRetry').onclick = () => { showOv(null); startCourse(park.i); };
$('lOut').onclick = () => { if (net.room) net.room.presence({ s: 'away', n: null }).catch(() => {}); state = 'account'; setScreen('none'); openAccount(); };
$('playBig').onclick = openPlay;
function openPlay() { if (state !== 'lobby') return; ovReturn = 'lobby'; state = 'menuO'; renderPlay(); showOv('playMenu'); }
$('playClose').onclick = closeOv;
let playMode = 'adv';
function modeTile(k, title, sub, col) { const b = document.createElement('button'); b.className = 'tile mode' + (playMode === k ? ' sel' : ''); const sw = document.createElement('div'); sw.className = 'sw'; sw.style.background = col; b.appendChild(sw); const t = document.createElement('b'); t.textContent = title; b.appendChild(t); const s2 = document.createElement('small'); s2.textContent = sub; b.appendChild(s2); b.onclick = () => { playMode = k; renderPlay(); sfx(600, .05, 'triangle', .03); }; return b; }
function stageCard(i, label, extra, onclick, locked) { const b = document.createElement('button'); b.className = 'tile'; b.disabled = !!locked; const n = document.createElement('small'); n.textContent = label; b.appendChild(n); const t = document.createElement('b'); t.textContent = STAGES[i].name; b.appendChild(t);
  const sw = document.createElement('div'); sw.className = 'sw'; const A = AREA[['gutter', 'margins', 'spire'][i]]; sw.style.background = 'linear-gradient(180deg,' + A.bg + ' 0 55%,' + A.rock + ' 55% 100%)'; b.appendChild(sw);
  const s2 = document.createElement('small'); s2.textContent = extra; b.appendChild(s2); b.onclick = onclick; return b; }
function renderPlay() {
  const mg = $('modeGrid'); mg.innerHTML = '';
  const cpR = prof.cp && ROOMS[prof.cp.room];
  mg.appendChild(modeTile('adv', 'Adventure', cpR ? 'continue on page ' + (cpR.stage + 1) + ': ' + STAGES[cpR.stage].name : 'start the climb: 3 pages, 3 bosses', 'linear-gradient(135deg,#4a5574,#1c2133)'));
  mg.appendChild(modeTile('peace', 'Peaceful', 'no enemies, just parkour · ' + Object.keys(prof.parkClear || {}).length + '/' + COURSES.length + ' courses done', 'linear-gradient(135deg,#7a8a5a,#2b3a22)'));
  mg.appendChild(modeTile('mp', 'Multiplayer', !net.room ? 'needs the online version' : partyMembers().length > 1 ? 'party of ' + partyMembers().length + ' ready' : 'invite friends to your party first', 'linear-gradient(135deg,#94705a,#2b1b16)'));
  const pane = $('modePane'); pane.innerHTML = '';
  const note = t => { const p = document.createElement('p'); p.textContent = t; pane.appendChild(p); };
  const grid = () => { const g = document.createElement('div'); g.className = 'grid'; pane.appendChild(g); return g; };
  if (playMode === 'adv') {
    const row = document.createElement('div'); row.className = 'row'; const go = document.createElement('button'); go.className = 'pbtn big red'; go.textContent = cpR ? 'CONTINUE ADVENTURE' : 'START ADVENTURE';
    go.onclick = () => { showOv(null); if (cpR) startRun({ mp: false, stage: cpR.stage, room: prof.cp.room }); else startRun({ mp: false, stage: 0 }); }; row.appendChild(go); pane.appendChild(row);
    if (cpR) note('You will start from your last checkpoint' + (cpR.kind === 'prep' ? ', the rest stop just before the boss.' : ', the start of the page.'));
    note('Or replay any page you have reached:'); const g = grid();
    for (let i = 0; i < 3; i++) g.appendChild(stageCard(i, 'Page ' + (i + 1), i > prof.unlocked ? 'Locked: beat ' + BOSS[STAGES[i - 1].boss].name.toLowerCase() + ' first' : 'boss: ' + BOSS[STAGES[i].boss].name.toLowerCase() + (prof.beat[STAGES[i].boss] ? ' (beaten)' : ''), () => { showOv(null); startRun({ mp: false, stage: i }); }, i > prof.unlocked));
  } else if (playMode === 'peace') {
    note('Pure parkour: no enemies and no hearts to lose. Falling sends you back to the last flag. You have every move here: dash, glide, wall-jump and double jump. Finish a course to unlock the next one.');
    const g = grid(); const open = Object.keys(prof.parkClear || {}).length;
    COURSES.forEach((c, i) => { const b = document.createElement('button'); b.className = 'tile'; b.disabled = i > open; const n = document.createElement('small'); n.textContent = 'Course ' + (i + 1); b.appendChild(n); const t = document.createElement('b'); t.textContent = c.cname; b.appendChild(t);
      const sw = document.createElement('div'); sw.className = 'sw'; const A = AREA[c.area]; sw.style.background = 'linear-gradient(180deg,' + A.bg + ' 0 55%,' + A.rock + ' 55% 100%)'; b.appendChild(sw);
      const s2 = document.createElement('small'); s2.textContent = i > open ? 'Locked: finish course ' + i + ' first' : prof.park[i] ? 'best time ' + fmtT(prof.park[i]) : 'not finished yet · +' + (25 + i * 10) + ' shards'; b.appendChild(s2);
      b.onclick = () => { showOv(null); startCourse(i); }; g.appendChild(b); });
  } else {
    const mem = partyMembers(), leader = myParty === myPeer;
    if (!net.room) { note(window.inkApp ? 'Multiplayer runs in the online lobby. It opens in its own window; sign in to Claude there once, then invite your friends.' : 'Multiplayer needs the online version of Inkbound, where other players can see you.'); if (window.inkApp) { const row = document.createElement('div'); row.className = 'row'; const b = document.createElement('button'); b.className = 'pbtn big red'; b.textContent = 'OPEN ONLINE LOBBY'; b.onclick = () => window.inkApp.openOnline(); row.appendChild(b); pane.appendChild(row); } }
    else if (mem.length < 2) note('You need a party first. Close this, click another player in the plaza and invite them. 2 players is easy, 5 is really hard.');
    else if (!leader) note('You are in a party of ' + mem.length + '. Wait for your party leader to pick a page; you will join automatically.');
    else { const d = makeDiffFor(mem.length); note('Party of ' + mem.length + ' · difficulty: ' + d.label + '. More players means tougher enemies, extra mobs and stronger bosses. Pick a page:'); const g = grid();
      for (let i = 0; i < 3; i++) g.appendChild(stageCard(i, 'Page ' + (i + 1), i > prof.unlocked ? 'Locked for the leader' : 'boss: ' + BOSS[STAGES[i].boss].name.toLowerCase(), () => { showOv(null); hostRun(i); }, i > prof.unlocked)); }
  }
}
function makeDiffFor(n) { const m = mode; mode = 'mp'; const d = makeDiff(n); mode = m; return d; }

/* ============ account ============ */
let accTab = 'new', pickColor = COLORS[0];
function openAccount() { state = 'account'; showOv('account'); const has = !!(prof && prof.name); accTab = has ? 'login' : 'new'; renderAccount(); }
function renderAccount() {
  document.querySelectorAll('#accTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === accTab));
  $('accLogin').classList.toggle('hidden', accTab !== 'login'); $('accNew').classList.toggle('hidden', accTab !== 'new');
  $('accTitle').textContent = accTab === 'login' ? 'Welcome back' : 'Create your account';
  if (accTab === 'login') $('accWelcome').textContent = prof.name ? 'Log in as ' + prof.name + '. You have ' + prof.credits + ' shards and page ' + (prof.unlocked + 1) + ' unlocked.' : 'No account on this device yet. Make one under New account.';
  $('loginBtn').disabled = !prof.name;
  $('accNote').textContent = uid ? 'No password needed: your account is locked to your Claude sign-in, so nobody else can log in as you.' : 'This account is saved on this device. Play the online version to keep it with your Claude sign-in.';
  const cp = $('colorPick'); cp.innerHTML = ''; for (const c of COLORS) { const b = document.createElement('button'); b.style.background = c; b.className = c === pickColor ? 'on' : ''; b.setAttribute('aria-label', 'colour ' + c); b.onclick = () => { pickColor = c; renderAccount(); }; cp.appendChild(b); }
}
document.querySelectorAll('#accTabs button').forEach(b => b.onclick = () => { accTab = b.dataset.t; renderAccount(); });
$('loginBtn').onclick = () => enterLobby();
$('createBtn').onclick = () => { const n = $('uname').value.trim(); if (!/^[A-Za-z0-9_ ]{3,14}$/.test(n)) { $('accErr').textContent = 'Use 3–14 letters, numbers or spaces.'; return; }
  const keep = prof.name ? false : true; if (!keep) prof = NEWPROF(); prof.name = n; prof.color = pickColor; persist(); $('accErr').textContent = ''; enterLobby(); };
$('uname').addEventListener('keydown', e => { if (e.key === 'Enter') $('createBtn').click(); });
const TUT = [
  ['Move and jump', 'A and D to run. Space to jump. Jump again in the air to glide.'],
  ['Fight', 'Click to slash where your cursor is. Press 1 for the sword and 2 for the bow. W aims the sword up.'],
  ['Dash and climb', 'Shift dashes. After Sticky Gloves you can jump off walls. After Paper Wings you can double jump.'],
  ['Rest and save', 'Ink fountains heal you and save your checkpoint. If you die, part of your shards drop where you fell. Walk back to them to get them back.'],
  ['Shop and charms', 'Press B to open the shop. Spend shards on upgrades and charms. Charms give you a passive boost, and you can equip two.'],
  ['Play', 'Open the Play book in the lobby. Adventure is the story. Peaceful has parkour courses. Multiplayer lets your party share a harder run.'],
];
let tutStep = 0;
function showTutorial() { if (prof.seen.tut) return; tutStep = 0; const o = document.createElement('div'); o.id = 'tutorial'; o.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(10,9,16,.55)'; document.body.appendChild(o); drawTut(o); }
function drawTut(o) { const [t, d] = TUT[tutStep]; o.innerHTML = ''; const box = document.createElement('div'); box.className = 'paper'; box.style.cssText = 'max-width:460px;padding:22px 26px;text-align:center'; box.innerHTML = '<small>How to play · ' + (tutStep + 1) + ' of ' + TUT.length + '</small>'; const h = document.createElement('h2'); h.textContent = t; const p = document.createElement('p'); p.textContent = d; box.appendChild(h); box.appendChild(p); const row = document.createElement('div'); row.className = 'row'; const skip = document.createElement('button'); skip.className = 'pbtn'; skip.textContent = 'Skip'; skip.onclick = () => endTut(o); const next = document.createElement('button'); next.className = 'pbtn big red'; next.textContent = tutStep === TUT.length - 1 ? 'Start' : 'Next'; next.onclick = () => { if (tutStep >= TUT.length - 1) endTut(o); else { tutStep++; drawTut(o); } }; row.appendChild(skip); row.appendChild(next); box.appendChild(row); o.appendChild(box); }
function endTut(o) { prof.seen.tut = true; persist(); o.remove(); }
function enterLobby() { showOv(null); state = 'lobby'; setScreen('lobby'); enterRoom(-1, 'quiet'); pl.hp = maxHp(); lobbyRender(); lobbyPresence(); showTutorial(); bigTitle('The Inkwell Plaza', 'meet other doodles · press ↑ at the Play book', 2.6); sfx(523, .12, 'triangle', .05); }

/* ============ drawing: background ============ */
function silhouette(kind, x, base, h, s, col) { ctx.fillStyle = col;
  if (kind === 'pencil') { const w = 9 + hash(s) * 9; h *= 1.5; polyPath([[x - w, base], [x - w, base - h], [x, base - h - w * 1.6], [x + w, base - h], [x + w, base]]); ctx.fill(); }
  else if (kind === 'bottle') { const w = 36 + hash(s) * 30; polyPath([[x - w, base], [x - w, base - h * .55], [x - w * .4, base - h * .7], [x - w * .4, base - h], [x + w * .4, base - h], [x + w * .4, base - h * .7], [x + w, base - h * .55], [x + w, base]]); ctx.fill(); for (let i = 0; i < 3; i++) ctx.fillRect(x - w + hash(s + i) * w * 2, base - h * .55, 6, 20 + hash(s + i + 5) * 60); }
  else if (kind === 'gear') { const r = h * .35, cy = base - h * .45, n = 10; ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + gt * .05 * (s % 2 ? 1 : -1), rr = i % 2 ? r : r * 1.18; ctx.lineTo(x + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.fillRect(x - 8, cy, 16, base - cy); }
  else { const w = 14 + hash(s) * 16; polyPath([[x - w, base], [x - w, base - h], [x - w * 1.3, base - h], [x, base - h - h * .45], [x + w * 1.3, base - h], [x + w, base - h], [x + w, base]]); ctx.fill(); } }
function drawBG() { const A = AREA[cur.area]; const z = S * cam.z;
  ctx.fillStyle = A.bg; ctx.fillRect(0, 0, W, H);
  if (A.moon) { const mx = W * .78 - cam.x * .03 * S, my = H * .2 - cam.y * .03 * S; glowAt(mx, my, 170 * S, '255,245,220', .3); ctx.fillStyle = 'rgba(255,250,235,.88)'; ctx.beginPath(); ctx.arc(mx, my, 46 * S, 0, 7); ctx.fill(); ctx.fillStyle = A.bg; ctx.beginPath(); ctx.arc(mx + 16 * S, my - 8 * S, 40 * S, 0, 7); ctx.fill(); }
  for (const [f, col, sp, hmin, hmax, off] of [[.12, A.far, 170, 140, 360, 1], [.3, A.mid, 260, 100, 260, 7]]) {
    const base = H * .92 - (cam.y - cur.h * T / 2) * f * S * .6, x0 = cam.x * f;
    for (let i = Math.floor((x0 - W / S / 2 - 200) / sp); i < (x0 + W / S / 2 + 200) / sp; i++) { const wx = i * sp + hash(i + off) * sp * .5, sx = (wx - x0) * S + W / 2, h = (hmin + hash(i * 7 + off) * (hmax - hmin)); ctx.save(); ctx.translate(sx, 0); ctx.scale(S, S); silhouette(A.sil, 0, base / S, h, i + off * 100, col); ctx.restore(); }
    ctx.fillStyle = col; ctx.fillRect(0, base, W, H - base + 2);
    const fg = ctx.createLinearGradient(0, base - 170 * S, 0, base + 20); fg.addColorStop(0, A.fog + '0)'); fg.addColorStop(1, A.fog + '.6)'); ctx.fillStyle = fg; ctx.fillRect(0, base - 170 * S, W, 190 * S + 20); }
  for (let i = 0; i < 40; i++) { const x = ((hash(i) * W * 1.3 + gt * 12 * (hash(i + 9) - .3) * S - cam.x * .2 * S) % W + W) % W, y = ((H - (gt * 18 * (.4 + hash(i + 1)) * S + hash(i + 2) * H) - cam.y * .15 * S) % H + H) % H, r = (1 + hash(i + 4) * 2.5) * S; ctx.fillStyle = 'rgba(' + A.mote + ',' + (.25 + .5 * Math.abs(Math.sin(gt + i))) + ')'; ctx.fillRect(x, y, r, r); } }

/* ============ drawing: terrain & decor ============ */
const pats = {}; function hatchPat(A) { if (pats[A.rock]) return pats[A.rock]; const c = document.createElement('canvas'); c.width = c.height = 28; const x = c.getContext('2d'); x.strokeStyle = A.hatch; x.lineWidth = 2; x.beginPath(); for (let i = -28; i < 56; i += 9) { x.moveTo(i, 28); x.lineTo(i + 28, 0); } x.stroke(); return pats[A.rock] = ctx.createPattern(c, 'repeat'); }
const cj = (x, y, k) => J(x * 31.7 + y * 17.3 + k) * 2.2;
function drawTerrain(x0, x1, y0, y1) { const A = AREA[cur.area];
  ctx.beginPath(); for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tile(tx, ty) === '#') ctx.rect(tx * T - .5, ty * T - .5, T + 1, T + 1); ctx.fillStyle = A.rock; ctx.fill(); ctx.fillStyle = hatchPat(A); ctx.fill();
  const ink = new Path2D(), hi = new Path2D();
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (tile(tx, ty) !== '#') continue; const X = tx * T, Y = ty * T; const P = (a, b) => [a * T + cj(a, b, 0), b * T + cj(a, b, 9)];
    const seg = (p, q, path) => { path.moveTo(p[0], p[1]); path.lineTo((p[0] + q[0]) / 2 + J(tx * 7 + ty * 3 + p[0]) * 1.5, (p[1] + q[1]) / 2 + J(tx * 5 + ty * 11 + p[1]) * 1.5); path.lineTo(q[0], q[1]); };
    if (tile(tx, ty - 1) !== '#') { seg(P(tx, ty), P(tx + 1, ty), ink); hi.moveTo(X + 3, Y + 5); hi.lineTo(X + T - 3, Y + 5); }
    if (tile(tx, ty + 1) !== '#') seg(P(tx, ty + 1), P(tx + 1, ty + 1), ink); if (tile(tx - 1, ty) !== '#') seg(P(tx, ty), P(tx, ty + 1), ink); if (tile(tx + 1, ty) !== '#') seg(P(tx + 1, ty), P(tx + 1, ty + 1), ink); }
  ctx.strokeStyle = A.edge; ctx.globalAlpha = .55; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke(hi); ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(ink);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const c = tile(tx, ty), X = tx * T, Y = ty * T, id = tx * 7 + ty * 13;
    if (c === '#') { if (lock && rawTile(tx, ty) !== '#') { ctx.fillStyle = '#111'; ctx.fillRect(X, Y, T, T); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(X + 5 + i * 10, Y); ctx.lineTo(X + 5 + i * 10, Y + T); } ctx.stroke(); } continue; }
    if (c === '.' || c === '@') continue; drawDecor(c, X, Y, id, tx, ty); } }
function drawDecor(c, X, Y, id, tx, ty) {
  if (c === '=') { const g = ctx.createLinearGradient(0, Y, 0, Y + 14); g.addColorStop(0, '#e2b77a'); g.addColorStop(1, '#8e5f33'); ctx.fillStyle = g; ctx.fillRect(X + 1, Y + 1, T - 2, 12); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(X + 1, Y + 1, T - 2, 12); ctx.strokeStyle = 'rgba(70,38,16,.4)'; ctx.lineWidth = 1.2; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(X + 4, Y + 5 + i * 4); ctx.quadraticCurveTo(X + T / 2, Y + 4 + i * 4 + J(id + i) * 1.5, X + T - 4, Y + 5 + i * 4); ctx.stroke(); } ctx.fillStyle = 'rgba(255,240,200,.75)'; ctx.fillRect(X + 2, Y + 2, T - 4, 2); ctx.fillStyle = '#4a2c18'; ctx.beginPath(); ctx.arc(X + 6, Y + 7, 1.6, 0, 7); ctx.arc(X + T - 6, Y + 7, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(X + 2, Y + 13, T - 4, 3); if (tile(tx - 1, ty) !== '=') { ctx.fillStyle = 'rgba(236,217,143,.85)'; ctx.fillRect(X - 4, Y + 1, 14, 12); } }
  else if (c === '^') { for (let i = 0; i < 3; i++) { const a = X + i * T / 3, tipX = a + T / 6 + J(id + i) * 1.5, tipY = Y + 14 + J(id + i + 3) * 2; const g = ctx.createLinearGradient(tipX, tipY, tipX, Y + T); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#a9a4b8'); ctx.beginPath(); ctx.moveTo(a, Y + T); ctx.lineTo(tipX, tipY); ctx.lineTo(a + T / 3, Y + T); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = 'rgba(40,36,60,.35)'; ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(a + T / 3, Y + T); ctx.lineTo(tipX + 2, Y + T); ctx.closePath(); ctx.fill(); } }
  else if (c === '~') { const top = tile(tx, ty - 1) !== '~'; ctx.fillStyle = '#0c0e1c'; ctx.beginPath(); if (top) { ctx.moveTo(X, Y + 14 + Math.sin(X * .05 + gt * 3) * 3); ctx.lineTo(X + T / 2, Y + 14 + Math.sin((X + 20) * .05 + gt * 3) * 3); ctx.lineTo(X + T, Y + 14 + Math.sin((X + 40) * .05 + gt * 3) * 3); } else { ctx.moveTo(X, Y); ctx.lineTo(X + T, Y); } ctx.lineTo(X + T, Y + T); ctx.lineTo(X, Y + T); ctx.closePath(); ctx.fill(); if (top) { ctx.fillStyle = 'rgba(120,140,230,.5)'; ctx.beginPath(); ctx.arc(X + 10 + ((gt * 20 + id) % 20), Y + 26, 2.5, 0, 7); ctx.fill(); } }
  else if (c === 'C') { const k = crumb[tx + ',' + ty], sh = k && k.t > 0 ? J(gt * 80) * 2.5 : 0; ctx.save(); ctx.translate(sh, 0); sketchRect(X + 1, Y + 2, T - 2, T - 6, id, '#fffdf6', 2.5); ctx.strokeStyle = 'rgba(79,127,208,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let ly = Y + 10; ly < Y + T - 4; ly += 8) { ctx.moveTo(X + 3, ly); ctx.lineTo(X + T - 3, ly); } ctx.stroke(); ctx.restore(); }
  else if (c === 'L') { const lx = X + 26, ly = Y + 12, fl = Math.sin(gt * 13 + id) * .8; line(X + 10, Y + T, X + 10, Y - 4, id, 4, '#4a4a55'); line(X + 10, Y - 4, X + 24, Y - 4, id + 3, 3, '#4a4a55'); line(X + 24, Y - 4, X + 26, Y - 4, id + 4, 3, '#4a4a55'); ctx.fillStyle = '#4a4a55'; ctx.fillRect(X + 4, Y + T - 6, 12, 6); glowAt(lx, ly + 4, 120 + Math.sin(gt * 3) * 6, '255,207,107', .45); const gl = ctx.createLinearGradient(lx - 10, ly, lx + 10, ly + 24); gl.addColorStop(0, '#fff3c4'); gl.addColorStop(1, '#f2b15a'); ctx.beginPath(); ctx.moveTo(lx - 9, ly + 2); ctx.lineTo(lx + 9, ly + 2); ctx.lineTo(lx + 7, ly + 24); ctx.lineTo(lx - 7, ly + 24); ctx.closePath(); ctx.fillStyle = gl; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#4a4a55'; ctx.fillRect(lx - 10, ly - 2, 20, 4); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(lx, ly + 12 + fl * .4, 3.5, 6 + fl, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.ellipse(lx, ly + 13, 1.6, 3.2, 0, 0, 7); ctx.fill(); }
  else if (c === 'Q') { const fl = Math.sin(gt * 13 + id) * 1.2; glowAt(X + 20, Y + 14, 56, '255,190,110', .4); const wg = ctx.createLinearGradient(X + 14, 0, X + 26, 0); wg.addColorStop(0, '#fbf3dc'); wg.addColorStop(1, '#d8c9a6'); ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(X + 14, Y + T); ctx.lineTo(X + 14, Y + 22); ctx.quadraticCurveTo(X + 20, Y + 19, X + 26, Y + 22); ctx.lineTo(X + 26, Y + T); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(120,90,60,.35)'; ctx.fillRect(X + 14, Y + 30, 2, 10); ctx.fillStyle = INK; ctx.fillRect(X + 19.5, Y + 19, 1, 4); ctx.fillStyle = '#f08a2c'; ctx.beginPath(); ctx.ellipse(X + 20 + fl * .5, Y + 15, 3.2, 6.5 + fl, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.ellipse(X + 20, Y + 16.5, 1.6, 3.4, 0, 0, 7); ctx.fill(); }
  else if (c === 'K') { const x0 = X - 20, y0 = Y - 80, w = 80, h = 120; const bg = ctx.createLinearGradient(x0, 0, x0 + w, 0); bg.addColorStop(0, '#5e3d25'); bg.addColorStop(.5, '#744c2d'); bg.addColorStop(1, '#4a2e1b'); ctx.fillStyle = bg; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = '#2a1a10'; ctx.fillRect(x0 + 6, y0 + 8, w - 12, h - 14); for (let r = 0; r < 3; r++) { const sy = y0 + 8 + r * 38; ctx.fillStyle = '#6e4a2e'; ctx.fillRect(x0 + 6, sy + 30, w - 12, 4); for (let b = 0; b < 7; b++) { const bh = 20 + hash(id + r * 9 + b) * 9, bx = x0 + 10 + b * 9.5; ctx.fillStyle = ['#c24a3a', '#3f6fc0', '#d9a03a', '#4f9a4f', '#8a4fb8', '#e8dcc0'][Math.floor(hash(id + b * 3 + r) * 6)]; ctx.fillRect(bx, sy + 30 - bh, 7.5, bh); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(bx + 1, sy + 30 - bh + 2, 1.5, bh - 4); ctx.fillStyle = 'rgba(255,240,200,.75)'; ctx.fillRect(bx + 1.5, sy + 30 - bh + 6, 4.5, 2); } } ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, w, h); ctx.lineWidth = 2; ctx.strokeRect(x0 + 6, y0 + 8, w - 12, h - 14); const cg = ctx.createLinearGradient(0, y0 - 6, 0, y0 + 2); cg.addColorStop(0, '#9a6a44'); cg.addColorStop(1, '#6e4a2e'); ctx.fillStyle = cg; ctx.fillRect(x0 - 4, y0 - 6, w + 8, 8); ctx.strokeRect(x0 - 4, y0 - 6, w + 8, 8); }
  else if (c === 'Y') { const sw = Math.sin(gt * 1.5 + id) * 3; line(X - 30, Y, X + 70, Y, id, 3, '#5a3a22'); ctx.beginPath(); ctx.arc(X - 30, Y, 4, 0, 7); ctx.arc(X + 70, Y, 4, 0, 7); ctx.fillStyle = '#c9a06a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); const cg = ctx.createLinearGradient(X - 10, 0, X + 50, 0); cg.addColorStop(0, '#5e1a28'); cg.addColorStop(.5, '#8a2a3a'); cg.addColorStop(1, '#5e1a28'); polyPath([[X - 10, Y], [X + 50, Y], [X + 50 + sw, Y + 90], [X + 30 + sw * .5, Y + 78], [X + 20 + sw, Y + 90], [X + 10 + sw * .5, Y + 78], [X - 10 + sw, Y + 90]]); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; for (const fx of [5, 20, 35]) { ctx.beginPath(); ctx.moveTo(X + fx + sw * .3, Y + 4); ctx.lineTo(X + fx + sw * .3 + 1, Y + 74); ctx.stroke(); } ctx.strokeStyle = '#e0a83a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X - 6 + sw * .4, Y + 4); ctx.lineTo(X - 6 + sw * .4, Y + 84); ctx.stroke(); const eg = ctx.createRadialGradient(X + 18 + sw * .5, Y + 34, 2, X + 20 + sw * .5, Y + 36, 12); eg.addColorStop(0, '#ffe9a0'); eg.addColorStop(1, '#c08a22'); ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(X + 20 + sw * .5, Y + 36, 11, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#7a2230'; ctx.font = '16px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('I', X + 20 + sw * .5, Y + 37); }
  else if (c === 'U') { sketchRect(X + 2, Y + 6, T - 4, T - 6, id, '#b88d58', 2.5); line(X + 4, Y + 8, X + T - 4, Y + T - 2, id, 2, '#6b4a2b'); line(X + T - 4, Y + 8, X + 4, Y + T - 2, id + 1, 2, '#6b4a2b'); }
  else if (c === 'F') { glowAt(X + 20, Y + 10, 96, '140,170,255', .4); const bg = ctx.createLinearGradient(X - 14, 0, X + 54, 0); bg.addColorStop(0, '#7a8196'); bg.addColorStop(.5, '#a3abc2'); bg.addColorStop(1, '#5a6178'); polyPath([[X - 14, Y + 14], [X + 54, Y + 14], [X + 50, Y + 34], [X - 10, Y + 34]]); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#2c3e7a'; ctx.beginPath(); ctx.ellipse(X + 20, Y + 15, 26, 4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(190,215,255,.7)'; ctx.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const rr = ((gt * .8 + i * .5) % 1) * 22; ctx.beginPath(); ctx.ellipse(X + 20, Y + 15, rr, rr * .18, 0, 0, 7); ctx.stroke(); } sketchRect(X + 10, Y - 6, 20, 22, id + 1, '#8b93a6', 2.5); ctx.fillStyle = '#c9d4ea'; ctx.beginPath(); ctx.arc(X + 20, Y - 8, 6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 4; i++) { const t = (gt * 1.5 + i / 4) % 1; ctx.fillStyle = 'rgba(190,215,255,' + (1 - t) + ')'; ctx.beginPath(); ctx.arc(X + 20 + Math.sin(i * 2) * 6 * t, Y - 16 - t * 26, 2.6, 0, 7); ctx.fill(); } }
  else if (c === 'N') { line(X + 8, Y + T, X + 8, Y - 30, id, 4, '#5a3a22'); line(X + 52, Y + T, X + 52, Y - 30, id + 1, 4, '#5a3a22'); const bg = ctx.createLinearGradient(0, Y - 56, 0, Y - 10); bg.addColorStop(0, '#d9b47a'); bg.addColorStop(1, '#a87c46'); sketchRect(X - 6, Y - 56, 72, 46, id, '#c9a06a', 3); ctx.fillStyle = bg; ctx.fillRect(X - 3, Y - 53, 66, 40); ctx.strokeStyle = 'rgba(70,40,20,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(X - 3, Y - 48 + i * 10); ctx.lineTo(X + 63, Y - 49 + i * 10); ctx.stroke(); } ctx.save(); ctx.translate(X + 14, Y - 38); ctx.rotate(-.06); ctx.fillStyle = '#fff8e6'; ctx.fillRect(-12, -10, 24, 28); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-12, -10, 24, 28); ctx.restore(); ctx.save(); ctx.translate(X + 46, Y - 36); ctx.rotate(.08); ctx.fillStyle = '#fff8e6'; ctx.fillRect(-13, -9, 26, 22); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-13, -9, 26, 22); ctx.restore(); ctx.fillStyle = '#d9553f'; ctx.beginPath(); ctx.arc(X + 14, Y - 50, 3.5, 0, 7); ctx.arc(X + 46, Y - 49, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.font = '13px "Patrick Hand"'; ctx.textAlign = 'center'; ctx.fillText(curIdx < 0 ? 'news' : 'SHOP', X + 14, Y - 34); ctx.fillText(curIdx < 0 ? 'parties!' : 'press B', X + 46, Y - 36); }
  else if (c === 'M') { const g = .4 + .2 * Math.sin(gt * 2 + id); glowAt(X + 20, Y + 28, 70, '120,255,190', g * .6); sketchRect(X + 17, Y + 26, 6, 14, id, '#d8f5e8', 2); polyPath([[X + 6, Y + 28], [X + 20, Y + 14], [X + 34, Y + 28]]); ctx.fillStyle = '#7dffc4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); }
  else if (c === 'V') { polyPath([[X, Y], [X + 40, Y], [X + 24, Y + 56 + Math.sin(id) * 10], [X + 18, Y + 70]]); ctx.fillStyle = AREA[cur.area].rock; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); const dy = (gt * 120 + id * 40) % 220; ctx.fillStyle = 'rgba(140,255,200,.6)'; ctx.beginPath(); ctx.arc(X + 19, Y + 72 + dy, 3, 0, 7); ctx.fill(); }
  else if (c === 'j') { sketchRect(X - 10, Y + 20, 60, 8, id, '#8a6a48', 2.5); line(X - 4, Y + 28, X - 4, Y + T, id, 3, '#6b4a2b'); line(X + 44, Y + 28, X + 44, Y + T, id + 1, 3, '#6b4a2b'); sketchRect(X - 10, Y, 60, 6, id + 2, '#8a6a48', 2); }
  else if (c === 'T') { const sway = Math.sin(gt + id) * 2; line(X + 20, Y + T, X + 20 + sway, Y - 60, id, 6, '#3a2a1f'); blob(X + 20 + sway, Y - 80, 34, id, '#3d5a4a', 3); blob(X + 4 + sway, Y - 62, 20, id + 3, '#4b6b58', 2.5); }
  else if (c === 'Z') { // the Play book: an open giant notebook on a stand, glowing
    glowAt(X + 20, Y - 40, 160 + Math.sin(gt * 2) * 8, '255,230,170', .45); sketchRect(X - 20, Y - 6, 80, 46, id, '#5a3e2b', 3);
    ctx.save(); ctx.translate(X + 20, Y - 40); ctx.rotate(Math.sin(gt) * .02); polyPath([[-70, -46], [0, -36], [70, -46], [70, 30], [0, 38], [-70, 30]]); ctx.fillStyle = '#fff8e6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, 38); ctx.stroke();
    ctx.strokeStyle = 'rgba(79,127,208,.45)'; ctx.lineWidth = 1.5; for (let i = -24; i < 30; i += 10) { ctx.beginPath(); ctx.moveTo(-62, i); ctx.lineTo(-6, i + 3); ctx.moveTo(6, i + 3); ctx.lineTo(62, i); ctx.stroke(); }
    ctx.fillStyle = '#d9553f'; ctx.font = '26px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PLAY', -32, -4); ctx.fillStyle = INK; ctx.font = '16px "Patrick Hand"'; ctx.fillText('press ↑', 34, -4); ctx.restore();
    for (let i = 0; i < 3; i++) { const t = (gt * .6 + i / 3) % 1; ctx.fillStyle = 'rgba(255,230,170,' + (1 - t) + ')'; ctx.fillRect(X + 20 + Math.sin(i * 3 + gt) * 40, Y - 90 - t * 60, 3, 3); } }
  else if (c === 'k') { const on = mode === 'peace' && park.cpKey === tx + ',' + ty; line(X + 10, Y + T, X + 10, Y - 42, id, 4, '#4a3a2c'); ctx.beginPath(); ctx.arc(X + 10, Y - 44, 3, 0, 7); ctx.fillStyle = '#e0c060'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); const fy = on ? Y - 40 : Y - 4, wave = Math.sin(gt * 5) * 3; const cg = ctx.createLinearGradient(X + 12, fy, X + 44, fy + 20); cg.addColorStop(0, on ? '#8fd08f' : '#f4eedb'); cg.addColorStop(1, on ? '#3f7a3f' : '#c9bfa0'); polyPath([[X + 12, fy], [X + 44 + wave, fy + 10], [X + 12, fy + 22]]); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); if (on) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(X + 26 + wave * .5, fy + 10, 2.5, 0, 7); ctx.fill(); } }
  else if (c === 'W') { glowAt(X + 20, Y - 30, 130 + Math.sin(gt * 3) * 8, '255,224,138', .5); line(X - 14, Y + T, X - 14, Y - 90, id, 5, '#6b4a2b'); line(X + 54, Y + T, X + 54, Y - 90, id + 1, 5, '#6b4a2b'); const sw = Math.sin(gt * 2) * 3; polyPath([[X - 14, Y - 86], [X + 54, Y - 86], [X + 54, Y - 50 + sw], [X - 14, Y - 50 - sw]]); ctx.fillStyle = '#fff8e6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? INK : '#fff8e6'; ctx.fillRect(X - 14 + i * 11.3, Y - 86, 11.3, 8); } ctx.fillStyle = '#d9553f'; ctx.font = '18px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FINISH', X + 20, Y - 64); }
  else if (c === 'E') { if (tile(tx, ty - 1) === 'E') return; // draw once, from the top tile
    const open = doorOpen(), cx = X + 20, cy = Y + 40;
    ctx.save(); const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70); g.addColorStop(0, open ? 'rgba(0,0,0,.95)' : 'rgba(10,10,20,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, 7); ctx.fill();
    polyPath([[X - 10, Y + 80], [X - 12, Y + 18], [X + 4, Y - 4], [X + 20, Y - 10], [X + 36, Y - 4], [X + 52, Y + 18], [X + 50, Y + 80]]); ctx.fillStyle = '#050508'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    if (open) { for (let i = 0; i < 2; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.6 + .4 * Math.sin(gt * 3 + i)) + ')'; ctx.beginPath(); ctx.arc(cx - 6 + i * 12, cy + 2, 2, 0, 7); ctx.fill(); } ctx.fillStyle = '#f6efdc'; ctx.font = '16px "Patrick Hand"'; ctx.textAlign = 'center'; ctx.fillText(cur.kind === 'tunnel' ? 'the arena' : cur.kind === 'prep' ? 'into the dark' : 'onward', cx, Y - 20); }
    else { ctx.strokeStyle = '#7a2230'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X - 8, Y + 10); ctx.lineTo(X + 48, Y + 70); ctx.moveTo(X + 48, Y + 10); ctx.lineTo(X - 8, Y + 70); ctx.stroke(); }
    ctx.restore(); }
}
function drawSigns() { ctx.font = '20px "Patrick Hand"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (prof.lost && mode === 'sp' && cur && curIdx === prof.lost.r) { const L = prof.lost, lx = L.x + 13, ly = L.y + 20 + Math.sin(gt * 3) * 3; ctx.save(); ctx.fillStyle = 'rgba(30,28,40,.85)'; ctx.beginPath(); ctx.arc(lx, ly, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#f6efdc'; ctx.font = '16px "Patrick Hand"'; ctx.fillText(String(L.n), lx, ly); ctx.restore(); ctx.font = '20px "Patrick Hand"'; }
  for (const s of cur.signs) { const tw = ctx.measureText(s.t).width + 26, x = s.x * T + tw / 2 - 6, y = s.y * T - 34 + Math.sin(gt * 1.5 + s.x) * 2; ctx.save(); ctx.translate(x, y); ctx.rotate((hash(s.x) - .5) * .06); sketchRect(-tw / 2, -17, tw, 34, s.x, '#fff8e6', 2.5); ctx.fillStyle = INK; ctx.fillText(s.t, 0, 1); ctx.fillStyle = '#d9553f'; ctx.beginPath(); ctx.arc(0, -17, 5, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); } }

/* ============ drawing: creatures ============ */
function eyes(x, y, r, lookX, lookY, angry, red) { for (const o of [-1, 1]) { blob(x + o * r * 1.3, y, r, o * 7 + 3, '#fffdf6', 2.5, 10); ctx.fillStyle = red ? '#d9553f' : INK; ctx.beginPath(); ctx.arc(x + o * r * 1.3 + lookX * r * .4, y + lookY * r * .4, r * .45, 0, 7); ctx.fill(); if (angry) line(x + o * r * 1.3 - r, y - r * 1.3 + (o > 0 ? -r * .5 : r * .5) * -1, x + o * r * 1.3 + r, y - r * 1.3 + (o > 0 ? r * .5 : -r * .5) * -1, o * 13, 3); } }
function hpBar(e) { if (e.hp < e.max && e.type !== 'rock') { ctx.fillStyle = INK; ctx.fillRect(e.x, e.y - 12, e.w, 5); ctx.fillStyle = '#d9553f'; ctx.fillRect(e.x, e.y - 12, e.w * Math.max(0, e.hp) / e.max, 5); } }
function drawEnemy(e) { const fl = e.flash > 0, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (e.type === 'statue') { const cracks = Math.round((16 - e.hp) / 3); ctx.save(); ctx.translate(cx, e.y + e.h); const sg = ctx.createLinearGradient(-14, 0, 14, 0); sg.addColorStop(0, fl ? '#fff' : '#b8bccb'); sg.addColorStop(.6, fl ? '#fff' : '#8e93a6'); sg.addColorStop(1, fl ? '#fff' : '#5e6378'); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.fillStyle = fl ? '#fff' : '#6f7488'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.lineTo(18, -8); ctx.lineTo(-18, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = fl ? '#fff' : '#7a7f94'; ctx.fillRect(-16, -14, 32, 6); ctx.strokeRect(-16, -14, 32, 6); ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-13, -14); ctx.quadraticCurveTo(-16, -34, -10, -44); ctx.lineTo(-14, -48); ctx.quadraticCurveTo(0, -52, 14, -48); ctx.lineTo(10, -44); ctx.quadraticCurveTo(16, -34, 13, -14); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14, -44); ctx.quadraticCurveTo(-24, -36, -20, -26); ctx.lineTo(-14, -28); ctx.quadraticCurveTo(-16, -36, -10, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, -44); ctx.quadraticCurveTo(24, -36, 20, -26); ctx.lineTo(14, -28); ctx.quadraticCurveTo(16, -36, 10, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -58, 10, 12, 0, 0, 7); ctx.fillStyle = sg; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -66, 11, Math.PI, 0); ctx.quadraticCurveTo(12, -58, 10, -52); ctx.lineTo(-10, -52); ctx.quadraticCurveTo(-12, -58, -11, -66); ctx.closePath(); ctx.fillStyle = fl ? '#fff' : '#4a4e60'; ctx.fill(); ctx.stroke(); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(30,28,40,.75)'; for (let i = 0; i < cracks; i++) { ctx.beginPath(); const ox = -8 + (i * 7) % 16, oy = -40 + (i * 9) % 30; ctx.moveTo(ox, oy); ctx.lineTo(ox + 3, oy + 4); ctx.lineTo(ox + 1, oy + 7); ctx.lineTo(ox + 5, oy + 11); ctx.stroke(); } ctx.restore(); return; }
  if (e.type === 'rock') { const s = 1 - (4 - e.hp) * .08; ctx.save(); ctx.translate(cx, e.y + e.h); ctx.scale(s, s); polyPath([[-20, 0], [-18, -24], [-6, -38], [10, -34], [20, -18], [19, 0]]); ctx.fillStyle = fl ? '#fff' : '#6b7184'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); for (const [a, b] of [[-8, -20], [6, -26], [8, -10]]) { ctx.save(); ctx.translate(a, b); ctx.rotate(.78); ctx.fillStyle = '#b9c0d4'; ctx.fillRect(-4, -4, 8, 8); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-4, -4, 8, 8); ctx.restore(); } ctx.restore(); return; }
  if (e.type === 'bug') { const st = Math.sin(gt * 14 + e.ph) * 4; for (let i = -1; i <= 1; i++) line(cx + i * 10, cy + 4, cx + i * 10 + (i % 2 ? st : -st), e.y + e.h + 2, i * 3 + e.ph, 2.5); ctx.save(); ctx.translate(cx, cy); ctx.scale(1.45, 1); blob(0, 0, 13, e.ph * 10, fl ? '#fff' : '#3a3550', 3); ctx.restore(); line(cx + e.dir * 12, e.y + 2, cx + e.dir * 20, e.y - 10, e.ph, 2); line(cx + e.dir * 4, e.y + 1, cx + e.dir * 8, e.y - 11, e.ph + 3, 2); eyes(cx + e.dir * 8, cy - 4, 4.5, e.dir, 0, true); }
  else if (e.type === 'bat') { const f2 = Math.sin(gt * 18 + e.ph) * 10; for (const o of [-1, 1]) { polyPath([[cx + o * 8, cy - 2], [cx + o * 30, cy - 10 + f2], [cx + o * 24, cy + 2 + f2 * .5], [cx + o * 14, cy + 6]]); ctx.fillStyle = fl ? '#fff' : '#2b2b33'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); } blob(cx, cy, 13, e.ph * 10, fl ? '#fff' : (e.summoned ? '#1f2440' : '#2b2b33'), 3); eyes(cx, cy - 2, 4, 0, .3, true, true); }
  else if (e.type === 'guard') { const d = e.dir || 1, tele = e.st === 'tele', lunge = e.st === 'lunge'; ctx.save(); ctx.translate(cx + (tele ? J(gt * 80) * 2 : 0), e.y + e.h); ctx.scale(d, 1); line(-6, -16, -8 + Math.sin(gt * 10) * 3, 0, e.ph, 4); line(6, -16, 8 - Math.sin(gt * 10) * 3, 0, e.ph + 1, 4);
    sketchRect(-15, -44, 30, 30, e.ph * 10, fl ? '#fff' : '#1d1d26', 3); blob(0, -48, 12, e.ph, fl ? '#fff' : '#fffdf6', 3); ctx.fillStyle = INK; ctx.fillRect(-10, -52, 20, 5); ctx.fillStyle = '#d9553f'; ctx.fillRect(2, -50, 5, 3);
    ctx.save(); ctx.translate(10, -32); ctx.rotate(lunge ? 0 : tele ? -.6 : -.25); line(0, 0, 46, 0, e.ph + 5, 4, '#6b4a2b'); ctx.fillStyle = '#c9ccd6'; ctx.beginPath(); ctx.moveTo(46, -6); ctx.lineTo(60, 0); ctx.lineTo(46, 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); sketchRect(-22, -40, 10, 22, e.ph + 9, '#8a6a48', 2.5); ctx.restore(); }
  else { sketchRect(e.x, e.y, e.w, e.h, e.ph * 10, fl ? '#fff' : '#5b8fd6', 3); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + (e.face || -1) * 12, cy + 2, 6, 0, 7); ctx.fill(); eyes(cx - (e.face || -1) * 4, e.y + 11, 4, e.face || -1, 0, true); }
  hpBar(e); }
function drawBoss(b) { const p2 = b.hp <= b.max / 2, fl = b.flash > 0;
  if (b.type === 'eraser') { const sx = b.st === 'tele' ? J(gt * 90) * 4 : 0; ctx.save(); ctx.translate(b.x + b.w / 2 + sx, b.y + b.h / 2); ctx.scale(b.dir || -1, 1); const w = b.w, h = b.h;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, h / 2 + 4, w * .5, 8, 0, 0, 7); ctx.fill(); sketchRect(-w / 2, -h / 2, w, h, 777, fl ? '#fff' : '#ef9aa8', 3.5); polyPath(rectPts(-w / 2, -h / 2, w * .42, h, 778)); ctx.fillStyle = fl ? '#fff' : '#5b8fd6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '18px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.save(); ctx.translate(-w / 2 + w * .21, 0); ctx.scale(b.dir || -1, 1); ctx.rotate(-Math.PI / 2 * (b.dir || -1)); ctx.fillText('ERASE', 0, 6); ctx.restore();
    eyes(w * .22, -h * .12, 10, 1, 0, true, p2); line(w * .08, h * .22, w * .4, h * .2, 779, 3); for (let i = 0; i < 4; i++) line(w * .1 + i * 8, h * .22, w * .1 + i * 8 + 4, h * .14, 780 + i, 2); ctx.restore(); }
  else if (b.type === 'stapler') { const sx = b.st === 'stele' ? J(gt * 90) * 3 : 0; ctx.save(); ctx.translate(b.x + b.w / 2 + sx, b.y + b.h); ctx.scale(b.dir || -1, 1); const w = b.w, h = b.h; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 4, w * .5, 8, 0, 0, 7); ctx.fill(); sketchRect(-w / 2, -22, w, 22, 880, fl ? '#fff' : '#3d3d46', 3);
    ctx.save(); ctx.translate(-w / 2 + 12, -22); ctx.rotate(-(b.jaw || 0) * .45); sketchRect(0, -h + 18, w - 8, h - 22, 881, fl ? '#fff' : '#c0392b', 3.5); sketchRect(w - 30, -h + 30, 22, h - 34, 882, fl ? '#fff' : '#a8a8b4', 2.5); eyes(w * .5, -h + 38, 9, 1, 0, true, p2); ctx.restore(); ctx.restore(); }
  else { const sw = b.st === 'vtele' || b.st === 'dtele' || b.st === 'ring' ? 1 + Math.sin(gt * 30) * .07 : 1, r = b.r * sw;
    for (let i = 0; i < 5; i++) { const dx = -r * .6 + i * r * .3, dl = 14 + Math.sin(gt * 3 + i * 2) * 8; ctx.fillStyle = fl ? '#fff' : '#1f2440'; ctx.beginPath(); ctx.ellipse(b.x + dx, b.y + r * .75 + dl / 2, 6, dl / 2 + 6, 0, 0, 7); ctx.fill(); }
    blob(b.x, b.y, r, 555, fl ? '#fff' : '#1f2440', 4, 18); const cy = b.y - r + 4; polyPath([[b.x - 34, cy + 6], [b.x - 38, cy - 26], [b.x - 18, cy - 10], [b.x, cy - 34], [b.x + 18, cy - 10], [b.x + 38, cy - 26], [b.x + 34, cy + 6]]); ctx.fillStyle = '#f2c230'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    eyes(b.x, b.y - 8, 11, clamp((pl.x - b.x) / 200, -1, 1), clamp((pl.y - b.y) / 200, -1, 1), true, p2); ctx.beginPath(); ctx.moveTo(b.x - 22, b.y + 20); for (let i = 1; i <= 6; i++) ctx.lineTo(b.x - 22 + i * 44 / 6, b.y + 20 + (i % 2 ? 8 : 0)); ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 3; ctx.stroke(); } }
function drawProj(p) {
  if (p.k === 'wave') { polyPath([[p.x - 16, p.y], [p.x - 8, p.y - 26 + J(p.x) * 3], [p.x, p.y - 14], [p.x + 8, p.y - 30 + J(p.x + 1) * 3], [p.x + 16, p.y]]); ctx.fillStyle = '#d8cfc0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); return; }
  if (p.delay > 0 && cur.kind === 'boss') { ctx.globalAlpha = .4 + .4 * Math.sin(gt * 30); ctx.fillStyle = '#d9553f'; ctx.beginPath(); ctx.ellipse(p.x, (cur.h - 1) * T - 3, 18, 5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  if (p.k === 'drop') { blob(p.x, p.y, p.r, p.x, '#1f2440', 2.5, 10); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, 2.5, 0, 7); ctx.fill(); return; }
  if (p.k === 'crumb') { blob(p.x, p.y, p.r, p.x, '#ef9aa8', 2.5, 8); return; }
  if (p.k === 'staple') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-12, -5); ctx.lineTo(12, -5); ctx.lineTo(12, 6); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#d9d9e0'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); return; }
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(gt * 12); ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 4.6); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#e0b47a'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
function drawArrow(a) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(a.vy, a.vx)); ctx.fillStyle = '#ecc94b'; ctx.fillRect(-18, -2.5, 24, 5); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(-18, -2.5, 24, 5); ctx.fillStyle = '#f6d9a8'; ctx.beginPath(); ctx.moveTo(6, -2.5); ctx.lineTo(13, 0); ctx.lineTo(6, 2.5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e79aa6'; ctx.fillRect(-22, -2.5, 4, 5); ctx.restore(); }
function drawSword(c) { c.fillStyle = '#ecc94b'; c.fillRect(0, -3, 22, 6); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(0, -3, 22, 6); c.fillStyle = '#f6d9a8'; c.beginPath(); c.moveTo(22, -3); c.lineTo(30, 0); c.lineTo(22, 3); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.moveTo(27, -1.2); c.lineTo(30, 0); c.lineTo(27, 1.2); c.fill(); c.fillStyle = '#e79aa6'; c.fillRect(-5, -3, 5, 6); c.strokeRect(-5, -3, 5, 6); }
function drawBow(c) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(-4, 0, 18, -1.2, 1.2); c.stroke(); c.strokeStyle = '#c48d24'; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = '#444'; c.lineWidth = 1; c.beginPath(); c.moveTo(-4 + 18 * Math.cos(-1.2), 18 * Math.sin(-1.2)); c.lineTo(-4, 0); c.lineTo(-4 + 18 * Math.cos(1.2), 18 * Math.sin(1.2)); c.stroke(); }
// one doodle (local player or another player)
function drawDoodle(d) {
  const cx = d.x + 13, by = d.y + 40; ctx.save(); if (d.alpha != null) ctx.globalAlpha = d.alpha;
  if (d.focus) glowAt(cx, by - 20, 60, '159,182,224', .5);
  const nx = cx - d.face * 2, ny = by - 26; if (!d.scarf.length) for (let i = 0; i < 6; i++) d.scarf.push([nx, ny]);
  d.scarf[0] = [nx, ny]; for (let i = 1; i < 6; i++) { const p = d.scarf[i], q = d.scarf[i - 1]; p[1] += 1.2 + Math.sin(gt * 8 + i) * .6; p[0] -= d.face * .4; const dx = p[0] - q[0], dy = p[1] - q[1], dd = Math.hypot(dx, dy) || 1; p[0] = q[0] + dx / dd * 6; p[1] = q[1] + dy / dd * 6; }
  ctx.beginPath(); d.scarf.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = d.color; ctx.lineWidth = 4.5; ctx.stroke();
  if (d.glide) { ctx.save(); ctx.translate(cx, by - 58); ctx.rotate(clamp(d.vx / 1400, -.35, .35)); polyPath([[-46, 8], [0, -12], [46, 8], [0, 2]]); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(79,127,208,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(30, 4); ctx.moveTo(0, -12); ctx.lineTo(0, 2); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-20, 5); ctx.lineTo(-4, 30); ctx.moveTo(20, 5); ctx.lineTo(4, 30); ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.translate(cx, by); ctx.scale((d.sx || 1) * d.face, d.sy || 1);
  const moving = d.anim === 1, ph = d.run * Math.PI * 2, lg = moving ? Math.sin(ph) * 9 : 0, air = d.anim === 2;
  line(-4, -14, -4 - lg + (air ? -4 : 0), air ? -4 : 0, 7, 3.5); line(4, -14, 4 + lg + (air ? 5 : 0), air ? -6 : 0, 8, 3.5);
  ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(7, -26); ctx.lineTo(-7, -26); ctx.closePath(); ctx.fillStyle = '#4f7fd0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  { const sw = d.atk ? Math.atan2(Math.sin(d.ang), Math.abs(Math.cos(d.ang))) : .9; ctx.save(); ctx.translate(6, -20); ctx.rotate(sw); if (d.weapon === 2) drawBow(ctx); else drawSword(ctx); ctx.restore(); }
  const bob = moving ? Math.abs(Math.sin(ph)) * -2 : 0;
  ctx.save(); ctx.translate(2, -38 + bob); ctx.rotate(-.35); ctx.fillStyle = '#ecc94b'; ctx.fillRect(-3, -26, 6, 16); ctx.fillStyle = '#e79aa6'; ctx.fillRect(-3, -30, 6, 5); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-3, -30, 6, 20); ctx.restore();
  blob(0, -39 + bob, 15, 99, '#fffdf6', 3);
  ctx.fillStyle = INK; if (d.blinking) { ctx.fillRect(3, -41 + bob, 4, 2); ctx.fillRect(-4, -41 + bob, 4, 2); } else { ctx.beginPath(); ctx.ellipse(6, -40 + bob, 2.6, 4, 0, 0, 7); ctx.ellipse(-2, -40 + bob, 2.6, 4, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(217,85,63,.35)'; ctx.beginPath(); ctx.arc(9, -33 + bob, 3, 0, 7); ctx.fill(); ctx.restore();
  if (d.slash) { const a = d.ang, k = d.slash; ctx.save(); ctx.translate(cx, by - 20); ctx.rotate(a); ctx.scale(1.1, 1.1); ctx.globalAlpha = Math.min(1, k * 1.6) * (d.alpha != null ? d.alpha : 1); ctx.beginPath(); ctx.arc(8, 0, 56, -1.1, 1.1); ctx.arc(-6, 0, 44, 1.0, -1.0, true); ctx.closePath(); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  if (d.name) { ctx.font = '17px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tw = ctx.measureText(d.name).width + 14; ctx.fillStyle = 'rgba(243,236,216,.92)'; ctx.fillRect(cx - tw / 2, by - 92, tw, 22); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(cx - tw / 2, by - 92, tw, 22); ctx.fillStyle = INK; ctx.fillText(d.name, cx, by - 80);
    if (d.hp != null) { for (let i = 0; i < d.mh; i++) { ctx.fillStyle = i < d.hp ? '#d9553f' : 'rgba(0,0,0,.3)'; ctx.fillRect(cx - d.mh * 4 + i * 8, by - 66, 6, 5); } } }
  ctx.restore();
}
function drawMiniHead(c, x, y, r, col) { c.save(); c.translate(x, y); c.lineJoin = 'round'; c.save(); c.translate(r * .2, -r * .78); c.rotate(-.38); c.fillStyle = '#ecc94b'; c.fillRect(-r * .17, -r, r * .34, r); c.strokeStyle = INK; c.lineWidth = r * .08; c.strokeRect(-r * .17, -r, r * .34, r); c.restore();
  c.beginPath(); c.moveTo(-r * .7, r * .72); c.quadraticCurveTo(0, r * 1.02, r * .7, r * .72); c.strokeStyle = INK; c.lineWidth = r * .36; c.stroke(); c.strokeStyle = col; c.lineWidth = r * .24; c.stroke();
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#fffdf6'; c.fill(); c.strokeStyle = INK; c.lineWidth = r * .1; c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(r * .36, -r * .05, r * .16, r * .26, 0, 0, 7); c.ellipse(-r * .2, -r * .05, r * .16, r * .26, 0, 0, 7); c.fill(); c.restore(); }
const remote = new Map(); // peer -> smoothed render state
function remoteDoodles(list, inGame) {
  const out = []; for (const p of list) { const q = p.presence; if (!q || q.x == null) continue; if (inGame ? q.room !== curIdx : q.s === 'game') continue;
    let r = remote.get(p.peer); if (!r) { r = { x: q.x, y: q.y, scarf: [], run: 0 }; remote.set(p.peer, r); }
    const dt = 1 / 60; r.x += (q.x - r.x) * .25; r.y += (q.y - r.y) * .25; r.run += Math.abs(q.vx || (q.a === 1 ? 300 : 0)) * dt * .05;
    if (q.ak != null) { if (r.lastAk !== q.ak) { r.lastAk = q.ak; r.slashT = q.w === 2 ? 0 : .16; r.atkT = .2; } }
    r.slashT = Math.max(0, (r.slashT || 0) - dt); r.atkT = Math.max(0, (r.atkT || 0) - dt);
    out.push({ x: r.x, y: r.y, face: q.f || 1, anim: q.a, run: r.run, scarf: r.scarf, color: q.c || '#d9553f', name: q.n, glide: !!q.gl, vx: q.vx || 0, weapon: q.w || 1, atk: r.atkT > 0, ang: (q.ak || 0) / 100, slash: r.slashT > 0 ? r.slashT / .16 : 0, alpha: q.dead ? .25 : 1, hp: inGame ? q.hp : null, mh: q.mh }); }
  return out;
}

/* ============ cutscene & overlays drawing ============ */
function drawCut() { if (!cut) return; const k = clamp(cut.t / .5, 0, 1) * clamp((cut.dur - cut.t) / .5, 0, 1), bh = H * .12 * k, B = BOSS[cut.b];
  ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const outline = (txt, x, y, size, col = '#f6efdc') => { ctx.font = size + 'px "Permanent Marker"'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = size * .16; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); };
  if (cut.k === 'intro') {
    if (cut.mp && cut.t < 1.6) { const a = clamp(cut.t / .4, 0, 1) * clamp((1.6 - cut.t) / .3, 0, 1); ctx.globalAlpha = a; outline('THE PARTY STEPS INTO THE ARENA', W / 2, H * .22, Math.min(46, W * .045)); ctx.font = '22px "Patrick Hand"'; ctx.fillStyle = '#f6efdc'; ctx.fillText(cut.names.join('  ·  '), W / 2, H * .22 + 44); ctx.globalAlpha = 1; }
    const t1 = cut.mp ? 1.8 : 1.3; if (cut.t > t1) { const a = clamp((cut.t - t1) / .35, 0, 1), sl = (1 - a) * 80; ctx.globalAlpha = a; ctx.save(); ctx.translate(W / 2 + sl, H * .72); ctx.rotate(-.03); outline(B.name, 0, 0, Math.min(84, W * .08)); ctx.font = '26px "Patrick Hand"'; ctx.fillStyle = '#f6efdc'; ctx.fillText(B.sub, 0, 54); ctx.restore(); ctx.globalAlpha = 1; }
    const t2 = t1 + .6; if (cut.t > t2 && boss) { const a = clamp((cut.t - t2) / .3, 0, 1); const txt = cut.mp ? B.mpline : B.line; const shown = txt.slice(0, Math.floor((cut.t - t2) * 40));
      const sx = (boss.type === 'king' ? boss.x : boss.x + boss.w / 2), sy = (boss.type === 'king' ? boss.y - 90 : boss.y - 40); const scrX = W / 2 + (sx - cam.x) * S * cam.z, scrY = H / 2 + (sy - cam.y) * S * cam.z;
      ctx.globalAlpha = a; ctx.font = '22px "Patrick Hand"'; const tw = Math.min(W * .8, ctx.measureText(txt).width + 30); const bx = clamp(scrX, tw / 2 + 10, W - tw / 2 - 10), by2 = clamp(scrY - 40, Math.max(bh + 40, 170), H * .55);
      ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - tw / 2, by2 - 22, tw, 44, 12) : ctx.rect(bx - tw / 2, by2 - 22, tw, 44); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx - 10, by2 + 22); ctx.lineTo(clamp(scrX, bx - tw / 2 + 20, bx + tw / 2 - 20), by2 + 40); ctx.lineTo(bx + 10, by2 + 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillText(shown, bx, by2 + 1); ctx.globalAlpha = 1; }
  } else {
    const a = clamp((cut.t - .5) / .4, 0, 1); ctx.globalAlpha = a; ctx.save(); ctx.translate(W / 2, H * .26); ctx.rotate(-.03);
    outline(cut.mp ? 'PARTY VICTORY!' : B.name.replace('THE ', '') + ' DEFEATED', 0, 0, Math.min(80, W * .075), cut.mp ? '#ffe08a' : '#f6efdc');
    ctx.font = '26px "Patrick Hand"'; ctx.fillStyle = '#f6efdc'; ctx.fillText(cut.mp ? cut.names.join('  ·  ') : B.reward + ' · ' + B.rsub, 0, 56);
    if (cut.mp) { ctx.fillText(B.reward + ' · +' + B.cr + ' shards each', 0, 90); } else ctx.fillText('+' + B.cr + ' shards', 0, 90);
    ctx.restore(); ctx.globalAlpha = 1; }
  if (cut.t > .8) { ctx.font = '16px "Patrick Hand"'; ctx.fillStyle = 'rgba(246,239,220,.6)'; ctx.textAlign = 'right'; ctx.fillText('click or Space to skip', W - 16, H - bh / 2); }
}
let darkC = null; function drawDarkness() { if (cur.kind !== 'tunnel') return; if (!darkC) darkC = document.createElement('canvas'); if (darkC.width !== cv.width || darkC.height !== cv.height) { darkC.width = cv.width; darkC.height = cv.height; }
  const c = darkC.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, darkC.width, darkC.height); c.fillStyle = 'rgba(2,2,6,.94)'; c.fillRect(0, 0, darkC.width, darkC.height); c.globalCompositeOperation = 'destination-out';
  const light = (wx, wy, r) => { const sx = (W / 2 + (wx - cam.x) * S * cam.z) * DPR, sy = (H / 2 + (wy - cam.y) * S * cam.z) * DPR, R = r * S * DPR; const g = c.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, R, 0, 7); c.fill(); };
  light(pl.x + 13, pl.y + 10, 230 + Math.sin(gt * 3) * 6); for (const d of remoteDoodles(gamePeers, true)) light(d.x + 13, d.y + 10, 200);
  for (let ty = 0; ty < cur.h; ty++) for (let tx = 0; tx < cur.w; tx++) { const ch = cur.g[ty][tx]; if (ch === 'M') light(tx * T + 20, ty * T + 28, 110 + Math.sin(gt * 2 + tx) * 10); if (ch === 'E') light(tx * T + 20, ty * T, 140); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(darkC, 0, 0); }

/* ============ render ============ */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); drawBG();
  const sk = shake > 0 ? shake * 14 : 0, z = S * cam.z;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 + J(gt * 60) * sk * S), DPR * (H / 2 + J(gt * 60 + 5) * sk * S)); ctx.translate(-cam.x, -cam.y);
  const vw = W / z / 2 + T, vh = H / z / 2 + T, x0 = Math.floor((cam.x - vw) / T), x1 = Math.floor((cam.x + vw) / T), y0 = Math.floor((cam.y - vh) / T), y1 = Math.floor((cam.y + vh) / T);
  drawSigns(); drawTerrain(x0, x1, y0, y1);
  for (const m of cur.movers) { if (m.pillar) { const pg = ctx.createLinearGradient(m.x, 0, m.x + m.w, 0); pg.addColorStop(0, '#3c3466'); pg.addColorStop(.5, '#5a4f8f'); pg.addColorStop(1, '#2a2448'); ctx.fillStyle = pg; ctx.fillRect(m.x, m.y, m.w, 320); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(m.x, m.y, m.w, 320); ctx.strokeStyle = 'rgba(20,16,40,.6)'; ctx.lineWidth = 2; for (let yy = 40; yy < 320; yy += 40) { ctx.beginPath(); ctx.moveTo(m.x, m.y + yy); ctx.lineTo(m.x + m.w, m.y + yy); ctx.stroke(); } glowAt(m.x + m.w / 2, m.y + 2, 60, '160,140,255', .5); ctx.fillStyle = '#b9aef5'; ctx.fillRect(m.x, m.y, m.w, 4); continue; } sketchRect(m.x, m.y, m.w, m.h, m.id * 7 + 3, '#ffe36e', 2.5); line(m.x + m.w - 14, m.y + m.h, m.x + m.w, m.y + m.h - 10, m.id, 2); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(m.x + 4, m.y + m.h + 2, m.w - 8, 4); }
  for (const r of cur.spinners) { const a = gt * r.spd; ctx.save(); ctx.translate(r.cx, r.cy); ctx.rotate(a); sketchRect(-r.len, -11, r.len * 2, 22, r.cx, '#ef9aa8', 3); ctx.fillStyle = '#5b8fd6'; ctx.fillRect(-r.len * .15, -11, r.len * .3, 22); ctx.restore(); blob(r.cx, r.cy, 7, r.cx, '#ecc94b', 2.5); }
  for (const e of ens) drawEnemy(e);
  if (boss && boss.st !== 'dead') drawBoss(boss);
  for (const g of ghosts) { ctx.globalAlpha = g.life * 1.6; ctx.fillStyle = 'rgba(79,127,208,.5)'; ctx.beginPath(); ctx.ellipse(g.x + 13, g.y + 18, 14, 20, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  const others = state === 'lobby' || state === 'menuO' || (state.endsWith('O') && ovReturn === 'lobby') ? remoteDoodles(lobbyPeers, false) : mode === 'mp' ? remoteDoodles(gamePeers, true) : [];
  for (const d of others) drawDoodle(d);
  if (!pl.dead) { pl.sx += (1 - pl.sx) * .18; pl.sy += (1 - pl.sy) * .18; pl.blink -= 1 / 60; if (pl.blink < 0) pl.blink = 2 + Math.random() * 3;
    drawDoodle({ x: pl.x, y: pl.y, face: pl.face, anim: pl.ground ? (Math.abs(pl.vx) > 20 ? 1 : 0) : 2, run: pl.run, scarf: pl.scarf, color: prof.color, glide: pl.glide, vx: pl.vx, weapon, atk: pl.atk > 0 || pl.shoot > 0, ang: pl.atkAng, slash: pl.atk > 0 ? pl.atk / .16 : 0, alpha: pl.inv > 0 && Math.floor(gt * 20) % 2 ? .4 : 1, sx: pl.sx, sy: pl.sy, blinking: pl.blink < .12, focus: pl.focus > 0, name: mode === 'mp' || curIdx < 0 ? prof.name : null }); }
  for (const a of arrows) drawArrow(a);
  for (const p of proj) drawProj(p);
  for (const p of parts) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 9); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } } ctx.globalAlpha = 1;
  ctx.font = '20px "Permanent Marker"'; ctx.textAlign = 'center'; for (const f of floats) { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = '#d7deef'; ctx.fillText(f.s, f.x, f.y); } ctx.globalAlpha = 1;
  drawDarkness();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, lock ? 'rgba(25,5,10,.65)' : 'rgba(5,5,12,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (mode === 'mp' && advT > Date.now()) { const s = Math.ceil((advT - Date.now()) / 1000); ctx.font = '34px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText('Party moving on in ' + s + '…', W / 2, H * .2); ctx.fillStyle = '#f6efdc'; ctx.fillText('Party moving on in ' + s + '…', W / 2, H * .2); }
  if (mode === 'mp' && pl.dead > 0) { ctx.font = '30px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = INK; const t = 'Back in ' + Math.ceil(pl.dead) + '…'; ctx.strokeText(t, W / 2, H * .45); ctx.fillStyle = '#f6efdc'; ctx.fillText(t, W / 2, H * .45); }
  drawCut();
  if (fade > 0) { ctx.fillStyle = 'rgba(8,8,12,' + Math.min(1, fade * 2.6) + ')'; ctx.fillRect(0, 0, W, H); }
  if (state === 'play' && mouse.on && !touchMode && !cut) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 9, 0, 7); ctx.stroke(); ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#d9553f'; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 2.5, 0, 7); ctx.fill(); }
}
function partyHudRender() { if (mode !== 'mp') return; const box = $('partyHud'); box.innerHTML = ''; for (const p of gamePeers) { const q = p.presence; if (!q || !q.n) continue; const d = document.createElement('div'); const i = document.createElement('i'); i.style.background = q.c || '#d9553f'; d.appendChild(i); const s = document.createElement('span'); s.textContent = q.n + '  ' + (q.dead ? 'splatted' : '♥'.repeat(Math.max(0, q.hp || 0))); d.appendChild(s); box.appendChild(d); } }

/* ============ main loop ============ */
let last = performance.now(), acc = 0, boilT = 0, slowT = 0;
function frame(now) {
  const rdt = Math.min(.05, (now - last) / 1000); last = now; const dt = rdt * slow;
  boilT += rdt; if (boilT > .12) { boilT = 0; boil = (boil + 1) % 3; }
  const live = state === 'play' || state === 'lobby' || (mode === 'mp' && state.endsWith('O'));
  if (live) {
    if (hs > 0) hs -= rdt; else { acc += dt; while (acc >= 1 / 120) { tick(1 / 120); acc -= 1 / 120; } }
    if (mode === 'mp' && gameRoom) { gameSend(); if (Math.floor(now / 500) !== Math.floor((now - rdt * 1000) / 500)) partyHudRender(); }
    if (state === 'lobby' && net.room && Math.floor(now / 160) !== Math.floor((now - rdt * 1000) / 160)) lobbyPresence();
  } else acc = 0;
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; } parts = parts.filter(p => p.life > 0);
  for (const g of ghosts) g.life -= rdt; ghosts = ghosts.filter(g => g.life > 0); for (const f of floats) { f.t -= rdt; f.y -= 40 * rdt; } floats = floats.filter(f => f.t > 0);
  shake = Math.max(0, shake - rdt); fade = Math.max(0, fade - rdt); if (toastT > 0) { toastT -= rdt; if (toastT <= 0) $('toast').classList.remove('on'); } if (titleT > 0) { titleT -= rdt; if (titleT <= 0) $('bigTitle').classList.remove('on'); }
  if (state !== 'loading' && state !== 'title' && state !== 'account') { const b = camBounds(); cam.x += (b.tx - cam.x) * Math.min(1, rdt * 6); cam.y += (b.ty - cam.y) * Math.min(1, rdt * 5); render(); }
  if (state === 'play' && Math.floor(now / 250) !== Math.floor((now - rdt * 1000) / 250)) { hud(); }
  requestAnimationFrame(frame);
}
function tick(dt) {
  gt += dt; if (state === 'play') prof.time += dt;
  for (const k in crumb) { const c = crumb[k]; if (c.t > 0) { c.t -= dt; if (c.t <= 0) { c.gone = 3; const [tx, ty] = k.split(',').map(Number); puff(tx * T + 20, ty * T + 20, 10, '#9fb6e0', 90); sfx(300, .12, 'triangle', .05, -150); } } else if (c.gone > 0) { c.gone -= dt; if (c.gone <= 0) delete crumb[k]; } }
  for (const m of cur.movers) { const k = .5 - .5 * Math.cos(gt * Math.PI * 2 / m.per), nx = m.ox + m.dx * k, ny = m.oy + m.dy * k; m.vx = nx - m.x; m.vy = ny - m.y; m.py = m.y; m.x = nx; m.y = ny; }
  if (mode === 'peace' && !park.done && state === 'play') park.t += dt;
  if (prof.lost && mode === 'sp' && curIdx === prof.lost.r && !pl.dead && Math.hypot(pl.x - prof.lost.x, pl.y - prof.lost.y) < 44) { const n = prof.lost.n; prof.lost = null; award(n, pl.x + 13, pl.y - 10); persist(); toast('Shards recovered!'); }
  if (pl.dead > 0) { pl.dead -= dt; if (pl.dead <= 0) { if (mode === 'mp') respawnMP(); else respawnSP(); } }
  else playerStep(dt);
  arrowsStep(dt);
  if (mode === 'mp' && !amHost() && run) clientApplySnapshot(dt);
  if (curIdx >= 0) {
    if (mode === 'mp' && !amHost()) { }
    else { if (mode === 'mp') hostReadClients(); if (!cut) { enemiesStep(dt); bossStep(dt); } else { if (boss) bossStep(dt); for (const e of ens) e.flash = Math.max(0, e.flash - dt); } hostRoomLogic(dt); }
    cutStep(dt);
    if (!cut) selfDamage();
  }
}

/* ============ startup ============ */
const tips = ['Spilling the ink…', 'Sharpening pencils…', 'Waking up the Big Eraser…', 'Folding paper gliders…', 'Lighting the plaza lanterns…', 'Drawing the moon…'];
async function boot() {
  let p = 0; const bar = $('loadBar'), tip = $('loadTip'); const tick = setInterval(() => { p = Math.min(90, p + 4 + Math.random() * 6); bar.style.width = p + '%'; tip.textContent = tips[Math.floor(p / 16) % tips.length]; }, 160);
  const fonts = (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('22px "Patrick Hand"'), document.fonts.load('22px "Permanent Marker"')]) : Promise.resolve()).catch(() => {});
  const connect = (window.InkNet ? InkNet.connect() : Promise.resolve({})).catch(() => ({}));
  const [, n] = await Promise.all([fonts, Promise.race([connect, new Promise(r => setTimeout(() => r({}), 7000))]), new Promise(r => setTimeout(r, 1600))]);
  net = Object.assign({ room: null, user: null, db: null }, n || {});
  prof = loadLocal() || NEWPROF();
  try { if (net.user && net.user.id) uid = await net.user.id(); } catch (e) {}
  if (net.db && uid) { try { profDoc = net.db.collection('data/users/' + uid).doc('inkbound'); const snap = await Promise.race([profDoc.get(), new Promise(r => setTimeout(() => r(null), 6000))]); const d = snap && (snap.data ? snap.data() : snap); if (d && d.v) prof = Object.assign(NEWPROF(), d); } catch (e) { profDoc = null; } }
  if (net.room) { net.room.onPeers(onLobbyPeers); }
  clearInterval(tick); bar.style.width = '100%'; tip.textContent = 'Ready.';
  setTimeout(() => { $('loading').style.opacity = 0; $('loading').style.pointerEvents = 'none'; setTimeout(() => $('loading').remove(), 600); state = 'title'; setScreen('title'); try { InkTitle.start($('tcv')); } catch (e) {} }, 300);
}
// Claude desktop app: give the installed app its own icon
(async () => { for (let i = 0; i < 20 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 250)); if (!(window.claude && window.claude.use)) return; let d = null; try { d = await window.claude.use('desktop'); } catch (e) {} if (!d || !d.app || !d.app.dock) return;
  try { const b = await (await fetch('icons/icon-256.png')).blob(); const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); await d.app.dock.setIcon(url); } catch (e) {} })();
// the Inkbound desktop app tells us when an update has been downloaded
if (window.inkApp && window.inkApp.onUpdate) window.inkApp.onUpdate(v => { const box = document.createElement('div'); box.className = 'paper'; box.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:60;padding:10px 14px;font-size:18px;display:flex;gap:10px;align-items:center'; const t = document.createElement('span'); t.textContent = 'Inkbound update ' + v + ' is ready.'; box.appendChild(t); const b = document.createElement('button'); b.className = 'pbtn'; b.textContent = 'Restart now'; b.onclick = () => window.inkApp.restart(); box.appendChild(b); const l = document.createElement('button'); l.className = 'pbtn'; l.textContent = 'Later'; l.onclick = () => box.remove(); box.appendChild(l); document.body.appendChild(box); });
$('titleScr').addEventListener('click', () => { if (state !== 'title') return; audioOn(); sfx(523, .12, 'triangle', .05); try { InkTitle.stop(); } catch (e) {} setScreen('none'); if (prof.name) enterLobby(); else openAccount(); });
if (touchMode) $('touch').classList.remove('hidden');
enterRoom(-1, 'quiet');
requestAnimationFrame(frame); boot();
window.InkDebug = { get pl() { return pl; }, get prof() { return prof; }, get state() { return state; }, get cur() { return cur; }, get curIdx() { return curIdx; }, get boss() { return boss; }, get ens() { return ens; }, get cut() { return cut; }, get mode() { return mode; }, get lobbyPeers() { return lobbyPeers; }, get gamePeers() { return gamePeers; }, get myParty() { return myParty; }, get myPeer() { return myPeer; }, ROOMS, tp(x, y) { pl.x = x * T + 7; pl.y = y * T - 40; pl.vx = pl.vy = 0; pl.safe = { x: pl.x, y: pl.y }; }, go(i) { enterRoom(i); }, course(i) { startCourse(i); }, invite(p) { invite(p); }, partySize() { return partyMembers().length; }, hit(id, d) { dealHit(id, d, 1, 0); }, COURSES, get park() { return park; }, setCredits(n) { prof.credits = n; } };
})();
