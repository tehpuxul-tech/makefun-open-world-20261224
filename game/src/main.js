// main.js — Auralis: The Five Relics. Open-world action RPG in Canvas 2D.
// Explore 5 biomes, follow the quest chain, fight monsters, level up,
// talk to villagers, watch day turn to night and weather roll in.
import {
  WORLD_W, WORLD_H, VILLAGE, NPC_DEFS, QUESTS, ENEMY_TYPES,
  generateWorld, biomeAt, SOLID_KINDS, mulberry32,
} from './world.js';
import {
  drawScene, drawHUD, drawWorldMap, drawDialogue, drawTitle, drawHelp, drawEnd,
} from './render.js';
import { initAudio, sfx, startMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261224;
const shot = params.get('shot');

const SAVE_KEY = 'auralis-save-v1';

function freshState() {
  const world = generateWorld(seed);
  return {
    mode: 'title',
    time: 0,
    dayT: 0.30, // morning
    weather: 'clear',
    weatherT: 50,
    weatherDrops: [],
    world,
    player: {
      x: VILLAGE.x, y: VILLAGE.y + 130, dir: 1, walk: 0,
      hp: 100, maxhp: 100, stam: 100, xp: 0, xpNext: 60, level: 1,
      coins: 12, potions: 2, gems: 0,
      atkT: 0, atkCd: 0, hurtT: 0, invulnT: 0,
    },
    npcs: NPC_DEFS.map((d) => ({ ...d, homeX: d.x, homeY: d.y, dir: 1, walk: 0, wanderT: Math.random() * 4, tx: d.x, ty: d.y })),
    enemies: world.spawns.map((sp, i) => makeEnemy(sp.type, sp.x, sp.y, i)),
    questIdx: 0,
    questCount: 0,
    dialogue: null,
    nearNpc: null,
    toast: '', toastT: 0,
    banner: '', bannerSub: '', bannerT: 0,
    particles: [],
    floaters: [],
    cam: { x: VILLAGE.x - W / 2, y: VILLAGE.y - H / 2 },
    stats: { kills: 0, playSeconds: 0, talked: 0 },
    titleSel: 0,
    titleOpts: [],
    hasSave: !!localStorage.getItem(SAVE_KEY),
    shake: 0,
  };
}

function makeEnemy(type, x, y, i) {
  const d = ENEMY_TYPES[type];
  return {
    type, x, y, homeX: x, homeY: y,
    hp: d.hp, maxhp: d.hp, dmg: d.dmg, speed: d.speed, xp: d.xp, r: d.r,
    dir: 1, hurtT: 0, atkCd: 0, seed: i * 1.37, wanderT: (i % 5), tx: x, ty: y,
    respawnT: 0, aggro: false,
  };
}

let S = freshState();
const keys = {};
let touchVec = { x: 0, y: 0 };

function toast(msg) { S.toast = msg; S.toastT = 3.2; }
function banner(main, sub = '') { S.banner = main; S.bannerSub = sub; S.bannerT = 3.4; }
function floater(x, y, text, color = '#ffe97a') {
  S.floaters.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
}
function burst(x, y, color, n = 14, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    S.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2.5 + Math.random() * 3.5, color, life: 0.55 + Math.random() * 0.4, maxLife: 0.9,
    });
  }
}

function saveGame() {
  try {
    const pl = S.player;
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: pl.x, y: pl.y, hp: pl.hp, maxhp: pl.maxhp, level: pl.level,
      xp: pl.xp, xpNext: pl.xpNext, coins: pl.coins, potions: pl.potions, gems: pl.gems,
      questIdx: S.questIdx, questCount: S.questCount, dayT: S.dayT, stats: S.stats,
      shardsTaken: S.world.shards.map((s) => s.taken),
    }));
    S.hasSave = true;
  } catch { /* storage unavailable: play on without saving */ }
}
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d) return false;
    Object.assign(S.player, {
      x: d.x, y: d.y, hp: d.hp, maxhp: d.maxhp, level: d.level, xp: d.xp,
      xpNext: d.xpNext, coins: d.coins, potions: d.potions, gems: d.gems,
    });
    S.questIdx = d.questIdx; S.questCount = d.questCount;
    S.dayT = d.dayT ?? S.dayT; S.stats = d.stats ?? S.stats;
    (d.shardsTaken || []).forEach((t, i) => { if (S.world.shards[i]) S.world.shards[i].taken = t; });
    return true;
  } catch { return false; }
}

