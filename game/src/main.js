// Bannerfall — input, animation and campaign flow over the pure engine.
import { createBattle, reachable, targetsFrom, healTargetsFrom, threatTiles, forecast,
  doMove, doAttack, doHeal, doWait, planUnit, applyPlan, startPhase, alive, carryOver, unitAt, cls } from './engine.js';
import { draw, W, H, TILE, tilePx, pxToTile } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { COLS } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let battle = createBattle(seed, 0);
let carry = null;
const ui = { selected: null, cursor: null, moveTiles: null, attackTiles: null, healTiles: null,
  threat: null, path: null, forecast: null, banner: null, floaters: [], particles: [],
  anim: new Map(), busy: false, muted: false, screen: shot ? null : 'title' };
let stage = 'idle'; // idle | moved (unit has moved, choosing an action)
let preMove = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (x, y) => y * COLS + x;
function banner(text, sub, color) { ui.banner = { text, sub, color, life: 1.6 }; }
function floater(u, text, color, size = 26) {
  const { px, py } = tilePx(u.x, u.y);
  ui.floaters.push({ x: px + TILE / 2, y: py + 6, text, color, size, life: 1.15 });
}
function burst(u, color, n = 16) {
  const { px, py } = tilePx(u.x, u.y);
  for (let i = 0; i < n; i++) ui.particles.push({
    x: px + TILE / 2, y: py + TILE / 2, vx: (Math.random() - 0.5) * 190, vy: -Math.random() * 170 - 30,
    r: 2 + Math.random() * 3.5, color, life: 0.9 });
}

function clearSelection() {
  ui.selected = null; ui.moveTiles = ui.attackTiles = ui.healTiles = ui.threat = ui.path = ui.forecast = null;
  stage = 'idle'; preMove = null;
}
function select(u) {
  clearSelection(); ui.selected = u; sfx.select();
  if (u.side === 'enemy') { ui.threat = threatTiles(battle, u); return; }
  if (u.done || battle.phase !== 'player') return;
  const tiles = reachable(battle, u);
  ui.moveTiles = new Set(tiles.keys()); ui._tiles = tiles;
  ui.attackTiles = new Set(); ui.healTiles = new Set();
  for (const t of tiles.values()) {
    for (const foe of targetsFrom(battle, u, t.x, t.y)) ui.attackTiles.add(key(foe.x, foe.y));
    for (const ally of healTargetsFrom(battle, u, t.x, t.y)) ui.healTiles.add(key(ally.x, ally.y));
  }
}
function refreshTargetsAfterMove(u) {
  ui.moveTiles = null; ui.path = null;
  ui.attackTiles = new Set(targetsFrom(battle, u, u.x, u.y).map((t) => key(t.x, t.y)));
  ui.healTiles = new Set(healTargetsFrom(battle, u, u.x, u.y).map((t) => key(t.x, t.y)));
}

async function animatePath(u, path) {
  if (!path || path.length < 2) return;
  ui.busy = true; sfx.move();
  for (let i = 1; i < path.length; i++) {
    const a = tilePx(path[i - 1].x, path[i - 1].y), b = tilePx(path[i].x, path[i].y);
    const t0 = performance.now();
    await new Promise((done) => {
      const step = (now) => {
        const f = Math.min(1, (now - t0) / 130);
        ui.anim.set(u.id, { x: a.px + (b.px - a.px) * f + TILE / 2, y: a.py + (b.py - a.py) * f + TILE / 2 - 2 });
        f < 1 ? requestAnimationFrame(step) : done();
      };
      requestAnimationFrame(step);
    });
  }
  ui.anim.delete(u.id); ui.busy = false;
}
async function showEvents(events, attacker) {
  for (const e of events) {
    if (e.type === 'hit') {
      sfx[e.crit ? 'crit' : cls(e.by).kind === 'bow' ? 'bow' : cls(e.by).kind === 'magic' ? 'magic' : 'sword']();
      floater(e.unit, e.crit ? `CRIT ${e.dmg}!` : `-${e.dmg}`, e.crit ? '#ffd23c' : e.unit.side === 'player' ? '#ff8a75' : '#ffe27a', e.crit ? 32 : 27);
      burst(e.unit, cls(e.by).kind === 'magic' ? '#ff8c28' : '#e8dcc0', e.crit ? 26 : 14);
    } else if (e.type === 'splash') { floater(e.unit, `-${e.dmg} burn`, '#ffb066', 20); burst(e.unit, '#ff8c28', 8); }
    else if (e.type === 'miss') { sfx.miss(); floater(e.unit, 'MISS', '#cfd8dc', 22); }
    else if (e.type === 'heal') { sfx.heal(); floater(e.unit, `+${e.dmg}`, '#7be495', 27); burst(e.unit, '#7be495', 14); }
    else if (e.type === 'death') { sfx.death(); floater(e.unit, 'FALLEN', '#ff6b5e', 24); burst(e.unit, '#b03a2e', 24); }
    else if (e.type === 'levelup') { sfx.levelup(); floater(e.unit, `LEVEL ${e.unit.level}!`, '#ffd23c', 28); burst(e.unit, '#ffd23c', 26); }
    await sleep(shot ? 0 : 340);
  }
}
async function finishUnit(u) {
  clearSelection();
  if (battle.over) return endBattle();
  const next = alive(battle, 'player').find((p) => !p.done);
  if (!next) await endTurn();
  else select(next);
}
function endBattle() {
  ui.screen = 'end'; clearSelection();
  battle.over === 'victory' ? sfx.victory() : sfx.defeat();
}

