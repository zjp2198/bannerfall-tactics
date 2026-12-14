// Bannerfall — Ashes of the Vale: classes, terrain and the three campaign maps.
// Terrain legend: . plain  F forest  H hill  ~ river  = bridge  T fort  V village  R road  M mountain
export const TERRAIN = {
  '.': { name: 'Plain',   cost: 1, def: 0, avoid: 0,  heal: 0 },
  R:   { name: 'Road',    cost: 1, def: 0, avoid: 0,  heal: 0 },
  F:   { name: 'Forest',  cost: 2, def: 1, avoid: 20, heal: 0 },
  H:   { name: 'Hill',    cost: 2, def: 1, avoid: 15, heal: 0, high: true },
  '~': { name: 'River',   cost: 99, def: 0, avoid: 0, heal: 0, water: true },
  '=': { name: 'Bridge',  cost: 1, def: 0, avoid: 0,  heal: 0 },
  T:   { name: 'Fort',    cost: 2, def: 2, avoid: 20, heal: 6 },
  V:   { name: 'Village', cost: 1, def: 1, avoid: 10, heal: 8 },
  M:   { name: 'Crag',    cost: 99, def: 0, avoid: 0,  heal: 0, rock: true },
};

// weapon: [minRange, maxRange]; hill extends maxRange by 1 for bow/magic.
export const CLASSES = {
  captain: { name: 'Captain',  hp: 34, atk: 12, def: 7, spd: 8,  mov: 5, hit: 90, crit: 10, weapon: [1, 1], kind: 'sword',  glyph: 'C', desc: 'Lord of the banner. If she falls, all is lost.' },
  knight:  { name: 'Knight',   hp: 38, atk: 11, def: 9, spd: 4,  mov: 4, hit: 85, crit: 5,  weapon: [1, 1], kind: 'sword',  glyph: 'K', desc: 'A wall of plate. Holds bridges and gates.' },
  spear:   { name: 'Spearman', hp: 30, atk: 11, def: 6, spd: 7,  mov: 5, hit: 88, crit: 8,  weapon: [1, 1], kind: 'spear',  glyph: 'S', desc: '+6 damage against mounted foes.' },
  archer:  { name: 'Archer',   hp: 25, atk: 11, def: 4, spd: 9,  mov: 5, hit: 92, crit: 15, weapon: [2, 3], kind: 'bow',    glyph: 'A', desc: 'Range 2–3. Hills extend her reach.' },
  mage:    { name: 'Pyromancer', hp: 23, atk: 14, def: 3, spd: 7, mov: 5, hit: 85, crit: 12, weapon: [1, 2], kind: 'magic', glyph: 'P', desc: 'Fire ignores half of armour. Splashes neighbours.' },
  cleric:  { name: 'Cleric',   hp: 24, atk: 4,  def: 4, spd: 8,  mov: 5, hit: 90, crit: 0,  weapon: [1, 2], kind: 'staff',  glyph: '✚', heal: 14, desc: 'Mends an ally for 14 HP at range 1–2.' },
  rider:   { name: 'Rider',    hp: 31, atk: 12, def: 6, spd: 10, mov: 7, hit: 87, crit: 10, weapon: [1, 1], kind: 'sword',  glyph: 'R', mounted: true, desc: 'Seven tiles of thunder. Beware spears.' },
  brigand: { name: 'Brigand',  hp: 24, atk: 9, def: 4, spd: 6,  mov: 5, hit: 80, crit: 8,  weapon: [1, 1], kind: 'axe',    glyph: 'B', desc: 'Ashen Vale raider.' },
  wolf:    { name: 'War-wolf', hp: 19, atk: 8,  def: 3, spd: 12, mov: 7, hit: 88, crit: 15, weapon: [1, 1], kind: 'fang',   glyph: 'W', desc: 'Fast, and it knows a wounded scent.' },
  darkbow: { name: 'Ash Archer', hp: 21, atk: 9, def: 3, spd: 8, mov: 5, hit: 88, crit: 12, weapon: [2, 3], kind: 'bow', glyph: 'a', desc: 'Shoots from the treeline.' },
  hexer:   { name: 'Hexer',    hp: 19, atk: 11, def: 2, spd: 6,  mov: 5, hit: 82, crit: 10, weapon: [1, 2], kind: 'magic',  glyph: 'H', desc: 'Cinder hexes that bite through plate.' },
  reaver:  { name: 'Reaver',   hp: 28, atk: 11, def: 5, spd: 9,  mov: 6, hit: 84, crit: 15, weapon: [1, 1], kind: 'axe',    glyph: 'r', mounted: true, desc: 'Mounted terror of the vale road.' },
  warlord: { name: 'Warlord Vex', hp: 42, atk: 13, def: 7, spd: 8, mov: 5, hit: 88, crit: 15, weapon: [1, 2], kind: 'axe', glyph: 'V', boss: true, desc: 'He burned the vale. End him.' },
};