function gainXp(n) {
  const pl = S.player;
  pl.xp += n;
  while (pl.xp >= pl.xpNext) {
    pl.xp -= pl.xpNext;
    pl.level++;
    pl.xpNext = Math.round(pl.xpNext * 1.45);
    pl.maxhp += 16;
    pl.hp = Math.min(pl.maxhp, pl.hp + 45);
    banner('LEVEL UP!', 'You are now level ' + pl.level);
    sfx.levelup();
    burst(pl.x, pl.y - 50, '#ffe97a', 30, 220);
  }
}

function advanceQuest() {
  const done = QUESTS[S.questIdx];
  S.questIdx++;
  S.questCount = 0;
  sfx.quest();
  if (S.questIdx < QUESTS.length) {
    banner('QUEST COMPLETE', 'Next: ' + QUESTS[S.questIdx].title);
    toast('New quest: ' + QUESTS[S.questIdx].text);
  }
  gainXp(40);
  saveGame();
  return done;
}

function questProgress(kind) {
  if (S.questIdx >= QUESTS.length) return;
  const q = QUESTS[S.questIdx];
  const matches =
    (q.id === 'shards' && kind === 'shard') ||
    (q.id === 'scorpions' && kind === 'scorpion') ||
    (q.id === 'guardian' && kind === 'guardian');
  if (!matches) return;
  S.questCount++;
  if (S.questCount >= q.need) advanceQuest();
  else toast(`${q.title}: ${S.questCount}/${q.need}`);
}

function talkTo(npc) {
  initAudio();
  sfx.talk();
  S.stats.talked++;
  const q = QUESTS[S.questIdx];
  let lines = npc.lines;
  if (npc.id === 'mira') {
    if (q && q.id === 'talk-mira') {
      lines = [
        'You came! The dimming stole the light from our five relics.',
        'First, gather the 3 Sun Shards scattered in Whisperwood, west of here.',
        'Follow the gold star. And take these potions — press Q to heal.',
      ];
      S.player.potions += 2;
      S.dialogue = { name: npc.name, color: npc.color, hat: npc.hat, lines, idx: 0, onDone: () => advanceQuest() };
      S.mode = 'dialogue';
      return;
    }
    if (q && q.id === 'return') {
      lines = [
        'The Frost Guardian has fallen… I can feel the dawn returning!',
        'Auralis is safe because of you, hero. Thank you, thank you!',
      ];
      S.dialogue = { name: npc.name, color: npc.color, hat: npc.hat, lines, idx: 0, onDone: () => {
        advanceQuest();
        S.mode = 'win';
        sfx.victory();
        burst(S.player.x, S.player.y - 60, '#f6c453', 60, 300);
        saveGame();
      } };
      S.mode = 'dialogue';
      return;
    }
    if (S.questIdx >= QUESTS.length) lines = ['The dawn is ours again. Explore freely, hero of Auralis!'];
    else if (q) lines = ['Your path leads onward: ' + q.text + '.', 'The gold star on your map will guide you.'];
  }
  S.dialogue = { name: npc.name, color: npc.color, hat: npc.hat, lines, idx: 0, onDone: null };
  S.mode = 'dialogue';
}

function collide(x, y, r) {
  // world bounds + sea
  if (x < 50 + r || x > WORLD_W - 50 - r || y < 60 + r || y > 3340) return true;
  for (const p of S.world.props) {
    if (!SOLID_KINDS.has(p.kind)) continue;
    const dx = p.x - x, dy = p.y - y;
    if (dx * dx + dy * dy < (r + 13 * p.s) ** 2 && Math.abs(dy) < 30) return true;
  }
  return false;
}

