// Bannerfall engine: pure turn-based tactics rules, no DOM. The browser UI and
// the headless autopilot test both drive this same code.
import { CLASSES, MAPS, TERRAIN, COLS, ROWS } from './data.js';
import { makeRng, clamp, manhattan } from './rng.js';

let nextId = 1;
export function createBattle(seed, mapIdx, carry = null) {
  const map = MAPS[mapIdx];
  const units = map.units.map((u) => {
    const c = CLASSES[u.cls];
    const saved = carry && u.side === 'player' ? carry[u.name] : null;
    return {
      id: nextId++, cls: u.cls, name: u.name, side: u.side, x: u.x, y: u.y,
      hp: saved ? Math.max(1, saved.hp) : c.hp, maxHp: c.hp,
      level: saved ? saved.level : 1, xp: saved ? saved.xp : 0,
      atkBonus: saved ? saved.atkBonus : 0, done: false, moved: false, alive: true,
    };
  });
  return {
    seed, mapIdx, map, units, rng: makeRng(seed * 7919 + mapIdx * 104729 + 17),
    turn: 1, phase: 'player', over: null, log: [`${map.title} — ${map.objective}.`],
    stats: { kills: 0, losses: 0, damage: 0, healed: 0 },
  };
}
export const cls = (u) => CLASSES[u.cls];
export const terrainAt = (b, x, y) => TERRAIN[b.map.grid[y][x]];
export const unitAt = (b, x, y) => b.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const alive = (b, side) => b.units.filter((u) => u.alive && u.side === side);

// Tiles a unit can end its move on (Dijkstra over terrain cost; allies pass
// through, enemies block, nobody ends on an occupied tile).
export function reachable(b, u) {
  const mov = cls(u).mov, best = new Map(), prev = new Map();
  const key = (x, y) => y * COLS + x;
  best.set(key(u.x, u.y), 0);
  const queue = [[0, u.x, u.y]];
  while (queue.length) {
    queue.sort((a, c) => a[0] - c[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(b, nx, ny);
      if (t.cost >= 99) continue;
      const occ = unitAt(b, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const nc = cost + t.cost;
      if (nc > mov || nc >= (best.get(key(nx, ny)) ?? 99)) continue;
      best.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y));
      queue.push([nc, nx, ny]);
    }
  }
  const tiles = new Map();
  for (const [k, cost] of best) {
    const x = k % COLS, y = Math.floor(k / COLS);
    const occ = unitAt(b, x, y);
    if (occ && occ !== u) continue;
    const path = []; let cur = k;
    while (cur !== undefined) { path.unshift({ x: cur % COLS, y: Math.floor(cur / COLS) }); cur = prev.get(cur); }
    tiles.set(k, { x, y, cost, path });
  }
  return tiles;
}

// Weapon range from a tile (hills extend bow/magic by one).
export function rangeFrom(b, u, x, y) {
  const [lo, hi] = cls(u).weapon;
  const bonus = terrainAt(b, x, y).high && (cls(u).kind === 'bow' || cls(u).kind === 'magic') ? 1 : 0;
  return [lo, hi + bonus];
}
export function targetsFrom(b, u, x, y) {
  const [lo, hi] = rangeFrom(b, u, x, y);
  return alive(b, u.side === 'player' ? 'enemy' : 'player')
    .filter((t) => { const d = manhattan({ x, y }, t); return d >= lo && d <= hi; });
}
export function healTargetsFrom(b, u, x, y) {
  if (!cls(u).heal) return [];
  return alive(b, u.side).filter((t) => t !== u && t.hp < t.maxHp && manhattan({ x, y }, t) >= 1 && manhattan({ x, y }, t) <= 2);
}
// Every tile the unit could strike after moving — the red threat overlay.
export function threatTiles(b, u) {
  const out = new Set();
  for (const t of reachable(b, u).values()) {
    const [lo, hi] = rangeFrom(b, u, t.x, t.y);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - t.x) + Math.abs(y - t.y);
      if (d >= lo && d <= hi) out.add(y * COLS + x);
    }
  }
  return out;
}

