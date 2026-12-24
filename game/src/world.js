// world.js — Auralis world generation: biomes, landmarks, NPCs, quests.
// Pure data + deterministic generation (seeded), shared by the browser game
// and by main.ts's headless simulation. No DOM, no assets.

export const WORLD_W = 4800;
export const WORLD_H = 3600;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Biome by position: snow north, coast south, forest west, desert east,
// village plains in the middle. Soft bands via a wobble so borders feel organic.
export function biomeAt(x, y) {
  const wob = Math.sin(x * 0.0016) * 140 + Math.cos(y * 0.0021) * 110;
  if (y < 620 + wob * 0.4) return 'snow';
  if (y > 3050 + wob * 0.5) return 'coast';
  if (x < 1350 + wob) return 'forest';
  if (x > 3450 + wob) return 'desert';
  return 'plains';
}

export const BIOME_NAMES = {
  forest: 'Whisperwood Forest',
  plains: 'Emberfall Plains',
  desert: 'Suncracked Desert',
  snow: 'Frostveil Peaks',
  coast: 'Gullcry Coast',
};

export const VILLAGE = { x: 2400, y: 1900, r: 430 };

export const LANDMARKS = [
  { id: 'elder-house', name: "Elder Mira's House", x: 2400, y: 1760, kind: 'house-big' },
  { id: 'well', name: 'Village Well', x: 2400, y: 1980, kind: 'well' },
  { id: 'windmill', name: 'Old Windmill', x: 1980, y: 1520, kind: 'windmill' },
  { id: 'shrine-forest', name: 'Sun Shrine', x: 620, y: 1500, kind: 'shrine' },
  { id: 'ruins', name: 'Sunken Ruins', x: 4150, y: 2050, kind: 'ruins' },
  { id: 'shrine-snow', name: 'Frost Shrine', x: 2500, y: 330, kind: 'shrine-ice' },
  { id: 'lighthouse', name: 'Gullcry Lighthouse', x: 3350, y: 3150, kind: 'lighthouse' },
  { id: 'tower', name: 'Watchtower', x: 3050, y: 1250, kind: 'tower' },
  { id: 'oasis', name: 'Mirage Oasis', x: 3950, y: 1450, kind: 'oasis' },
  { id: 'dock', name: 'Fishing Dock', x: 2050, y: 3220, kind: 'dock' },
];

export const HOUSES = [
  { x: 2180, y: 1820, c: '#b5542d' }, { x: 2620, y: 1840, c: '#7a5c3e' },
  { x: 2240, y: 2080, c: '#8c6a4a' }, { x: 2580, y: 2100, c: '#a03d2e' },
  { x: 2400, y: 2220, c: '#6b7f4e' }, { x: 2050, y: 1960, c: '#96613a' },
  { x: 2750, y: 1970, c: '#7d4a63' },
];

export const NPC_DEFS = [
  { id: 'mira', name: 'Elder Mira', x: 2400, y: 1880, color: '#8e44ad', hat: '#f1c40f',
    lines: ['The five relics kept Auralis in balance… until the dimming came.',
            'Help us, wanderer. The quest marker will guide you.'] },
  { id: 'tomas', name: 'Tomas the Smith', x: 2560, y: 1940, color: '#c0392b', hat: '#555',
    lines: ['Fine blade you carry. Press SPACE to swing it, SHIFT to sprint.',
            'Scorpions in the desert hate being bonked. Trust me.'] },
  { id: 'wren', name: 'Wren', x: 2280, y: 2020, color: '#27ae60', hat: '#e67e22',
    lines: ['I hid three Sun Shards in Whisperwood. Or… the forest did.',
            'Press M for the world map. The gold star is your quest!'] },
  { id: 'bardo', name: 'Bardo', x: 2050, y: 3150, color: '#2980b9', hat: '#ecf0f1',
    lines: ['Fish are biting, crabs are pinching. A normal day on Gullcry Coast.',
            'At night the fireflies come out in the forest. Beautiful, that.'] },
  { id: 'sella', name: 'Sella', x: 3950, y: 1520, color: '#d35400', hat: '#f39c12',
    lines: ['The oasis is real, I swear. The ruins east of here? Also real.',
            'Drink water, swing sword, repeat. Desert wisdom.'] },
  { id: 'fenn', name: 'Fenn', x: 2380, y: 520, color: '#16a085', hat: '#ecf0f1',
    lines: ['The Frost Guardian guards the shrine. Big fellow. Cold heart.',
            'Level up before you fight him. Potions help — press Q.'] },
];

// Quest chain. Each stage: objective text + target for the map marker.
export const QUESTS = [
  { id: 'talk-mira', title: 'The Dimming', text: 'Speak with Elder Mira in Emberfall Village', x: 2400, y: 1880, need: 1 },
  { id: 'shards', title: 'Shards of the Sun', text: 'Collect Sun Shards in Whisperwood Forest', x: 620, y: 1500, need: 3 },
  { id: 'scorpions', title: 'Sting Operation', text: 'Defeat Dune Scorpions in the Suncracked Desert', x: 4150, y: 2050, need: 3 },
  { id: 'guardian', title: 'Heart of Frost', text: 'Defeat the Frost Guardian at the Frost Shrine', x: 2500, y: 330, need: 1 },
  { id: 'return', title: 'Dawn Restored', text: 'Return to Elder Mira', x: 2400, y: 1880, need: 1 },
];