function attack() {
  const pl = S.player;
  if (pl.atkCd > 0 || S.mode !== 'play') return;
  pl.atkT = 0.22;
  pl.atkCd = 0.36;
  sfx.swing();
  const dmg = 16 + pl.level * 5;
  for (const e of S.enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - pl.x, dy = e.y - pl.y;
    const dist = Math.hypot(dx, dy);
    const reach = 96 + e.r;
    if (dist < reach && (Math.sign(dx) === pl.dir || dist < 46)) {
      e.hp -= dmg;
      e.hurtT = 0.22;
      e.aggro = true;
      e.x += (dx / (dist || 1)) * 26;
      e.y += (dy / (dist || 1)) * 14;
      floater(e.x, e.y - 70, '-' + dmg, '#ffd166');
      burst(e.x, e.y - 30, '#ffd166', 8, 150);
      sfx.hit();
      if (e.hp <= 0) killEnemy(e);
    }
  }
}

function killEnemy(e) {
  S.stats.kills++;
  burst(e.x, e.y - 30, e.type === 'guardian' ? '#aee6ff' : '#c8e6c9', e.type === 'guardian' ? 70 : 24, 240);
  floater(e.x, e.y - 84, '+' + e.xp + ' XP', '#b388eb');
  gainXp(e.xp);
  const coins = e.type === 'guardian' ? 120 : 3 + Math.floor(Math.random() * 9);
  S.player.coins += coins;
  floater(e.x, e.y - 58, '+' + coins + ' coins', '#f6c453');
  if (Math.random() < 0.22) {
    S.world.pickups.push({ id: 'drop' + Date.now() + Math.random(), kind: Math.random() < 0.5 ? 'heart' : 'potion', x: e.x, y: e.y + 16, taken: false });
  }
  if (e.type === 'guardian') {
    banner('GUARDIAN DEFEATED!', 'Return to Elder Mira');
    S.shake = 14;
    questProgress('guardian');
  } else {
    questProgress(e.type);
  }
  e.respawnT = e.type === 'guardian' ? Infinity : 26;
  saveGame();
}

function hurtPlayer(dmg, fromX) {
  const pl = S.player;
  if (pl.invulnT > 0 || S.mode !== 'play') return;
  pl.hp -= dmg;
  pl.hurtT = 0.35;
  pl.invulnT = 0.65;
  pl.x += (pl.x < fromX ? -1 : 1) * 22;
  S.shake = Math.max(S.shake, 7);
  floater(pl.x, pl.y - 92, '-' + dmg, '#ff9a9a');
  sfx.hurt();
  if (pl.hp <= 0) {
    pl.hp = 0;
    S.mode = 'dead';
    sfx.death();
  }
}

function drinkPotion() {
  const pl = S.player;
  if (S.mode !== 'play') return;
  if (pl.potions <= 0) { toast('No potions left! Find or earn more.'); return; }
  if (pl.hp >= pl.maxhp) { toast('Health is already full.'); return; }
  pl.potions--;
  pl.hp = Math.min(pl.maxhp, pl.hp + 55);
  floater(pl.x, pl.y - 92, '+55 HP', '#8be28b');
  burst(pl.x, pl.y - 44, '#8be28b', 16, 130);
  sfx.pickup();
}

function updateWeather(dt) {
  S.weatherT -= dt;
  if (S.weatherT <= 0) {
    S.weatherT = 42 + Math.random() * 45;
    const b = biomeAt(S.player.x, S.player.y);
    const roll = Math.random();
    if (b === 'snow') S.weather = roll < 0.55 ? 'snow' : 'clear';
    else if (b === 'desert') S.weather = roll < 0.4 ? 'sand' : 'clear';
    else S.weather = roll < 0.38 ? 'rain' : 'clear';
    if (S.weather !== 'clear') toast({ rain: 'Rain rolls over Auralis…', snow: 'Snow begins to fall…', sand: 'A sandstorm rises!' }[S.weather]);
  }
  // keep biome-appropriate weather when travelling
  const b = biomeAt(S.player.x, S.player.y);
  if (S.weather === 'snow' && b !== 'snow') S.weather = 'clear';
  if (S.weather === 'sand' && b !== 'desert') S.weather = 'clear';
  const want = S.weather === 'clear' ? 0 : 150;
  while (S.weatherDrops.length < want) {
    S.weatherDrops.push({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + Math.random() * 2.6, seed: Math.random() * 9 });
  }
  S.weatherDrops.length = Math.min(S.weatherDrops.length, want);
  for (const d of S.weatherDrops) {
    if (S.weather === 'rain') { d.y += 620 * dt; d.x -= 130 * dt; }
    else if (S.weather === 'snow') { d.y += 85 * dt; d.x += Math.sin(S.time * 1.6 + d.seed) * 26 * dt; }
    else { d.x += 520 * dt; d.y += 40 * dt; }
    if (d.y > H + 12) { d.y = -12; d.x = Math.random() * W; }
    if (d.x > W + 30) { d.x = -30; d.y = Math.random() * H; }
    if (d.x < -30) d.x = W + 20;
  }
}

