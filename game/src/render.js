// Bannerfall renderer: procedural terrain, unit tokens, panels, banners.
// Layout is fixed at 1280x720 so screenshots read the same everywhere.
import { CLASSES, COLS, ROWS } from './data.js';
import { cls, terrainAt, alive } from './engine.js';

export const W = 1280, H = 720;
export const MAP_X = 18, MAP_Y = 86, TILE = 67;
export const tilePx = (x, y) => ({ px: MAP_X + x * TILE, py: MAP_Y + y * TILE });
export const pxToTile = (px, py) => {
  const x = Math.floor((px - MAP_X) / TILE), y = Math.floor((py - MAP_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
};
const INK = '#1c1710', PAPER = '#e8dcc0', GOLD = '#d9a441', TEAL = '#2e7f86', CRIMSON = '#b03a2e';
// Deterministic per-tile speckle so terrain never shimmers between frames.
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size, color, align = 'left', weight = '700', font = 'Georgia, serif') {
  c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}

function drawTerrain(c, b, t) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const { px, py } = tilePx(x, y), ch = b.map.grid[y][x];
    const base = { '.': (x + y) % 2 ? '#7d9b52' : '#86a558', R: '#c2a878', F: '#5d7f42', H: '#93a05c', '~': '#3d6e8f', '=': '#8a6a44', T: '#9a8f7a', V: '#a8a06a', M: '#6e6a63' }[ch];
    c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
    c.strokeStyle = 'rgba(28,23,16,0.18)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    // grass / ground speckle
    c.fillStyle = 'rgba(0,0,0,0.10)';
    for (let i = 0; i < 4; i++) c.fillRect(px + 6 + hash(x, y, i) * 54, py + 6 + hash(x, y, i + 9) * 54, 3, 2);
    const cx = px + TILE / 2, cy = py + TILE / 2;
    if (ch === 'F') for (const [ox, oy, s] of [[-16, 8, 1], [14, 4, 0.85], [0, -10, 1.1]]) {
      c.fillStyle = '#4a3620'; c.fillRect(cx + ox - 2, cy + oy + 8 * s, 4, 8);
      c.fillStyle = '#2f5d33';
      for (let i = 0; i < 3; i++) { const w = (22 - i * 5) * s, top = cy + oy - 20 * s + i * 9 * s;
        c.beginPath(); c.moveTo(cx + ox - w / 2, top + 14 * s); c.lineTo(cx + ox, top); c.lineTo(cx + ox + w / 2, top + 14 * s); c.closePath(); c.fill(); }
    }
    if (ch === 'H') { c.strokeStyle = 'rgba(90,80,40,0.8)'; c.lineWidth = 3;
      for (const [ox, oy, r] of [[-12, 8, 17], [13, 2, 13]]) { c.beginPath(); c.arc(cx + ox, cy + oy, r, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
      c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(cx - 17, cy - 12); c.lineTo(cx - 12, cy - 4); c.lineTo(cx - 7, cy - 12); c.closePath(); c.fill(); }
    if (ch === '~') { c.strokeStyle = 'rgba(220,240,255,0.55)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const wy = py + 14 + i * 20, off = Math.sin(t / 700 + x + i) * 3;
        c.beginPath(); c.moveTo(px + 8 + off, wy); c.quadraticCurveTo(px + 24 + off, wy - 5, px + 40 + off, wy); c.quadraticCurveTo(px + 52 + off, wy + 4, px + 60 + off, wy); c.stroke(); } }
    if (ch === '=') { c.fillStyle = '#3d6e8f'; c.fillRect(px, py, 8, TILE); c.fillRect(px + TILE - 8, py, 8, TILE);
      c.fillStyle = '#a07a4e'; for (let i = 0; i < 5; i++) c.fillRect(px + 4, py + 4 + i * 13, TILE - 8, 9);
      c.fillStyle = '#6e4f2c'; c.fillRect(px + 6, py, 5, TILE); c.fillRect(px + TILE - 11, py, 5, TILE); }
    if (ch === 'T') { c.fillStyle = '#b8ab90'; c.fillRect(px + 9, py + 16, TILE - 18, TILE - 24);
      c.fillStyle = '#8d7f66'; for (let i = 0; i < 4; i++) c.fillRect(px + 9 + i * 13, py + 8, 8, 10);
      c.fillStyle = '#4a3b28'; c.fillRect(cx - 6, py + TILE - 26, 12, 18);
      c.strokeStyle = '#4a3b28'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, py + 8); c.lineTo(cx, py - 2); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.moveTo(cx, py - 2); c.lineTo(cx + 14, py + 3); c.lineTo(cx, py + 8); c.closePath(); c.fill(); }
    if (ch === 'V') for (const [ox, oy] of [[-14, 6], [13, -2]]) {
      c.fillStyle = '#e3d3ac'; c.fillRect(cx + ox - 12, cy + oy - 2, 24, 18);
      c.fillStyle = '#9c4a32'; c.beginPath(); c.moveTo(cx + ox - 15, cy + oy - 2); c.lineTo(cx + ox, cy + oy - 16); c.lineTo(cx + ox + 15, cy + oy - 2); c.closePath(); c.fill();
      c.fillStyle = '#4a3b28'; c.fillRect(cx + ox - 3, cy + oy + 6, 6, 10); }
    if (ch === 'M') { c.fillStyle = '#57534d';
      c.beginPath(); c.moveTo(px + 4, py + TILE - 6); c.lineTo(cx - 6, py + 8); c.lineTo(cx + 10, py + TILE - 6); c.closePath(); c.fill();
      c.fillStyle = '#6e6a63'; c.beginPath(); c.moveTo(cx - 2, py + TILE - 6); c.lineTo(cx + 16, py + 18); c.lineTo(px + TILE - 3, py + TILE - 6); c.closePath(); c.fill();
      c.fillStyle = '#f2ead8'; c.beginPath(); c.moveTo(cx - 11, py + 20); c.lineTo(cx - 6, py + 8); c.lineTo(cx - 1, py + 20); c.lineTo(cx - 6, py + 16); c.closePath(); c.fill(); }
    if (ch === 'R') { c.fillStyle = 'rgba(120,95,55,0.35)';
      for (let i = 0; i < 5; i++) c.fillRect(px + 8 + hash(x, y, i + 20) * 48, py + 8 + hash(x, y, i + 30) * 48, 5, 3); }
  }
}