export const ENEMY_TYPES = {
  slime:    { name: 'Moss Slime',     hp: 30,  dmg: 6,  speed: 78,  xp: 18, color: '#58b368', r: 20, biome: 'forest' },
  wolf:     { name: 'Dusk Wolf',      hp: 45,  dmg: 10, speed: 132, xp: 30, color: '#6e7b8b', r: 20, biome: 'plains' },
  scorpion: { name: 'Dune Scorpion',  hp: 55,  dmg: 12, speed: 104, xp: 42, color: '#c97b2d', r: 22, biome: 'desert' },
  wraith:   { name: 'Frost Wraith',   hp: 60,  dmg: 14, speed: 96,  xp: 55, color: '#a8d8ea', r: 20, biome: 'snow' },
  crab:     { name: 'Pinch Crab',     hp: 38,  dmg: 8,  speed: 88,  xp: 24, color: '#e05252', r: 20, biome: 'coast' },
  guardian: { name: 'Frost Guardian', hp: 540, dmg: 24, speed: 88,  xp: 320, color: '#7fb3d5', r: 42, biome: 'snow' },
};

// Deterministic decoration scatter. Returns props the renderer draws and the
// collision test treats as solid (trees/rocks/houses/landmarks).
export function generateWorld(seed = 20261224) {
  const rnd = mulberry32(seed);
  const props = [];
  const kinds = {
    forest: ['tree', 'tree', 'tree', 'pine', 'rock', 'flower', 'bush', 'mushroom'],
    plains: ['tree', 'flower', 'flower', 'bush', 'rock', 'grass', 'grass'],
    desert: ['cactus', 'cactus', 'cactus', 'rock', 'rock', 'bones', 'dune-grass', 'dune-grass'],
    snow: ['pine-snow', 'pine-snow', 'rock-snow', 'ice'],
    coast: ['palm', 'rock', 'shell', 'grass'],
  };
  for (let i = 0; i < 2600; i++) {
    const x = 60 + rnd() * (WORLD_W - 120);
    const y = 60 + rnd() * (WORLD_H - 120);
    const b = biomeAt(x, y);
    if (b === 'coast' && y > 3320) continue; // open water
    const dv = Math.hypot(x - VILLAGE.x, y - VILLAGE.y);
    if (dv < VILLAGE.r * 0.72 && rnd() < 0.85) continue; // keep village clear
    const list = kinds[b];
    const kind = list[Math.floor(rnd() * list.length)];
    props.push({ kind, x, y, s: 0.75 + rnd() * 0.7, v: rnd() });
  }
  props.sort((a, b) => a.y - b.y);

  // Sun Shards for quest 2, spread through the forest.
  const shards = [
    { x: 620, y: 1440 }, { x: 380, y: 1980 }, { x: 980, y: 1080 },
  ].map((p, i) => ({ id: 'shard' + i, kind: 'shard', ...p, taken: false }));

  // Ambient pickups: coins, hearts, potions, gems.
  const pickups = [];
  const pk = ['coin', 'coin', 'coin', 'heart', 'potion', 'gem'];
  for (let i = 0; i < 90; i++) {
    const x = 120 + rnd() * (WORLD_W - 240);
    const y = 120 + rnd() * (WORLD_H - 420);
    pickups.push({ id: 'pk' + i, kind: pk[Math.floor(rnd() * pk.length)], x, y, taken: false });
  }

  // Enemy spawns per biome (guardian placed at the Frost Shrine).
  const spawns = [];
  const counts = { slime: 14, wolf: 12, scorpion: 14, wraith: 12, crab: 10 };
  for (const [type, n] of Object.entries(counts)) {
    let placed = 0, guard = 0;
    while (placed < n && guard++ < 4000) {
      const x = 140 + rnd() * (WORLD_W - 280);
      const y = 140 + rnd() * (WORLD_H - 560);
      if (biomeAt(x, y) !== ENEMY_TYPES[type].biome) continue;
      if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < 560) continue;
      spawns.push({ type, x, y });
      placed++;
    }
  }
  spawns.push({ type: 'guardian', x: 2500, y: 470 });
  // Guarantee quest scorpions near the ruins.
  spawns.push({ type: 'scorpion', x: 4050, y: 1960 });
  spawns.push({ type: 'scorpion', x: 4250, y: 2140 });
  spawns.push({ type: 'scorpion', x: 4100, y: 2200 });

  return { props, shards, pickups, spawns };
}

export const SOLID_KINDS = new Set(['tree', 'pine', 'pine-snow', 'cactus', 'palm', 'rock', 'rock-snow']);