function step(dt, input = null) {
  S.time += dt;
  const pl = S.player;

  if (S.toastT > 0) S.toastT -= dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 30);

  for (const p of S.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const f of S.floaters) { f.life -= dt; f.y -= 42 * dt; }
  S.floaters = S.floaters.filter((f) => f.life > 0);

  // ambient world always breathes (title backdrop too)
  for (const n of S.npcs) {
    n.wanderT -= dt;
    if (n.wanderT <= 0) {
      n.wanderT = 2.5 + Math.random() * 4;
      n.tx = n.homeX + (Math.random() - 0.5) * 260;
      n.ty = n.homeY + (Math.random() - 0.5) * 170;
    }
    const dx = n.tx - n.x, dy = n.ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      n.x += (dx / d) * 46 * dt; n.y += (dy / d) * 46 * dt;
      n.dir = dx >= 0 ? 1 : -1; n.walk += dt * 7;
    }
  }

  if (S.mode !== 'play') { updateCamera(dt); return; }

  S.stats.playSeconds += dt;
  S.dayT = (S.dayT + dt / 300) % 1; // full day = 5 minutes
  updateWeather(dt);

  // --- player movement
  let mx = 0, my = 0;
  if (input) { mx = input.x || 0; my = input.y || 0; }
  else {
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    mx += touchVec.x; my += touchVec.y;
  }
  const sprint = input ? !!input.sprint : (keys['shift'] && pl.stam > 1);
  const len = Math.hypot(mx, my);
  if (len > 0.01) {
    mx /= Math.max(1, len); my /= Math.max(1, len);
    const speed = sprint ? 368 : 238;
    const nx = pl.x + mx * speed * dt;
    const ny = pl.y + my * speed * dt;
    if (!collide(nx, pl.y, 18)) pl.x = nx;
    if (!collide(pl.x, ny, 18)) pl.y = ny;
    if (mx !== 0) pl.dir = mx > 0 ? 1 : -1;
    pl.walk += dt * (sprint ? 13 : 9.5);
    if (sprint) pl.stam = Math.max(0, pl.stam - 30 * dt);
  } else {
    pl.stam = Math.min(100, pl.stam + 20 * dt);
  }
  if (!sprint) pl.stam = Math.min(100, pl.stam + 13 * dt);
  pl.atkT = Math.max(0, pl.atkT - dt);
  pl.atkCd = Math.max(0, pl.atkCd - dt);
  pl.hurtT = Math.max(0, pl.hurtT - dt);
  pl.invulnT = Math.max(0, pl.invulnT - dt);
  if (input && input.attack) attack();

  // --- pickups
  for (const p of S.world.pickups) {
    if (p.taken) continue;
    if (Math.hypot(p.x - pl.x, p.y - pl.y) < 42) {
      p.taken = true;
      if (p.kind === 'coin') { pl.coins += 5; floater(pl.x, pl.y - 88, '+5 coins', '#f6c453'); sfx.coin(); }
      if (p.kind === 'heart') { pl.hp = Math.min(pl.maxhp, pl.hp + 30); floater(pl.x, pl.y - 88, '+30 HP', '#8be28b'); sfx.pickup(); }
      if (p.kind === 'potion') { pl.potions++; floater(pl.x, pl.y - 88, '+1 potion [Q]', '#ff9a9a'); sfx.pickup(); }
      if (p.kind === 'gem') { pl.gems++; pl.coins += 25; floater(pl.x, pl.y - 88, 'Gem! +25 coins', '#48c9b0'); sfx.shard(); }
      burst(p.x, p.y - 16, '#ffe97a', 10, 120);
    }
  }
  for (const sh of S.world.shards) {
    if (sh.taken) continue;
    if (Math.hypot(sh.x - pl.x, sh.y - pl.y) < 52) {
      sh.taken = true;
      sfx.shard();
      banner('SUN SHARD FOUND!', 'Its warmth pushes back the dimming');
      burst(sh.x, sh.y - 30, '#f6c453', 36, 240);
      gainXp(35);
      questProgress('shard');
      saveGame();
    }
  }

  // --- enemies
  for (const e of S.enemies) {
    if (e.hp <= 0) {
      if (e.respawnT !== Infinity) {
        e.respawnT -= dt;
        if (e.respawnT <= 0 && Math.hypot(e.homeX - pl.x, e.homeY - pl.y) > 700) {
          e.hp = e.maxhp; e.x = e.homeX; e.y = e.homeY; e.aggro = false;
        }
      }
      continue;
    }
    e.hurtT = Math.max(0, e.hurtT - dt);
    e.atkCd = Math.max(0, e.atkCd - dt);
    const dx = pl.x - e.x, dy = pl.y - e.y;
    const dist = Math.hypot(dx, dy);
    const aggroRange = e.type === 'guardian' ? 460 : 300;
    if (dist < aggroRange) e.aggro = true;
    if (dist > 620) e.aggro = false;
    let tx, ty, spd;
    if (e.aggro) { tx = pl.x; ty = pl.y; spd = e.speed; }
    else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = 2 + Math.random() * 3.5;
        e.tx = e.homeX + (Math.random() - 0.5) * 340;
        e.ty = e.homeY + (Math.random() - 0.5) * 260;
      }
      tx = e.tx; ty = e.ty; spd = e.speed * 0.32;
    }
    const ddx = tx - e.x, ddy = ty - e.y;
    const dd = Math.hypot(ddx, ddy);
    const stopAt = e.aggro ? e.r + 30 : 10;
    if (dd > stopAt) {
      e.x += (ddx / dd) * spd * dt;
      e.y += (ddy / dd) * spd * dt;
      e.dir = ddx >= 0 ? 1 : -1;
    }
    e.x = Math.max(60, Math.min(WORLD_W - 60, e.x));
    e.y = Math.max(70, Math.min(3320, e.y));
    if (e.aggro && dist < e.r + 44 && e.atkCd <= 0) {
      e.atkCd = e.type === 'guardian' ? 1.15 : 0.95;
      hurtPlayer(e.dmg, e.x);
      if (e.type === 'guardian') S.shake = Math.max(S.shake, 9);
    }
  }

  // --- nearest NPC
  S.nearNpc = null;
  let best = 96;
  for (const n of S.npcs) {
    const d = Math.hypot(n.x - pl.x, n.y - pl.y);
    if (d < best) { best = d; S.nearNpc = n; }
  }

  updateCamera(dt);
}