function flanked(b, atk, def) {
  // +hit when an ally of the attacker stands on the defender's far side.
  const dx = Math.sign(def.x - atk.x), dy = Math.sign(def.y - atk.y);
  if (!dx && !dy) return false;
  const far = unitAt(b, def.x + dx, def.y + dy);
  return !!(far && far.side === atk.side && far !== atk);
}
export function forecast(b, atk, def, fromX = atk.x, fromY = atk.y) {
  const a = cls(atk), d = cls(def), terr = terrainAt(b, def.x, def.y);
  let raw = a.atk + atk.atkBonus + (atk.cls === 'spear' && d.mounted ? 6 : 0);
  const armour = a.kind === 'magic' ? Math.floor(d.def / 2) : d.def;
  const dmg = Math.max(0, raw - armour - terr.def);
  const hit = clamp(a.hit - terr.avoid + (flanked(b, atk, def) ? 15 : 0) - Math.max(0, manhattan({ x: fromX, y: fromY }, def) - 1) * 4, 5, 100);
  const crit = clamp(a.crit + Math.floor((a.spd - d.spd) / 2), 0, 60);
  const [lo, hi] = rangeFrom(b, def, def.x, def.y);
  const dist = manhattan({ x: fromX, y: fromY }, def);
  const canCounter = !cls(def).heal && dist >= lo && dist <= hi;
  let counter = null;
  if (canCounter) {
    const aTerr = terrainAt(b, fromX, fromY);
    const cRaw = d.atk + def.atkBonus + (def.cls === 'spear' && a.mounted ? 6 : 0);
    const cArm = d.kind === 'magic' ? Math.floor(a.def / 2) : a.def;
    counter = {
      dmg: Math.max(0, cRaw - cArm - aTerr.def),
      hit: clamp(d.hit - aTerr.avoid, 5, 100),
      crit: clamp(d.crit + Math.floor((d.spd - a.spd) / 2), 0, 60),
    };
  }
  const doubles = a.spd >= d.spd + 4;
  return { dmg, hit, crit, counter, doubles, flank: flanked(b, atk, def), kill: dmg >= def.hp };
}

function strike(b, atk, def, events, label) {
  const f = forecast(b, atk, def);
  const roll = b.rng.range(1, 100);
  if (roll > f.hit) { events.push({ type: 'miss', unit: def, by: atk, label }); return; }
  const crit = b.rng.range(1, 100) <= f.crit;
  const dmg = crit ? f.dmg * 3 : f.dmg;
  def.hp -= dmg;
  if (atk.side === 'player') b.stats.damage += dmg;
  events.push({ type: 'hit', unit: def, by: atk, dmg, crit, label });
  if (cls(atk).kind === 'magic') { // cinder splash: neighbours of the target burn for 3
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = unitAt(b, def.x + dx, def.y + dy);
      if (n && n.side === def.side && n !== def) {
        n.hp -= 3; events.push({ type: 'splash', unit: n, by: atk, dmg: 3 });
        if (n.hp <= 0) kill(b, n, atk, events);
      }
    }
  }
  if (def.hp <= 0) kill(b, def, atk, events);
}
function kill(b, u, by, events) {
  if (!u.alive) return;
  u.alive = false; u.hp = 0;
  events.push({ type: 'death', unit: u, by });
  b.log.push(`${u.name} (${cls(u).name}) has fallen.`);
  if (u.side === 'enemy') { b.stats.kills++; gainXp(b, by, cls(u).boss ? 60 : 30, events); }
  else b.stats.losses++;
  checkEnd(b);
}
function gainXp(b, u, amount, events) {
  if (!u || u.side !== 'player' || !u.alive) return;
  u.xp += amount;
  while (u.xp >= 100) {
    u.xp -= 100; u.level++; u.maxHp += 3; u.hp = Math.min(u.maxHp, u.hp + 6); u.atkBonus += 1;
    events.push({ type: 'levelup', unit: u });
    b.log.push(`${u.name} reaches level ${u.level}!`);
  }
}
export function checkEnd(b) {
  if (b.over) return b.over;
  const captain = b.units.find((u) => u.cls === 'captain');
  if (!captain.alive) b.over = 'defeat';
  else if (alive(b, 'player').length === 0) b.over = 'defeat';
  else if (b.map.id === 'keep' ? !b.units.find((u) => u.cls === 'warlord').alive : alive(b, 'enemy').length === 0) b.over = 'victory';
  if (b.over) b.log.push(b.over === 'victory' ? 'Victory! The banner still flies.' : 'Defeat. The banner falls.');
  return b.over;
}