const CLASS_COLOR = { captain: '#d9a441', knight: '#7f8c9b', spear: '#5b8c5a', archer: '#3f7d4e', mage: '#c95d2c', cleric: '#e8e3d5', rider: '#4a6fa5',
  brigand: '#8a5a3b', wolf: '#5a5a5a', darkbow: '#6b4a5e', hexer: '#7d3c98', reaver: '#94402e', warlord: '#5e1f1f' };

function drawUnit(c, b, u, ui, t) {
  const anim = ui.anim.get(u.id);
  const { px, py } = tilePx(u.x, u.y);
  let cx = px + TILE / 2, cy = py + TILE / 2 - 2;
  if (anim) { cx = anim.x; cy = anim.y; }
  const bob = u.alive && !u.done ? Math.sin(t / 420 + u.id * 1.7) * 1.6 : 0;
  cy += bob;
  const side = u.side === 'player' ? TEAL : CRIMSON;
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx, cy + 24, 19, 6, 0, 0, 7); c.fill();
  // banner pennant
  c.strokeStyle = '#3a2c1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 20, cy + 16); c.lineTo(cx - 20, cy - 26); c.stroke();
  c.fillStyle = side; c.beginPath(); c.moveTo(cx - 20, cy - 26); c.lineTo(cx - 4, cy - 21); c.lineTo(cx - 20, cy - 15); c.closePath(); c.fill();
  // cloak body
  const col = CLASS_COLOR[u.cls];
  c.fillStyle = u.done && u.side === 'player' ? '#6b6b60' : col;
  c.beginPath(); c.moveTo(cx - 15, cy + 22); c.quadraticCurveTo(cx - 16, cy - 6, cx - 7, cy - 12);
  c.lineTo(cx + 7, cy - 12); c.quadraticCurveTo(cx + 16, cy - 6, cx + 15, cy + 22); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = side; c.fillRect(cx - 15, cy + 16, 30, 6);
  // head + helm/hood
  c.fillStyle = u.cls === 'wolf' ? '#7a7a7a' : '#e8c39a';
  c.beginPath(); c.arc(cx, cy - 19, 9, 0, 7); c.fill(); c.stroke();
  if (u.cls === 'knight' || u.cls === 'warlord') { c.fillStyle = '#aab4c0'; c.beginPath(); c.arc(cx, cy - 21, 10, Math.PI, 0); c.fill();
    c.fillRect(cx - 10, cy - 21, 20, 4); if (u.cls === 'warlord') { c.fillStyle = GOLD; c.fillRect(cx - 8, cy - 34, 16, 5);
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - 8 + i * 7, cy - 34); c.lineTo(cx - 4 + i * 7, cy - 41); c.lineTo(cx - 1 + i * 7, cy - 34); c.fill(); } } }
  if (u.cls === 'wolf') { c.fillStyle = '#5a5a5a';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 8, cy - 24); c.lineTo(cx + s * 12, cy - 34); c.lineTo(cx + s * 3, cy - 27); c.fill(); }
    c.fillStyle = '#333'; c.beginPath(); c.arc(cx, cy - 15, 3.5, 0, 7); c.fill(); }
  c.fillStyle = '#2a1e12';
  c.beginPath(); c.arc(cx - 3.2, cy - 19, 1.4, 0, 7); c.arc(cx + 3.2, cy - 19, 1.4, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,246,216,0.92)'; c.beginPath(); c.arc(cx, cy + 2, 8, 0, 7); c.fill();
  text(c, cls(u).glyph, cx, cy + 2.5, 11, side, 'center', '900', 'Arial, sans-serif');
  if (u.cls === 'captain') { c.fillStyle = GOLD; text(c, '★', cx, cy - 33, 17, GOLD, 'center'); }
  // weapon by kind
  const k = cls(u).kind; c.strokeStyle = '#d8dce2'; c.lineWidth = 3; c.lineCap = 'round';
  if (k === 'sword') { c.beginPath(); c.moveTo(cx + 13, cy + 12); c.lineTo(cx + 24, cy - 12); c.stroke();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 9, cy + 6); c.lineTo(cx + 17, cy + 12); c.stroke(); }
  if (k === 'spear') { c.strokeStyle = '#7a5a34'; c.beginPath(); c.moveTo(cx + 15, cy + 20); c.lineTo(cx + 19, cy - 26); c.stroke();
    c.fillStyle = '#d8dce2'; c.beginPath(); c.moveTo(cx + 19, cy - 34); c.lineTo(cx + 15, cy - 24); c.lineTo(cx + 23, cy - 24); c.fill(); }
  if (k === 'axe') { c.strokeStyle = '#7a5a34'; c.beginPath(); c.moveTo(cx + 14, cy + 16); c.lineTo(cx + 22, cy - 16); c.stroke();
    c.fillStyle = '#c8ccd2'; c.beginPath(); c.arc(cx + 24, cy - 16, 9, -1.2, 1.2); c.lineTo(cx + 22, cy - 16); c.fill(); }
  if (k === 'bow') { c.strokeStyle = '#7a5a34'; c.lineWidth = 3; c.beginPath(); c.arc(cx + 16, cy - 2, 17, -1.25, 1.25); c.stroke();
    c.strokeStyle = 'rgba(240,240,230,0.9)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(cx + 16 + 17 * Math.cos(-1.25), cy - 2 + 17 * Math.sin(-1.25));
    c.lineTo(cx + 16 + 17 * Math.cos(1.25), cy - 2 + 17 * Math.sin(1.25)); c.stroke(); }
  if (k === 'magic' || k === 'staff') { c.strokeStyle = '#5e4028'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(cx + 15, cy + 20); c.lineTo(cx + 18, cy - 22); c.stroke();
    const glow = 0.7 + Math.sin(t / 200 + u.id) * 0.3;
    c.fillStyle = k === 'magic' ? `rgba(255,140,40,${glow})` : `rgba(140,255,190,${glow})`;
    c.beginPath(); c.arc(cx + 18, cy - 27, 6, 0, 7); c.fill();
    c.fillStyle = '#fff2d8'; c.beginPath(); c.arc(cx + 18, cy - 27, 2.4, 0, 7); c.fill(); }
  if (k === 'fang') { c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath();
    c.moveTo(cx + s * 6, cy - 12); c.lineTo(cx + s * 4, cy - 5); c.lineTo(cx + s * 2, cy - 12); c.fill(); } }
  // HP bar + number
  const bw = 46, frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = 'rgba(20,16,10,0.75)'; rr(c, cx - bw / 2 - 1, cy + 25, bw + 2, 11, 3); c.fill();
  c.fillStyle = frac > 0.5 ? '#58b368' : frac > 0.25 ? '#e0a83c' : '#d64541';
  if (frac > 0) { rr(c, cx - bw / 2, cy + 26, bw * frac, 9, 3); c.fill(); }
  text(c, `${u.hp}`, cx, cy + 30.5, 10, '#fff', 'center', '800', 'Arial, sans-serif');
  if (ui.selected === u) { c.strokeStyle = '#ffe27a'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(cx, cy + 22, 26 + Math.sin(t / 180) * 2, 10, 0, 0, 7); c.stroke(); }
}