function updateCamera(dt) {
  const pl = S.player;
  const tx = Math.max(0, Math.min(WORLD_W - W, pl.x - W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - H, pl.y - H / 2));
  const k = Math.min(1, dt * 5.5);
  S.cam.x += (tx - S.cam.x) * k;
  S.cam.y += (ty - S.cam.y) * k;
}

function startGame(continueSave) {
  initAudio();
  startMusic(() => biomeAt(S.player.x, S.player.y));
  if (continueSave && loadGame()) {
    toast('Welcome back to Auralis!');
  } else if (!continueSave) {
    const keepSave = S.hasSave;
    S = freshState();
    S.hasSave = keepSave;
    localStorage.removeItem(SAVE_KEY);
    S.hasSave = false;
    toast('Speak with Elder Mira — follow the gold star!');
  }
  S.mode = 'play';
  S.cam.x = Math.max(0, Math.min(WORLD_W - W, S.player.x - W / 2));
  S.cam.y = Math.max(0, Math.min(WORLD_H - H, S.player.y - H / 2));
  saveGame();
}

function respawn() {
  const pl = S.player;
  pl.x = VILLAGE.x; pl.y = VILLAGE.y + 130;
  pl.hp = pl.maxhp; pl.stam = 100;
  pl.coins = Math.max(0, pl.coins - 10);
  S.mode = 'play';
  toast('You wake in Emberfall Village. (-10 coins)');
  saveGame();
}