async function endTurn() {
  if (battle.over || ui.busy) return;
  clearSelection(); ui.busy = true;
  startPhase(battle, 'enemy');
  banner('ENEMY PHASE', 'Hold the line!', '#b03a2e'); sfx.phase(true);
  await sleep(950); ui.banner = null;
  for (const u of [...alive(battle, 'enemy')]) {
    if (battle.over) break;
    if (!u.alive || u.done) continue;
    ui.selected = u;
    const plan = planUnit(battle, u);
    const from = { x: u.x, y: u.y };
    await animatePath(u, plan.tile.path);
    const { events } = applyPlan(battle, u, plan);
    if (plan.action !== 'wait') await showEvents(events, u);
    await sleep(160);
    void from;
  }
  ui.selected = null; ui.busy = false;
  if (battle.over) return endBattle();
  startPhase(battle, 'player');
  banner(`TURN ${battle.turn}`, battle.map.objective, '#2e7f86'); sfx.phase(false);
  await sleep(850); ui.banner = null;
  const first = alive(battle, 'player').find((p) => !p.done);
  if (first) select(first);
}

async function clickTile(tile) {
  if (ui.busy || battle.over || battle.phase !== 'player') return;
  const occ = unitAt(battle, tile.x, tile.y);
  const sel = ui.selected;
  // Confirm a forecast by clicking the target again.
  if (ui.forecast && occ === ui.forecast.def) return confirmAttack();
  if (stage === 'moved' && sel) {
    if (occ && occ.side === 'enemy' && ui.attackTiles?.has(key(tile.x, tile.y))) {
      ui.forecast = { atk: sel, def: occ, f: forecast(battle, sel, occ) }; sfx.select(); return;
    }
    if (occ && occ.side === 'player' && ui.healTiles?.has(key(tile.x, tile.y))) {
      const events = doHeal(battle, sel, occ); await showEvents(events, sel); return finishUnit(sel);
    }
    if (occ === sel) { doWait(battle, sel); return finishUnit(sel); }
    return;
  }
  if (occ && occ.side === 'player' && !occ.done) return select(occ);
  if (sel && sel.side === 'player' && ui.moveTiles?.has(key(tile.x, tile.y))) {
    const dest = ui._tiles.get(key(tile.x, tile.y));
    preMove = { x: sel.x, y: sel.y };
    ui.busy = true; await animatePath(sel, dest.path); ui.busy = false;
    doMove(battle, sel, dest); stage = 'moved'; ui.forecast = null;
    refreshTargetsAfterMove(sel);
    if (!ui.attackTiles.size && !ui.healTiles.size) { doWait(battle, sel); return finishUnit(sel); }
    battle.log.push(`${sel.name} advances — choose a target, or click ${sel.name} to wait (U undoes the move).`);
    return;
  }
  if (occ) return select(occ); // enemy (threat range) or spent ally
  clearSelection();
}
async function confirmAttack() {
  const { atk, def } = ui.forecast; ui.forecast = null; ui.busy = true;
  const events = doAttack(battle, atk, def);
  await showEvents(events, atk); ui.busy = false;
  finishUnit(atk);
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e), tile = pxToTile(p.x, p.y);
  ui.cursor = tile;
  if (tile && stage === 'idle' && ui.selected?.side === 'player' && ui._tiles?.has(key(tile.x, tile.y)))
    ui.path = ui._tiles.get(key(tile.x, tile.y)).path;
  else if (stage === 'idle') ui.path = null;
  // Hover forecast while choosing a target.
  if (tile && stage === 'moved' && ui.selected) {
    const occ = unitAt(battle, tile.x, tile.y);
    if (occ && occ.side === 'enemy' && ui.attackTiles?.has(key(tile.x, tile.y)))
      ui.forecast = { atk: ui.selected, def: occ, f: forecast(battle, ui.selected, occ) };
  }
});
canvas.addEventListener('click', async (e) => {
  const p = canvasPos(e);
  if (ui.screen === 'title') { if (p.y > 338 + 100 && p.y < 496) startCampaign(); return; }
  if (ui.screen === 'help') { ui.screen = null; return; }
  if (ui.screen === 'end') { if (p.y > 500) nextChapter(); return; }
  if (p.x >= 838 && p.y >= 606 && p.y <= 658) {
    if (p.x <= 838 + 268) return endTurn();
    ui.muted = toggleMute(); return;
  }
  const tile = pxToTile(p.x, p.y);
  if (tile) { ui.cursor = tile; await clickTile(tile); }
});
function startCampaign() {
  battle = createBattle(seed, 0); carry = null; ui.screen = null; clearSelection();
  banner(battle.map.title.toUpperCase(), battle.map.brief, '#d9a441'); sfx.phase(false);
  setTimeout(() => { ui.banner = null; }, 2200);
  const first = alive(battle, 'player')[0]; if (first) select(first);
}
function nextChapter() {
  if (battle.over === 'victory' && battle.mapIdx < 2) {
    carry = carryOver(battle);
    battle = createBattle(seed, battle.mapIdx + 1, carry);
  } else if (battle.over === 'victory') { battle = createBattle(seed + 1, 0); carry = null; }
  else battle = createBattle(seed, battle.mapIdx, carry);
  ui.screen = null; clearSelection();
  banner(battle.map.title.toUpperCase(), battle.map.brief, '#d9a441');
  setTimeout(() => { ui.banner = null; }, 2200);
  const first = alive(battle, 'player')[0]; if (first) select(first);
}
window.addEventListener('keydown', async (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { ui.muted = toggleMute(); return; }
  if (k === 'h') { ui.screen = ui.screen === 'help' ? null : 'help'; return; }
  if (ui.screen === 'title' && (k === 'enter' || k === ' ')) return startCampaign();
  if (ui.screen === 'end' && k === 'enter') return nextChapter();
  if (ui.screen) { if (k === 'escape') ui.screen = null; return; }
  if (k === 'r') return startCampaign();
  if (k === 'e') return endTurn();
  if (k === 'escape') {
    if (ui.forecast) { ui.forecast = null; return; }
    if (stage === 'moved') return undoMove();
    return clearSelection();
  }
  if (k === 'u') return undoMove();
  if (k === 'tab') { e.preventDefault();
    const ready = alive(battle, 'player').filter((p) => !p.done);
    if (ready.length) select(ready[(ready.indexOf(ui.selected) + 1) % ready.length]); return; }
  if (k === ' ' && stage === 'moved' && ui.selected) { doWait(battle, ui.selected); return finishUnit(ui.selected); }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) { e.preventDefault();
    const cur = ui.cursor || { x: 5, y: 4 };
    ui.cursor = { x: Math.max(0, Math.min(11, cur.x + dirs[k][0])), y: Math.max(0, Math.min(8, cur.y + dirs[k][1])) };
    if (stage === 'idle' && ui.selected?.side === 'player' && ui._tiles?.has(key(ui.cursor.x, ui.cursor.y)))
      ui.path = ui._tiles.get(key(ui.cursor.x, ui.cursor.y)).path;
    return; }
  if (k === 'enter') {
    if (ui.forecast) return confirmAttack();
    if (ui.cursor) return clickTile(ui.cursor);
  }
});
function undoMove() {
  if (stage !== 'moved' || !ui.selected || !preMove || ui.busy) return;
  ui.selected.x = preMove.x; ui.selected.y = preMove.y; ui.selected.moved = false;
  const u = ui.selected; select(u);
}