export function doMove(b, u, tile) {
  u.x = tile.x; u.y = tile.y; u.moved = true;
}
export function doAttack(b, atk, def) {
  const events = [];
  const f = forecast(b, atk, def);
  strike(b, atk, def, events, 'attack');
  if (def.alive && f.counter) { // counterattack
    const cf = forecast(b, def, atk);
    const roll = b.rng.range(1, 100);
    if (roll > cf.hit) events.push({ type: 'miss', unit: atk, by: def, label: 'counter' });
    else {
      const crit = b.rng.range(1, 100) <= cf.crit;
      const dmg = crit ? cf.dmg * 3 : cf.dmg;
      atk.hp -= dmg;
      events.push({ type: 'hit', unit: atk, by: def, dmg, crit, label: 'counter' });
      if (atk.hp <= 0) kill(b, atk, def, events);
    }
  }
  if (atk.alive && def.alive && f.doubles) strike(b, atk, def, events, 'follow-up');
  if (atk.alive && def.alive) gainXp(b, atk, 10, events);
  atk.done = true;
  checkEnd(b);
  return events;
}
export function doHeal(b, u, target) {
  const amount = Math.min(cls(u).heal, target.maxHp - target.hp);
  target.hp += amount; b.stats.healed += amount; u.done = true;
  gainXp(b, u, 15, []);
  b.log.push(`${u.name} mends ${target.name} for ${amount}.`);
  return [{ type: 'heal', unit: target, by: u, dmg: amount }];
}
export function doWait(b, u) { u.done = true; return []; }

// ---- AI: one planner drives the enemy phase and the autopilot test. ----
// Score every (destination, target) pair: expected damage, kills, safety,
// terrain, and closing distance. Healers mend the most wounded ally in reach.
export function planUnit(b, u) {
  const tiles = [...reachable(b, u).values()];
  const foes = alive(b, u.side === 'player' ? 'enemy' : 'player');
  if (!foes.length) return { tile: tiles[0], action: 'wait' };
  if (cls(u).heal) {
    let best = null;
    for (const t of tiles) for (const ally of healTargetsFrom(b, u, t.x, t.y)) {
      const score = (ally.maxHp - ally.hp) * 3 - t.cost;
      if (!best || score > best.score) best = { tile: t, action: 'heal', target: ally, score };
    }
    if (best) return best;
  }
  let best = null;
  for (const t of tiles) {
    const terr = terrainAt(b, t.x, t.y);
    const safety = terr.def * 2 + terr.avoid / 10;
    for (const foe of targetsFrom(b, u, t.x, t.y)) {
      const ghost = { ...u, x: t.x, y: t.y };
      const f = forecast(b, ghost, foe, t.x, t.y);
      let score = f.dmg * (f.hit / 100) * 4 + (f.kill ? 60 : 0) + safety - t.cost * 0.5;
      if (f.counter) { score -= f.counter.dmg * (f.counter.hit / 100) * 3.5; if (f.counter.dmg >= u.hp) score -= 45; }
      if (foe.cls === 'captain') score += 12;
      if (foe.hp <= f.dmg) score += 20;
      if (!best || score > best.score) best = { tile: t, action: 'attack', target: foe, score };
    }
    // No target from here: value closing on the nearest foe (bosses hold ground).
    const nearest = Math.min(...foes.map((f) => manhattan(t, f)));
    const holdBonus = cls(u).boss ? (t.x === u.x && t.y === u.y ? 30 : 0) : 0;
    const score = -nearest * 3 + safety + holdBonus - t.cost * 0.3;
    if (!best || score > best.score) best = { tile: t, action: 'wait', score };
  }
  return best;
}
export function applyPlan(b, u, plan) {
  const path = plan.tile.path;
  doMove(b, u, plan.tile);
  let events = [];
  if (plan.action === 'attack' && plan.target.alive) events = doAttack(b, u, plan.target);
  else if (plan.action === 'heal' && plan.target.alive) events = doHeal(b, u, plan.target);
  else doWait(b, u);
  return { path, events };
}
export function startPhase(b, side) {
  b.phase = side;
  for (const u of alive(b, side)) { u.done = false; u.moved = false; }
  if (side === 'player') {
    b.turn++;
    for (const u of alive(b, 'player')) { // forts and villages mend their garrison
      const heal = terrainAt(b, u.x, u.y).heal;
      if (heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + heal); b.log.push(`${u.name} rests and recovers ${heal} HP.`); }
    }
  }
}
export function carryOver(b) {
  const carry = {};
  for (const u of b.units) if (u.side === 'player')
    carry[u.name] = { hp: u.alive ? Math.min(u.maxHp, u.hp + 10) : Math.ceil(u.maxHp / 2), level: u.level, xp: u.xp, atkBonus: u.atkBonus };
  return carry;
}