// ---------- input ----------
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  initAudio();

  if (S.mode === 'title') {
    const opts = S.titleOpts.length ? S.titleOpts : (S.hasSave ? ['Continue Adventure', 'New Adventure', 'How to Play'] : ['Begin Adventure', 'How to Play']);
    if (k === 'arrowup' || k === 'w') S.titleSel = (S.titleSel + opts.length - 1) % opts.length;
    if (k === 'arrowdown' || k === 's') S.titleSel = (S.titleSel + 1) % opts.length;
    if (k === 'enter' || k === ' ') {
      const choice = opts[S.titleSel];
      if (choice === 'How to Play') S.mode = 'help-title';
      else startGame(choice === 'Continue Adventure');
    }
    return;
  }
  if (S.mode === 'help-title' || S.mode === 'help') {
    if (k === 'escape' || k === 'h' || k === 'enter') S.mode = S.mode === 'help-title' ? 'title' : 'play';
    return;
  }
  if (S.mode === 'dialogue') {
    if (k === 'e' || k === 'enter' || k === ' ') {
      const d = S.dialogue;
      if (d.idx < d.lines.length - 1) { d.idx++; sfx.talk(); }
      else {
        const done = d.onDone;
        S.dialogue = null;
        S.mode = 'play';
        if (done) done();
      }
    }
    return;
  }
  if (S.mode === 'map') {
    if (k === 'm' || k === 'escape') S.mode = 'play';
    return;
  }
  if (S.mode === 'dead') {
    if (k === 'enter' || k === ' ') respawn();
    return;
  }
  if (S.mode === 'win') {
    if (k === 'enter' || k === ' ') { S.mode = 'play'; toast('Free roam: explore all of Auralis!'); }
    return;
  }
  // play mode
  if (k === ' ' || k === 'j') attack();
  if (k === 'e' && S.nearNpc) talkTo(S.nearNpc);
  if (k === 'q') drinkPotion();
  if (k === 'm') S.mode = 'map';
  if (k === 'h') S.mode = 'help';
  if (k === 'escape') S.mode = 'help';
});
window.addEventListener('keyup', (ev) => { keys[ev.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', () => initAudio());

// touch buttons (shown by CSS on coarse pointers)
for (const btn of document.querySelectorAll('[data-touch]')) {
  const action = btn.dataset.touch;
  const press = (on) => {
    initAudio();
    if (action === 'left') touchVec.x = on ? -1 : 0;
    if (action === 'right') touchVec.x = on ? 1 : 0;
    if (action === 'up') touchVec.y = on ? -1 : 0;
    if (action === 'down') touchVec.y = on ? 1 : 0;
    if (on && action === 'attack') attack();
    if (on && action === 'talk' && S.nearNpc && S.mode === 'play') talkTo(S.nearNpc);
    if (on && action === 'potion') drinkPotion();
    if (on && action === 'map') S.mode = S.mode === 'map' ? 'play' : 'map';
    if (on && action === 'confirm') {
      if (S.mode === 'title') startGame(S.hasSave);
      else if (S.mode === 'dead') respawn();
      else if (S.mode === 'win') S.mode = 'play';
      else if (S.mode === 'dialogue') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'e' }));
    }
  };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(true); });
  btn.addEventListener('pointerup', () => press(false));
  btn.addEventListener('pointerleave', () => press(false));
}