// ---- screenshot scenes: real battle states, posed mid-action ----
function pose(mapIdx, placements, setup) {
  battle = createBattle(seed, mapIdx);
  const byName = {};
  for (const u of battle.units) (byName[u.name] ||= []).push(u);
  for (const [name, x, y, hp] of placements) {
    const u = byName[name].shift(); u.x = x; u.y = y; if (hp) u.hp = hp;
  }
  setup();
}
function shotScene(name) {
  if (name === 'battle') {
    pose(0, [['Mira', 4, 4, 29], ['Bram', 6, 3, 31], ['Tomas', 6, 4, 24], ['Wren', 4, 3, 25],
      ['Sef', 5, 4, 23], ['Odile', 4, 5, 24], ['Raider', 7, 4, 15], ['Raider', 8, 3, 24],
      ['War-wolf', 9, 5, 12], ['Ash Archer', 10, 3, 21], ['Hexer', 9, 4, 19], ['Raider', 8, 6, 20]], () => {
      battle.turn = 3;
      battle.log = ['Wren looses from the hill — Raider takes 8.', 'Bram holds the bridge. The ford is ours to take.',
        'Sef advances — choose a target, or click Sef to wait.'];
      const sef = battle.units.find((u) => u.name === 'Sef');
      select(sef); ui.path = ui._tiles.get(key(6, 5))?.path || ui._tiles.get(key(5, 3))?.path;
      const raider = battle.units.find((u) => u.name === 'Raider' && u.x === 7);
      ui.forecast = { atk: sef, def: raider, f: forecast(battle, sef, raider) };
      ui.cursor = { x: 7, y: 4 };
      floater(battle.units.find((u) => u.name === 'War-wolf'), '-7', '#ffe27a', 27);
      burst(battle.units.find((u) => u.name === 'War-wolf'), '#e8dcc0', 10);
    });
  } else if (name === 'enemy') {
    pose(1, [['Mira', 5, 4, 26], ['Bram', 4, 3, 30], ['Juno', 3, 4, 22], ['Wren', 6, 3, 18],
      ['Sef', 6, 5, 23], ['Odile', 5, 5, 24], ['Tomas', 4, 5, 27], ['War-wolf', 3, 3, 11],
      ['War-wolf', 8, 2, 19], ['Raider', 2, 5, 17], ['Reaver', 7, 4, 28], ['Ash Archer', 2, 7, 21],
      ['Hexer', 8, 6, 14], ['Raider', 4, 8, 24], ['Raider', 6, 1, 20], ['Ash Archer', 9, 0, 21]], () => {
      battle.turn = 4; battle.phase = 'enemy';
      battle.units.forEach((u) => { if (u.side === 'player') u.done = true; });
      battle.log = ['Juno spears the war-wolf for 9 — CRIT!', 'Odile mends Wren for 14.', 'The war-band surges at the village gates…'];
      const reaver = battle.units.find((u) => u.name === 'Reaver');
      select(reaver);
      banner('ENEMY PHASE', 'Hold the line, Hallowmere!', '#b03a2e'); ui.banner.life = 10;
      floater(battle.units.find((u) => u.name === 'Juno'), '-9', '#ff8a75', 29);
      floater(battle.units.find((u) => u.name === 'Wren'), '+14', '#7be495', 25);
      burst(battle.units.find((u) => u.name === 'Juno'), '#e8dcc0', 16);
    });
  } else if (name === 'keep') {
    pose(2, [['Mira', 5, 5, 24], ['Bram', 5, 4, 27], ['Juno', 7, 5, 19], ['Wren', 4, 4, 21],
      ['Sef', 6, 3, 17], ['Odile', 6, 6, 20], ['Tomas', 4, 6, 22], ['Vex', 5, 2, 23],
      ['Hexer', 4, 1, 12], ['Hexer', 7, 1, 19], ['Guard', 4, 3, 14], ['Guard', 7, 3, 24],
      ['Ash Archer', 2, 2, 21], ['Ash Archer', 9, 2, 15], ['Reaver', 2, 5, 20], ['Reaver', 9, 5, 28],
      ['War-wolf', 6, 4, 8]], () => {
      battle.turn = 6;
      battle.units.forEach((u) => { if (u.side === 'player') u.level = 2; });
      battle.log = ['Bram breaks the guard line — Guard takes 7.', 'Sef’s fire splashes the hexer. Vex is in range!',
        'Sef steps into hex-range — fire against the warlord!'];
      const sef = battle.units.find((u) => u.name === 'Sef');
      sef.atkBonus = 2; select(sef);
      const vex = battle.units.find((u) => u.name === 'Vex');
      ui.forecast = { atk: sef, def: vex, f: forecast(battle, sef, vex) };
      ui.cursor = { x: 5, y: 2 };
      floater(battle.units.find((u) => u.name === 'Guard' && u.x === 4), '-7', '#ffe27a', 27);
      burst(vex, '#ffd23c', 8);
    });
  } else if (name === 'victory') {
    pose(2, [['Mira', 5, 3, 21], ['Bram', 4, 3, 18], ['Juno', 7, 4, 15], ['Wren', 3, 4, 21],
      ['Sef', 6, 4, 17], ['Odile', 5, 5, 20], ['Tomas', 4, 5, 22]], () => {
      battle.turn = 7; battle.over = 'victory';
      battle.units.forEach((u) => { if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
        if (u.side === 'player') { u.level = 3; u.done = true; } });
      battle.stats = { kills: 10, losses: 0, damage: 214, healed: 56 };
      battle.log = ['Vex falls from the fort steps.', 'Victory! The banner still flies.'];
      ui.screen = 'end';
    });
  }
}
if (shot) shotScene(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) {
    for (const f of ui.floaters) { f.y -= 42 * dt; f.life -= dt; }
    ui.floaters = ui.floaters.filter((f) => f.life > 0);
    for (const p of ui.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt; }
    ui.particles = ui.particles.filter((p) => p.life > 0);
    if (ui.banner && ui.banner.life < 5) { ui.banner.life -= dt; if (ui.banner.life <= 0) ui.banner = null; }
  }
  draw(ctx, battle, ui, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