const P = (cls, name, x, y) => ({ cls, name, x, y, side: 'player' });
const E = (cls, name, x, y) => ({ cls, name, x, y, side: 'enemy' });

export const MAPS = [
  {
    id: 'ford', title: 'Chapter I — The Ashen Ford', objective: 'Rout the raiders',
    brief: 'Raiders hold the ford. Cross the bridge, use the forest, keep Captain Mira standing.',
    grid: [
      '..FF..~~..F.',
      '.F....~~.FF.',
      '....HH~~....',
      '.V..HH==..F.',
      '....RRRRRRT.',
      '..F.R.~~..F.',
      '.FF...~~....',
      '....H.~~.V..',
      '..F...~~..F.',
    ],
    units: [
      P('captain', 'Mira', 1, 4), P('knight', 'Bram', 2, 3), P('spear', 'Tomas', 2, 5),
      P('archer', 'Wren', 0, 3), P('mage', 'Sef', 0, 5), P('cleric', 'Odile', 1, 6),
      E('brigand', 'Raider', 8, 2), E('brigand', 'Raider', 9, 4), E('brigand', 'Raider', 8, 6),
      E('wolf', 'War-wolf', 10, 3), E('darkbow', 'Ash Archer', 10, 1), E('brigand', 'Raider', 10, 6),
      E('hexer', 'Hexer', 11, 4),
    ],
  },
  {
    id: 'village', title: 'Chapter II — Embers of Hallowmere', objective: 'Defend the village — rout the war-band',
    brief: 'The village still stands. Forts and rooftops mend wounds; wolves hunt the weak.',
    grid: [
      'F..H....F...',
      '..F..VV..H..',
      '....VTTV....',
      '.H..V..V..F.',
      '...RRRRRR...',
      '.F.R....R.H.',
      '....F..F....',
      '..H......F..',
      'F....MM...F.',
    ],
    units: [
      P('captain', 'Mira', 5, 4), P('knight', 'Bram', 4, 3), P('rider', 'Juno', 3, 4),
      P('archer', 'Wren', 6, 3), P('mage', 'Sef', 6, 5), P('cleric', 'Odile', 5, 5), P('spear', 'Tomas', 4, 5),
      E('wolf', 'War-wolf', 1, 1), E('wolf', 'War-wolf', 10, 1), E('brigand', 'Raider', 0, 4),
      E('reaver', 'Reaver', 11, 4), E('darkbow', 'Ash Archer', 2, 7), E('hexer', 'Hexer', 9, 7),
      E('brigand', 'Raider', 4, 8), E('brigand', 'Raider', 6, 0), E('darkbow', 'Ash Archer', 9, 0),
    ],
  },
  {
    id: 'keep', title: 'Chapter III — The Bannerfall Keep', objective: 'Defeat Warlord Vex',
    brief: 'Vex waits on his fort with hexers at his back. Break the line, then break him.',
    grid: [
      'MM..F..F..MM',
      'M...HHH...M.',
      '..F..T...F..',
      '....F...F...',
      '.H..RRRRR.H.',
      '...F.R.R.F..',
      '..F..R.R..F.',
      '.V...R.R...V',
      '....F...F...',
    ],
    units: [
      P('captain', 'Mira', 5, 8), P('knight', 'Bram', 4, 7), P('rider', 'Juno', 7, 7),
      P('archer', 'Wren', 3, 8), P('mage', 'Sef', 8, 8), P('cleric', 'Odile', 6, 8), P('spear', 'Tomas', 5, 7),
      E('warlord', 'Vex', 5, 2), E('hexer', 'Hexer', 4, 1), E('hexer', 'Hexer', 7, 1),
      E('brigand', 'Guard', 4, 3), E('brigand', 'Guard', 7, 3), E('darkbow', 'Ash Archer', 2, 2),
      E('darkbow', 'Ash Archer', 9, 2), E('reaver', 'Reaver', 1, 5), E('reaver', 'Reaver', 10, 5),
      E('wolf', 'War-wolf', 5, 4),
    ],
  },
];
export const COLS = 12, ROWS = 9;