// ---------- staged screenshot scenes ----------
function stageShot(name) {
  const pl = S.player;
  const place = (x, y) => {
    pl.x = x; pl.y = y;
    S.cam.x = Math.max(0, Math.min(WORLD_W - W, x - W / 2));
    S.cam.y = Math.max(0, Math.min(WORLD_H - H, y - H / 2));
  };
  if (name === 'title') {
    S.mode = 'title'; S.dayT = 0.34; place(VILLAGE.x, VILLAGE.y + 150);
  } else if (name === 'village') {
    S.mode = 'play'; S.dayT = 0.36; pl.level = 3; pl.hp = 118; pl.maxhp = 132; pl.coins = 86; pl.potions = 3; pl.gems = 2;
    S.questIdx = 1; S.questCount = 1;
    place(VILLAGE.x - 60, VILLAGE.y + 120);
    toast('Welcome to Emberfall Village');
  } else if (name === 'desert') {
    S.mode = 'play'; S.dayT = 0.42; S.weather = 'sand'; S.weatherT = 999;
    pl.level = 5; pl.hp = 96; pl.maxhp = 164; pl.coins = 214; pl.potions = 4; pl.gems = 5;
    S.questIdx = 2; S.questCount = 2;
    place(3960, 2120);
    pl.dir = 1; pl.atkT = 0.16;
    // pull scorpions into frame, mid-fight
    let n = 0;
    for (const e of S.enemies) {
      if (e.type === 'scorpion' && n < 3) {
        e.x = pl.x + 130 + n * 90; e.y = pl.y - 40 + n * 64; e.aggro = true; e.dir = -1;
        if (n === 0) { e.hp = e.maxhp * 0.45; e.hurtT = 0.2; }
        n++;
      }
    }
    floater(pl.x + 150, pl.y - 110, '-41', '#ffd166');
    burst(pl.x + 130, pl.y - 40, '#ffd166', 16, 180);
  } else if (name === 'snow') {
    S.mode = 'play'; S.dayT = 0.74; S.weather = 'snow'; S.weatherT = 999;
    pl.level = 7; pl.hp = 172; pl.maxhp = 196; pl.coins = 342; pl.potions = 5; pl.gems = 9;
    S.questIdx = 3; S.questCount = 0;
    place(2300, 510);
    pl.dir = 1; pl.atkT = 0.14;
    for (const e of S.enemies) {
      if (e.type === 'guardian') { e.x = 2510; e.y = 520; e.hp = e.maxhp * 0.72; e.dir = -1; }
    }
    floater(2510, 396, '-51', '#ffd166');
    toast('The Frost Guardian blocks the shrine!');
  } else if (name === 'map') {
    S.mode = 'map'; S.dayT = 0.38; S.questIdx = 2; S.questCount = 1;
    place(3100, 1900);
  } else if (name === 'forest') {
    S.mode = 'play'; S.dayT = 0.88; S.weather = 'clear';
    pl.level = 2; pl.coins = 44;
    S.questIdx = 1; S.questCount = 0;
    place(700, 1560);
  }
  updateWeather(0.016);
  for (let i = 0; i < 40; i++) updateWeather(0.05);
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  else { S.time += dt; updateWeather(dt); }
  ctx.save();
  if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  drawScene(ctx, W, H, S);
  ctx.restore();
  if (S.mode === 'title') drawTitle(ctx, W, H, S);
  else if (S.mode === 'help' || S.mode === 'help-title') drawHelp(ctx, W, H);
  else if (S.mode === 'map') drawWorldMap(ctx, W, H, S);
  else if (S.mode === 'dialogue') { drawHUD(ctx, W, H, S); drawDialogue(ctx, W, H, S); }
  else if (S.mode === 'dead') { drawHUD(ctx, W, H, S); drawEnd(ctx, W, H, S, false); }
  else if (S.mode === 'win') { drawHUD(ctx, W, H, S); drawEnd(ctx, W, H, S, true); }
  else drawHUD(ctx, W, H, S);
}

if (shot) stageShot(shot);
else { S.cam.x = Math.max(0, Math.min(WORLD_W - W, S.player.x - W / 2)); S.cam.y = Math.max(0, Math.min(WORLD_H - H, S.player.y - H / 2)); }
requestAnimationFrame(frame);

// headless play-test hooks (also handy for curious players in devtools)
window.__auralis = {
  get state() { return S; },
  step, attack, talkTo, startGame, respawn, drinkPotion, stageShot,
  biomeAt, QUESTS,
};