function panel(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(32,26,18,0.92)'; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = 'rgba(217,164,65,0.55)'; c.lineWidth = 1.5; rr(c, x, y, w, h, 10); c.stroke();
  if (title) text(c, title, x + 14, y + 16, 13, GOLD, 'left', '800', 'Arial, sans-serif');
}

export function draw(c, b, ui, t) {
  c.fillStyle = '#14100b'; c.fillRect(0, 0, W, H);
  // top bar
  const grad = c.createLinearGradient(0, 0, 0, 78); grad.addColorStop(0, '#2c2114'); grad.addColorStop(1, '#1c150d');
  c.fillStyle = grad; c.fillRect(0, 0, W, 78);
  c.fillStyle = GOLD; c.fillRect(0, 78, W, 2);
  text(c, '⚑ BANNERFALL', 20, 26, 27, PAPER, 'left', '800');
  text(c, 'Ashes of the Vale', 22, 56, 15, '#c9b88f', 'left', 'italic 600');
  text(c, b.map.title, 330, 26, 20, PAPER);
  text(c, `Objective: ${b.map.objective}`, 330, 56, 15, '#c9b88f');
  const phaseCol = b.phase === 'player' ? TEAL : CRIMSON;
  c.fillStyle = phaseCol; rr(c, 900, 14, 190, 50, 9); c.fill();
  text(c, b.over ? (b.over === 'victory' ? 'VICTORY' : 'DEFEAT') : b.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE', 995, 39, 19, '#fff', 'center', '800', 'Arial, sans-serif');
  text(c, `Turn ${b.turn}`, 1130, 26, 20, PAPER, 'left', '800');
  text(c, `seed ${b.seed} · ${alive(b, 'player').length}v${alive(b, 'enemy').length}`, 1130, 56, 14, '#c9b88f');

  drawTerrain(c, b, t);
  // overlays: threat, move, attack, heal
  const overlay = (set, fill, stroke) => { if (!set) return;
    for (const k of set) { const { px, py } = tilePx(k % COLS, Math.floor(k / COLS));
      c.fillStyle = fill; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6); } } };
  overlay(ui.threat, 'rgba(214,69,65,0.34)', 'rgba(255,120,100,0.35)');
  overlay(ui.moveTiles, 'rgba(70,140,255,0.38)', 'rgba(160,205,255,0.9)');
  overlay(ui.attackTiles, 'rgba(255,70,50,0.42)', 'rgba(255,170,140,0.95)');
  overlay(ui.healTiles, 'rgba(80,220,140,0.42)', 'rgba(180,255,210,0.95)');
  if (ui.path && ui.path.length > 1) {
    c.strokeStyle = '#ffe27a'; c.lineWidth = 4; c.setLineDash([2, 7]); c.lineCap = 'round';
    c.beginPath();
    ui.path.forEach((p, i) => { const { px, py } = tilePx(p.x, p.y);
      i ? c.lineTo(px + TILE / 2, py + TILE / 2) : c.moveTo(px + TILE / 2, py + TILE / 2); });
    c.stroke(); c.setLineDash([]);
    const end = ui.path[ui.path.length - 1], e = tilePx(end.x, end.y);
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(e.px + TILE / 2, e.py + TILE / 2, 7, 0, 7); c.fill();
  }
  if (ui.cursor) { const { px, py } = tilePx(ui.cursor.x, ui.cursor.y);
    c.strokeStyle = '#fff6d8'; c.lineWidth = 3; c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4); }
  // units sorted by row so southern tokens overlap northern ones
  for (const u of [...b.units].filter((u) => u.alive).sort((a, z) => a.y - z.y)) drawUnit(c, b, u, ui, t);
  // particles + floaters
  for (const p of ui.particles) { c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  for (const f of ui.floaters) {
    c.globalAlpha = Math.min(1, f.life * 1.6);
    text(c, f.text, f.x + 2, f.y + 2, f.size, 'rgba(0,0,0,0.7)', 'center', '900', 'Arial, sans-serif');
    text(c, f.text, f.x, f.y, f.size, f.color, 'center', '900', 'Arial, sans-serif');
  }
  c.globalAlpha = 1;

  // ---- right column ----
  const RX = 838, RW = 424;
  panel(c, RX, 86, RW, 196, 'TURN ORDER');
  const order = [...b.units].filter((u) => u.alive)
    .sort((a, z) => (a.side === b.phase ? 0 : 1) - (z.side === b.phase ? 0 : 1) || (a.done - z.done) || cls(z).spd - cls(a).spd);
  order.slice(0, 10).forEach((u, i) => {
    const x = RX + 14 + (i % 2) * 204, y = 122 + Math.floor(i / 2) * 31;
    c.fillStyle = ui.selected === u ? 'rgba(217,164,65,0.30)' : 'rgba(255,255,255,0.05)';
    rr(c, x, y - 13, 196, 27, 6); c.fill();
    c.fillStyle = u.side === 'player' ? TEAL : CRIMSON; c.beginPath(); c.arc(x + 14, y, 9, 0, 7); c.fill();
    text(c, cls(u).glyph, x + 14, y + 0.5, 11, '#fff', 'center', '800', 'Arial, sans-serif');
    text(c, `${u.name}`, x + 29, y, 14, u.done ? '#8d8271' : PAPER);
    text(c, u.done ? 'done ✓' : `${u.hp}/${u.maxHp}`, x + 188, y, 12, u.done ? '#8d8271' : '#c9b88f', 'right', '700', 'Arial, sans-serif');
  });
  if (order.length > 10) text(c, `+ ${order.length - 10} more on the field`, RX + 14, 122 + 5 * 31, 12, '#8d8271');

  // selected / forecast card
  const cardY = 292;
  if (ui.forecast) {
    const { atk, def, f } = ui.forecast;
    panel(c, RX, cardY, RW, 176, 'COMBAT FORECAST — click / Enter to strike, Esc to cancel');
    const sideCard = (u, x, dmg, hit, crit, label) => {
      c.fillStyle = u.side === 'player' ? TEAL : CRIMSON; rr(c, x, cardY + 34, 186, 104, 8); c.fill();
      text(c, u.name, x + 93, cardY + 52, 18, '#fff', 'center', '800');
      text(c, `${cls(u).name} · HP ${u.hp}/${u.maxHp}`, x + 93, cardY + 74, 13, '#ffe9c9', 'center');
      text(c, label, x + 93, cardY + 96, 12, '#ffe9c9', 'center', '700', 'Arial, sans-serif');
      text(c, dmg === null ? '—' : `${dmg} dmg · ${hit}% · crit ${crit}%`, x + 93, cardY + 118, 16, '#fff', 'center', '800', 'Arial, sans-serif');
    };
    sideCard(atk, RX + 14, f.dmg * (f.doubles ? 2 : 1), f.hit, f.crit, f.doubles ? 'strikes twice!' : f.flank ? 'flanking +15 hit' : 'attacks');
    text(c, '⚔', RX + RW / 2, cardY + 86, 30, GOLD, 'center');
    sideCard(def, RX + RW - 200, f.counter ? f.counter.dmg : null, f.counter?.hit, f.counter?.crit, f.counter ? 'counterattacks' : 'cannot counter');
    text(c, f.kill ? `${def.name} would fall!` : `${def.name} survives at ${Math.max(0, def.hp - f.dmg * (f.doubles ? 2 : 1))} HP if every blow lands`,
      RX + RW / 2, cardY + 156, 14, '#c9b88f', 'center', 'italic 600');
  } else if (ui.selected) {
    const u = ui.selected, k = cls(u), terr = terrainAt(b, u.x, u.y);
    panel(c, RX, cardY, RW, 176, u.side === 'player' ? 'YOUR UNIT' : 'ENEMY UNIT — red tiles are its threat range');
    c.fillStyle = CLASS_COLOR[u.cls]; c.beginPath(); c.arc(RX + 44, cardY + 66, 30, 0, 7); c.fill();
    c.strokeStyle = u.side === 'player' ? TEAL : CRIMSON; c.lineWidth = 4; c.beginPath(); c.arc(RX + 44, cardY + 66, 30, 0, 7); c.stroke();
    text(c, k.glyph, RX + 44, cardY + 67, 30, '#fff', 'center', '800');
    text(c, `${u.name} — ${k.name}${u.level > 1 ? ` Lv${u.level}` : ''}`, RX + 88, cardY + 44, 21, PAPER, 'left', '800');
    text(c, `HP ${u.hp}/${u.maxHp}   on ${terr.name}${terr.def ? ` (+${terr.def} def, ${terr.avoid}% avoid)` : ''}${terr.heal ? ` · mends ${terr.heal}/turn` : ''}`, RX + 88, cardY + 68, 14, '#c9b88f');
    const stats = [['ATK', k.atk + u.atkBonus], ['DEF', k.def], ['SPD', k.spd], ['MOV', k.mov], ['RANGE', k.weapon[0] === k.weapon[1] ? k.weapon[0] : `${k.weapon[0]}–${k.weapon[1]}`], ['HIT', k.hit + '%']];
    stats.forEach(([label, v], i) => { const x = RX + 16 + i * 68;
      c.fillStyle = 'rgba(255,255,255,0.06)'; rr(c, x, cardY + 92, 60, 44, 6); c.fill();
      text(c, label, x + 30, cardY + 104, 11, GOLD, 'center', '800', 'Arial, sans-serif');
      text(c, `${v}`, x + 30, cardY + 124, 18, PAPER, 'center', '800', 'Arial, sans-serif'); });
    text(c, k.desc, RX + 16, cardY + 156, 14, '#c9b88f', 'left', 'italic 600');
  } else {
    panel(c, RX, cardY, RW, 176, 'ORDERS');
    const lines = ['Click a teal unit: blue tiles are its move,',
      'red tiles where it can strike after moving.',
      'Click an enemy to see its threat range.',
      'Forest +20 avoid · Hill extends bows · Forts mend.',
      'Flank for +15 hit. Spears ruin riders.',
      'Fire splashes. Keep Captain Mira alive!'];
    lines.forEach((s, i) => text(c, s, RX + 16, cardY + 46 + i * 22, 15, PAPER));
  }

  // log + end turn
  panel(c, RX, 478, RW, 118, 'BATTLE LOG');
  b.log.slice(-4).forEach((s, i) => text(c, s.length > 58 ? s.slice(0, 57) + '…' : s, RX + 14, 512 + i * 21, 13.5, i === 3 ? PAPER : '#a99a7d'));
  const canEnd = b.phase === 'player' && !b.over && !ui.busy;
  c.fillStyle = canEnd ? GOLD : '#5a4c33'; rr(c, RX, 606, 268, 52, 10); c.fill();
  text(c, 'END TURN  ⏎', RX + 134, 632, 20, canEnd ? INK : '#c9b88f', 'center', '900', 'Arial, sans-serif');
  c.fillStyle = 'rgba(255,255,255,0.08)'; rr(c, RX + 280, 606, 144, 52, 10); c.fill();
  text(c, ui.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', RX + 352, 632, 14, PAPER, 'center', '800', 'Arial, sans-serif');
  text(c, 'Arrows/WASD cursor · Tab next unit · U undo move · H help · R restart', RX, 682, 13, '#8d8271');

  // banner
  if (ui.banner) {
    const a = Math.min(1, ui.banner.life * 2);
    c.globalAlpha = a * 0.80; c.fillStyle = '#14100b'; c.fillRect(0, 300, MAP_X + COLS * TILE, 96);
    c.globalAlpha = a; c.fillStyle = ui.banner.color; c.fillRect(0, 300, MAP_X + COLS * TILE, 3); c.fillRect(0, 393, MAP_X + COLS * TILE, 3);
    text(c, ui.banner.text, (MAP_X + COLS * TILE) / 2, 340, 44, PAPER, 'center', '900');
    if (ui.banner.sub) text(c, ui.banner.sub, (MAP_X + COLS * TILE) / 2, 374, 17, '#c9b88f', 'center', 'italic 600');
    c.globalAlpha = 1;
  }
  if (ui.screen === 'title') drawTitle(c, b, ui, t);
  if (ui.screen === 'help') drawHelp(c);
  if (ui.screen === 'end') drawEnd(c, b, ui);
}

function overlayBox(c, w, h) {
  c.fillStyle = 'rgba(10,8,5,0.72)'; c.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  c.fillStyle = '#241b10'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; rr(c, x, y, w, h, 16); c.stroke();
  return { x, y };
}
function drawTitle(c, b, ui, t) {
  const { x, y } = overlayBox(c, 720, 520);
  text(c, '⚑', W / 2, y + 62, 54, GOLD, 'center');
  text(c, 'BANNERFALL', W / 2, y + 128, 64, PAPER, 'center', '900');
  text(c, 'Ashes of the Vale — a turn-based tactics campaign in three chapters', W / 2, y + 168, 17, '#c9b88f', 'center', 'italic 600');
  const lines = ['Lead Captain Mira and six companions against the raiders',
    'who burned the vale: cross the Ashen Ford, hold Hallowmere,',
    'and break Warlord Vex in his keep. Terrain, flanking,',
    'counters and combined arms decide every tile.'];
  lines.forEach((s, i) => text(c, s, W / 2, y + 212 + i * 26, 17, PAPER, 'center'));
  c.fillStyle = GOLD; rr(c, W / 2 - 150, y + 338, 300, 58, 11); c.fill();
  text(c, 'BEGIN THE CAMPAIGN', W / 2, y + 367, 20, INK, 'center', '900', 'Arial, sans-serif');
  text(c, `Mouse + keyboard · seed ${b.seed} (add ?seed=N to replay a battle) · H for help`, W / 2, y + 432, 14, '#8d8271', 'center');
  text(c, 'If Captain Mira falls, the banner falls with her.', W / 2, y + 462, 14, '#c97b6a', 'center', 'italic 600');
}
function drawHelp(c) {
  const { x, y } = overlayBox(c, 760, 540);
  text(c, 'HOW TO COMMAND', W / 2, y + 44, 32, PAPER, 'center', '900');
  const rows = [
    ['Select / move / attack', 'Click a unit, click a blue tile, click a red enemy.'],
    ['Forecast', 'Hovering an enemy shows damage, hit, crit and the counter.'],
    ['Terrain', 'Forest +1 def/+20 avoid · Hill +1 bow & magic range ·'],
    ['', 'Fort +2 def, mends 6 · Village mends 8 · Rivers block.'],
    ['Flanking', 'An ally on the far side of your target grants +15 hit.'],
    ['Doubling', 'A unit 4+ SPD faster strikes twice. Crits deal ×3.'],
    ['Classes', 'Spears +6 vs riders · Fire halves armour and splashes ·'],
    ['', 'Cleric mends 14 · Archer range 2–3, cannot counter adjacent.'],
    ['Keys', 'Arrows/WASD cursor · Enter confirm · Esc cancel · Tab next'],
    ['', 'unit · U undo move · Space wait · E end turn · M mute.'],
    ['Campaign', 'Survivors level up and carry wounds (+10 HP rest) onward.'],
  ];
  rows.forEach(([a, s], i) => { text(c, a, x + 40, y + 96 + i * 34, 16, GOLD, 'left', '800');
    text(c, s, x + 250, y + 96 + i * 34, 16, PAPER); });
  text(c, 'Press H or Esc to return to the battle', W / 2, y + 504, 15, '#8d8271', 'center', 'italic 600');
}
function drawEnd(c, b, ui) {
  const won = b.over === 'victory', final = won && b.mapIdx === 2;
  const { x, y } = overlayBox(c, 680, 470);
  text(c, won ? '⚑' : '✕', W / 2, y + 66, 52, won ? GOLD : CRIMSON, 'center');
  text(c, final ? 'THE VALE IS FREE' : won ? 'VICTORY' : 'THE BANNER FALLS', W / 2, y + 128, 46, PAPER, 'center', '900');
  text(c, final ? 'Vex is broken, Hallowmere rebuilds, and Mira’s banner flies over the keep.'
    : won ? `${b.map.title} is won in ${b.turn} turns. The company rests, then marches on.`
    : 'The vale keeps its ashes. Regroup and try the chapter again.', W / 2, y + 172, 16, '#c9b88f', 'center', 'italic 600');
  const rows = [['Turns', b.turn], ['Enemies felled', b.stats.kills], ['Companions lost', b.stats.losses],
    ['Damage dealt', b.stats.damage], ['Wounds mended', b.stats.healed],
    ['Company standing', alive(b, 'player').map((u) => `${u.name} Lv${u.level}`).join(' · ') || '—']];
  rows.forEach(([a, v], i) => { text(c, a, x + 90, y + 216 + i * 30, 16, GOLD, 'left', '800');
    text(c, `${v}`, x + 590, y + 216 + i * 30, `${v}`.length > 34 ? 12.5 : 16, PAPER, 'right', '700', 'Arial, sans-serif'); });
  c.fillStyle = GOLD; rr(c, W / 2 - 170, y + 398, 340, 52, 11); c.fill();
  text(c, final ? 'PLAY AGAIN (NEW SEED)' : won ? 'MARCH TO THE NEXT CHAPTER' : 'RETRY THE CHAPTER', W / 2, y + 424, 18, INK, 'center', '900', 'Arial, sans-serif');
}
