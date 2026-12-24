// render.js — all Canvas 2D drawing for Auralis. No images, no assets:
// every tree, house, hero and monster is drawn from shapes each frame.
import { WORLD_W, WORLD_H, VILLAGE, LANDMARKS, HOUSES, biomeAt, BIOME_NAMES, QUESTS } from './world.js';

const GROUND = {
  forest: ['#3e7d44', '#468a4b', '#39703e'],
  plains: ['#79b657', '#84c05f', '#6fab50'],
  desert: ['#e6c47c', '#eecf8a', '#deb96e'],
  snow: ['#eef4f8', '#e2edf4', '#f6fafc'],
  coast: ['#eed9a4', '#f4e3b2', '#e6cf92'],
};

function hash(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function shadow(ctx, x, y, rx) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,30,20,0.25)'; ctx.fill();
}

function drawGround(ctx, W, H, cam, t) {
  const cell = 120;
  const x0 = Math.floor(cam.x / cell), y0 = Math.floor(cam.y / cell);
  for (let gy = y0; gy < y0 + H / cell + 2; gy++) {
    for (let gx = x0; gx < x0 + W / cell + 2; gx++) {
      const wx = gx * cell, wy = gy * cell;
      const b = biomeAt(wx + cell / 2, wy + cell / 2);
      const cols = GROUND[b];
      ctx.fillStyle = cols[Math.floor(hash(gx, gy) * 3) % 3];
      ctx.fillRect(wx - cam.x, wy - cam.y, cell + 1, cell + 1);
      // speckles
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let i = 0; i < 3; i++) {
        const sx = wx - cam.x + hash(gx * 3 + i, gy) * cell;
        const sy = wy - cam.y + hash(gx, gy * 3 + i) * cell;
        ctx.fillRect(sx, sy, 5, 3);
      }
    }
  }
  // Sea
  const seaY = 3320 - cam.y;
  if (seaY < H) {
    const g = ctx.createLinearGradient(0, seaY, 0, H);
    g.addColorStop(0, '#3fa7c4'); g.addColorStop(1, '#1d6f96');
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.max(0, seaY), W, H - Math.max(0, seaY));
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const wx = (hash(i, 7) * WORLD_W - cam.x + t * 22) % (W + 120) - 60;
      const wy = seaY + 24 + hash(i, 13) * Math.max(40, H - seaY - 30);
      if (wy < seaY + 8 || wy > H) continue;
      ctx.beginPath();
      ctx.arc(wx, wy, 16 + hash(i, 3) * 14, Math.PI * 1.08, Math.PI * 1.62);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(0, seaY - 3 + Math.sin(t * 1.6) * 3, W, 4);
  }
  // Village plaza + roads
  const vx = VILLAGE.x - cam.x, vy = VILLAGE.y - cam.y;
  ctx.beginPath(); ctx.ellipse(vx, vy, 400, 330, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#cbb27f'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(vx, vy, 400, 330, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120,90,50,0.35)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(203,178,127,0.75)'; ctx.lineWidth = 54; ctx.lineCap = 'round';
  const roads = [[620, 1500], [4150, 2050], [2500, 470], [2050, 3180], [3350, 3120]];
  for (const [rx, ry] of roads) {
    ctx.beginPath(); ctx.moveTo(vx, vy);
    ctx.quadraticCurveTo((vx + rx - cam.x) / 2 + 160, (vy + ry - cam.y) / 2 - 120, rx - cam.x, ry - cam.y);
    ctx.stroke();
  }
  // World border mountains hint
  ctx.fillStyle = 'rgba(90,100,120,0.5)';
  if (cam.x < 60) ctx.fillRect(0, 0, 46 - cam.x, H);
  if (cam.y < 60) ctx.fillRect(0, 0, W, 46 - cam.y);
}

function drawProp(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y, s = p.s;
  switch (p.kind) {
    case 'tree': {
      shadow(ctx, x, y, 30 * s);
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(x - 5 * s, y - 26 * s, 10 * s, 28 * s);
      circle(ctx, x, y - 52 * s, 34 * s, '#2e6b34');
      circle(ctx, x - 24 * s, y - 36 * s, 24 * s, '#357a3c');
      circle(ctx, x + 24 * s, y - 38 * s, 25 * s, '#2f7038');
      circle(ctx, x - 8 * s, y - 64 * s, 20 * s, '#41924a');
      if (p.v > 0.6) { circle(ctx, x - 14 * s, y - 48 * s, 4 * s, '#e74c3c'); circle(ctx, x + 16 * s, y - 58 * s, 4 * s, '#e74c3c'); }
      break;
    }
    case 'pine': case 'pine-snow': {
      const snow = p.kind === 'pine-snow';
      shadow(ctx, x, y, 24 * s);
      ctx.fillStyle = '#5a3d26'; ctx.fillRect(x - 4 * s, y - 18 * s, 8 * s, 20 * s);
      for (let i = 0; i < 3; i++) {
        const w = (40 - i * 10) * s, ty = y - (16 + i * 26) * s;
        ctx.beginPath(); ctx.moveTo(x - w / 2, ty); ctx.lineTo(x + w / 2, ty); ctx.lineTo(x, ty - 34 * s); ctx.closePath();
        ctx.fillStyle = snow ? ['#3d7a6e', '#478a7c', '#529a8a'][i] : ['#245c38', '#2b6a41', '#32784a'][i];
        ctx.fill();
        if (snow) { ctx.beginPath(); ctx.moveTo(x - w / 4, ty - 17 * s); ctx.lineTo(x + w / 4, ty - 17 * s); ctx.lineTo(x, ty - 34 * s); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(); }
      }
      break;
    }
    case 'cactus': {
      shadow(ctx, x, y, 18 * s);
      ctx.fillStyle = '#3f8f5f';
      rr(ctx, x - 8 * s, y - 58 * s, 16 * s, 60 * s, 8 * s); ctx.fill();
      rr(ctx, x - 24 * s, y - 42 * s, 10 * s, 26 * s, 5 * s); ctx.fill();
      rr(ctx, x + 14 * s, y - 50 * s, 10 * s, 30 * s, 5 * s); ctx.fill();
      circle(ctx, x, y - 60 * s, 5 * s, '#e86a92');
      break;
    }
    case 'palm': {
      shadow(ctx, x, y, 26 * s);
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10 * s, y - 40 * s, x + 22 * s, y - 68 * s); ctx.stroke();
      ctx.strokeStyle = '#3d9950'; ctx.lineWidth = 6 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath(); ctx.moveTo(x + 22 * s, y - 68 * s);
        ctx.quadraticCurveTo(x + 22 * s + Math.cos(a) * 34 * s, y - 68 * s + Math.sin(a) * 16 * s - 14 * s,
          x + 22 * s + Math.cos(a) * 52 * s, y - 68 * s + Math.sin(a) * 26 * s + 8 * s);
        ctx.stroke();
      }
      break;
    }
    case 'rock': case 'rock-snow': {
      shadow(ctx, x, y, 24 * s);
      ctx.beginPath();
      ctx.moveTo(x - 24 * s, y); ctx.lineTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 4 * s, y - 34 * s);
      ctx.lineTo(x + 22 * s, y - 16 * s); ctx.lineTo(x + 26 * s, y); ctx.closePath();
      ctx.fillStyle = '#8d9299'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 4 * s, y - 34 * s); ctx.lineTo(x + 8 * s, y - 8 * s); ctx.lineTo(x - 8 * s, y - 6 * s); ctx.closePath();
      ctx.fillStyle = p.kind === 'rock-snow' ? '#f2f7fa' : '#a7adb5'; ctx.fill();
      break;
    }
    case 'flower': {
      const cols = ['#e86a92', '#f6c453', '#ffffff', '#b388eb'];
      for (let i = 0; i < 5; i++) {
        const fx = x + (hash(p.x, i) - 0.5) * 44 * s, fy = y + (hash(p.y, i) - 0.5) * 26 * s;
        circle(ctx, fx, fy, 4.2 * s, cols[Math.floor(hash(i, p.x) * 4) % 4]);
        circle(ctx, fx, fy, 1.7 * s, '#f39c12');
      }
      break;
    }
    case 'bush': {
      circle(ctx, x - 14 * s, y - 10 * s, 16 * s, '#3c7f45');
      circle(ctx, x + 14 * s, y - 10 * s, 17 * s, '#35733d');
      circle(ctx, x, y - 20 * s, 19 * s, '#448c4e');
      if (p.v > 0.5) { circle(ctx, x - 8 * s, y - 18 * s, 3.4 * s, '#7d5ba6'); circle(ctx, x + 10 * s, y - 24 * s, 3.4 * s, '#7d5ba6'); }
      break;
    }
    case 'mushroom': {
      ctx.fillStyle = '#f3e5d0'; ctx.fillRect(x - 4 * s, y - 12 * s, 8 * s, 12 * s);
      ctx.beginPath(); ctx.arc(x, y - 12 * s, 13 * s, Math.PI, 0); ctx.fillStyle = '#d94f4f'; ctx.fill();
      circle(ctx, x - 5 * s, y - 18 * s, 2.6 * s, '#fff'); circle(ctx, x + 5 * s, y - 15 * s, 2 * s, '#fff');
      break;
    }
    case 'grass': case 'dune-grass': {
      ctx.strokeStyle = p.kind === 'grass' ? '#4e8f3e' : '#b8a05a'; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 6 * s, y);
        ctx.quadraticCurveTo(x + i * 8 * s, y - 12 * s, x + i * 11 * s + Math.sin(t * 2 + p.x) * 2, y - 20 * s);
        ctx.stroke();
      }
      break;
    }
    case 'bones': {
      // half-buried ribcage: thin, sandy, small
      ctx.strokeStyle = 'rgba(242,234,216,0.85)'; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const rx = x - 18 * s + i * 12 * s;
        ctx.beginPath(); ctx.arc(rx, y, 13 * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(x - 24 * s, y - 3 * s); ctx.lineTo(x + 26 * s, y - 3 * s);
      ctx.strokeStyle = 'rgba(230,218,192,0.7)'; ctx.stroke();
      break;
    }
    case 'ice': {
      ctx.beginPath(); ctx.moveTo(x - 14 * s, y); ctx.lineTo(x, y - 40 * s); ctx.lineTo(x + 14 * s, y); ctx.closePath();
      ctx.fillStyle = 'rgba(168,216,234,0.85)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y - 40 * s); ctx.lineTo(x + 14 * s, y); ctx.lineTo(x + 2 * s, y); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
      break;
    }
    case 'shell': {
      ctx.beginPath(); ctx.arc(x, y, 9 * s, Math.PI, 0); ctx.fillStyle = '#f6c9d4'; ctx.fill();
      ctx.strokeStyle = '#d98ca6'; ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + i * 4 * s, y - 8 * s); ctx.stroke(); }
      break;
    }
  }
}

function drawHouse(ctx, hx, hy, cam, roof, big = false) {
  const x = hx - cam.x, y = hy - cam.y, w = big ? 190 : 130, h = big ? 120 : 88;
  shadow(ctx, x, y + 6, w * 0.58);
  ctx.fillStyle = '#f0e2c8'; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x - w / 2, y - 14, w, 14);
  // roof
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 18, y - h); ctx.lineTo(x, y - h - (big ? 86 : 62)); ctx.lineTo(x + w / 2 + 18, y - h);
  ctx.closePath(); ctx.fillStyle = roof; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - h - (big ? 86 : 62)); ctx.lineTo(x + w / 2 + 18, y - h); ctx.lineTo(x, y - h);
  ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fill();
  // door + windows (warm glow)
  ctx.fillStyle = '#6d4a2f'; rr(ctx, x - 16, y - 58, 32, 58, 12); ctx.fill();
  circle(ctx, x + 9, y - 30, 3, '#f6c453');
  for (const dx of [-w / 3, w / 3]) {
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x + dx - 15, y - h + 26, 30, 30);
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 4; ctx.strokeRect(x + dx - 15, y - h + 26, 30, 30);
    ctx.beginPath(); ctx.moveTo(x + dx, y - h + 26); ctx.lineTo(x + dx, y - h + 56); ctx.stroke();
  }
  if (big) { // chimney + banner
    ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x + w / 3, y - h - 66, 22, 44);
    ctx.fillStyle = '#8e44ad'; ctx.fillRect(x - 4, y - h - 118, 8, 40);
    ctx.beginPath(); ctx.moveTo(x + 4, y - h - 118); ctx.lineTo(x + 46, y - h - 106); ctx.lineTo(x + 4, y - h - 94); ctx.closePath();
    ctx.fillStyle = '#f1c40f'; ctx.fill();
  }
}

function drawLandmark(ctx, lm, cam, t) {
  const x = lm.x - cam.x, y = lm.y - cam.y;
  switch (lm.kind) {
    case 'house-big': drawHouse(ctx, lm.x, lm.y, cam, '#8e44ad', true); break;
    case 'well': {
      shadow(ctx, x, y, 44);
      ctx.beginPath(); ctx.ellipse(x, y - 8, 42, 26, 0, 0, Math.PI * 2); ctx.fillStyle = '#9aa0a6'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y - 14, 32, 18, 0, 0, Math.PI * 2); ctx.fillStyle = '#2e7fa8'; ctx.fill();
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(x - 40, y - 74, 8, 62); ctx.fillRect(x + 32, y - 74, 8, 62);
      ctx.beginPath(); ctx.moveTo(x - 52, y - 70); ctx.lineTo(x, y - 104); ctx.lineTo(x + 52, y - 70); ctx.closePath();
      ctx.fillStyle = '#b5542d'; ctx.fill();
      break;
    }
    case 'windmill': {
      shadow(ctx, x, y, 52);
      ctx.beginPath(); ctx.moveTo(x - 42, y); ctx.lineTo(x - 26, y - 170); ctx.lineTo(x + 26, y - 170); ctx.lineTo(x + 42, y); ctx.closePath();
      ctx.fillStyle = '#e8dcc2'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 34, y - 168); ctx.lineTo(x, y - 214); ctx.lineTo(x + 34, y - 168); ctx.closePath();
      ctx.fillStyle = '#7a5c3e'; ctx.fill();
      ctx.fillStyle = '#6d4a2f'; rr(ctx, x - 15, y - 56, 30, 56, 12); ctx.fill();
      ctx.save(); ctx.translate(x, y - 178); ctx.rotate(t * 0.35);
      ctx.fillStyle = 'rgba(250,246,235,0.95)';
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(6, -11, 96, 22); }
      ctx.restore();
      circle(ctx, x, y - 178, 10, '#6d4a2f');
      break;
    }
    case 'shrine': case 'shrine-ice': {
      const ice = lm.kind === 'shrine-ice';
      shadow(ctx, x, y, 70);
      ctx.beginPath(); ctx.ellipse(x, y, 86, 34, 0, 0, Math.PI * 2);
      ctx.fillStyle = ice ? '#cfe6f2' : '#d8c9a3'; ctx.fill();
      for (const dx of [-58, 58]) {
        ctx.fillStyle = ice ? '#a8c8dc' : '#b8a888'; ctx.fillRect(x + dx - 11, y - 108, 22, 108);
        ctx.fillStyle = ice ? '#cfe6f2' : '#d8c9a3'; ctx.fillRect(x + dx - 16, y - 120, 32, 14);
      }
      ctx.fillStyle = ice ? '#a8c8dc' : '#b8a888'; ctx.fillRect(x - 78, y - 134, 156, 18);
      const bob = Math.sin(t * 2) * 6;
      const glow = ctx.createRadialGradient(x, y - 62 + bob, 4, x, y - 62 + bob, 58);
      glow.addColorStop(0, ice ? 'rgba(168,216,234,0.75)' : 'rgba(246,196,83,0.8)');
      glow.addColorStop(1, 'rgba(246,196,83,0)');
      ctx.fillStyle = glow; circle(ctx, x, y - 62 + bob, 58);
      ctx.save(); ctx.translate(x, y - 62 + bob); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = ice ? '#7fd4f7' : '#f6c453'; ctx.fillRect(-17, -17, 34, 34);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-17, -17, 17, 17);
      ctx.restore();
      break;
    }
    case 'ruins': {
      shadow(ctx, x, y, 90);
      ctx.fillStyle = '#c9b18a';
      for (const [dx, h] of [[-80, 92], [-30, 130], [30, 70], [82, 112]]) {
        ctx.fillRect(x + dx - 14, y - h, 28, h);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + dx + 4, y - h, 10, h);
        ctx.fillStyle = '#c9b18a'; ctx.fillRect(x + dx - 19, y - h - 12, 38, 13);
      }
      ctx.fillRect(x - 100, y - 150, 150, 18);
      circle(ctx, x + 6, y - 44, 15, '#f6c453');
      break;
    }
    case 'lighthouse': {
      shadow(ctx, x, y, 46);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e05252' : '#f6f2e8';
        const wTop = 30 - i * 2.4, wBot = 32.4 - i * 2.4;
        ctx.beginPath();
        ctx.moveTo(x - wBot, y - i * 46); ctx.lineTo(x + wBot, y - i * 46);
        ctx.lineTo(x + wTop, y - (i + 1) * 46); ctx.lineTo(x - wTop, y - (i + 1) * 46);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#3a4a5a'; ctx.fillRect(x - 24, y - 262, 48, 34);
      circle(ctx, x, y - 245, 13, '#ffe9a8');
      ctx.beginPath(); ctx.moveTo(x - 30, y - 262); ctx.lineTo(x, y - 296); ctx.lineTo(x + 30, y - 262); ctx.closePath();
      ctx.fillStyle = '#c0392b'; ctx.fill();
      break;
    }
    case 'tower': {
      shadow(ctx, x, y, 48);
      ctx.fillStyle = '#a89a82'; ctx.fillRect(x - 34, y - 168, 68, 168);
      ctx.fillStyle = '#97876d';
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 40 + i * 22, y - 192, 16, 26);
      ctx.fillRect(x - 42, y - 172, 84, 10);
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 11, y - 140, 22, 30);
      ctx.fillStyle = '#6d4a2f'; rr(ctx, x - 15, y - 58, 30, 58, 12); ctx.fill();
      break;
    }
    case 'oasis': {
      ctx.beginPath(); ctx.ellipse(x, y, 120, 52, 0, 0, Math.PI * 2); ctx.fillStyle = '#4db6d4'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 20, y - 8, 70, 26, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      break;
    }
    case 'dock': {
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 24, y - 40, 48, 190);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 7; i++) ctx.fillRect(x - 24, y - 30 + i * 26, 48, 4);
      // little boat
      ctx.beginPath(); ctx.moveTo(x + 60, y + 96); ctx.lineTo(x + 150, y + 96); ctx.lineTo(x + 128, y + 128); ctx.lineTo(x + 80, y + 128); ctx.closePath();
      ctx.fillStyle = '#b5542d'; ctx.fill();
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(x + 100, y + 30, 6, 68);
      ctx.beginPath(); ctx.moveTo(x + 106, y + 34); ctx.lineTo(x + 106, y + 92); ctx.lineTo(x + 146, y + 92); ctx.closePath();
      ctx.fillStyle = '#f6f2e8'; ctx.fill();
      break;
    }
  }
  // name label when close-ish
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,26,20,0.55)';
  const labelY = y - (lm.kind === 'lighthouse' ? 312 : lm.kind === 'windmill' ? 232 : 150);
  const w = ctx.measureText(lm.name).width + 16;
  rr(ctx, x - w / 2, labelY - 16, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(lm.name, x, labelY);
}

export function drawCharacter(ctx, x, y, opts) {
  const { color, hat, dir = 1, walk = 0, scale = 1, hurt = false, sword = 0, name = null, questMark = false } = opts;
  const bob = Math.abs(Math.sin(walk)) * 3;
  shadow(ctx, x, y, 20 * scale);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(dir * scale, scale);
  // legs
  const legSwing = Math.sin(walk) * 8;
  ctx.fillStyle = '#4a3b5c';
  rr(ctx, -11 + legSwing * 0.4, -18, 9, 18, 4); ctx.fill();
  rr(ctx, 3 - legSwing * 0.4, -18, 9, 18, 4); ctx.fill();
  // body / tunic
  ctx.fillStyle = hurt ? '#ff8a8a' : color;
  rr(ctx, -15, -46, 30, 34, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, -15, -46, 30, 10, 5); ctx.fill();
  ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-15, -24, 30, 6); // belt
  circle(ctx, 0, -21, 4, '#f6c453');
  // arms
  ctx.fillStyle = hurt ? '#ff8a8a' : color;
  rr(ctx, -21, -44 + Math.sin(walk) * 3, 8, 24, 4); ctx.fill();
  // sword arm
  ctx.save();
  ctx.translate(14, -42);
  ctx.rotate(sword > 0 ? -2.2 + (1 - sword) * 2.9 : 0.5 + Math.sin(walk) * 0.12);
  rr(ctx, -4, 0, 8, 22, 4); ctx.fillStyle = hurt ? '#ff8a8a' : color; ctx.fill();
  if (opts.hasSword) {
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-2.5, 18, 5, 10);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath(); ctx.moveTo(-3.5, 28); ctx.lineTo(3.5, 28); ctx.lineTo(0, 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6c453'; ctx.fillRect(-8, 26, 16, 4);
  }
  ctx.restore();
  if (sword > 0.25) { // slash arc
    ctx.beginPath();
    ctx.arc(6, -34, 58, -1.5 + (1 - sword) * 2.4, -0.4 + (1 - sword) * 2.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  }
  // head
  circle(ctx, 0, -60, 16, '#f2c79b');
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.arc(0, -64, 16.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-17, -68, 34, 6);
  // eyes
  ctx.fillStyle = '#2b2b2b';
  circle(ctx, 5, -58, 2.4, '#2b2b2b'); circle(ctx, 12, -58, 2.4, '#2b2b2b');
  ctx.restore();
  if (name) {
    ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,26,20,0.5)';
    const w = ctx.measureText(name).width + 14;
    rr(ctx, x - w / 2, y - 104 * scale, w, 20, 10); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.fillText(name, x, y - 90 * scale);
  }
  if (questMark) {
    const qy = y - 122 * scale + Math.sin(performance.now() / 280) * 4;
    circle(ctx, x, qy, 13, '#f6c453');
    ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, qy, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#5c3d05'; ctx.fillText('!', x, qy + 6);
  }
}

function drawEnemy(ctx, e, cam, t) {
  const x = e.x - cam.x, y = e.y - cam.y;
  const hurt = e.hurtT > 0;
  shadow(ctx, x, y, e.r * 1.05);
  ctx.save(); ctx.translate(x, y); ctx.scale(e.dir || 1, 1);
  const wob = Math.sin(t * 7 + e.seed) * 2;
  switch (e.type) {
    case 'slime': {
      const sq = 1 + Math.sin(t * 8 + e.seed) * 0.14;
      ctx.beginPath(); ctx.ellipse(0, -14 * sq, 24, 19 * sq, 0, 0, Math.PI * 2);
      ctx.fillStyle = hurt ? '#ffb3b3' : 'rgba(88,179,104,0.92)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-7, -24 * sq, 9, 6, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
      circle(ctx, 6, -16 * sq, 3, '#1e4028'); circle(ctx, 15, -16 * sq, 3, '#1e4028');
      break;
    }
    case 'wolf': {
      ctx.fillStyle = hurt ? '#ffb3b3' : '#6e7b8b';
      rr(ctx, -26, -34 + wob * 0.4, 52, 26, 12); ctx.fill();
      circle(ctx, 30, -38 + wob * 0.4, 15, hurt ? '#ffb3b3' : '#7d8b9c');
      ctx.beginPath(); ctx.moveTo(38, -34); ctx.lineTo(56, -28); ctx.lineTo(38, -24); ctx.closePath();
      ctx.fillStyle = '#5d6a7a'; ctx.fill();
      circle(ctx, 54, -29, 3.4, '#2b2b2b');
      ctx.fillStyle = '#5d6a7a';
      ctx.beginPath(); ctx.moveTo(20, -50); ctx.lineTo(26, -64); ctx.lineTo(32, -50); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-26, -32); ctx.quadraticCurveTo(-46, -44 + wob, -50, -26); ctx.lineTo(-38, -20); ctx.closePath();
      ctx.fillStyle = '#7d8b9c'; ctx.fill();
      ctx.fillStyle = '#5d6a7a';
      for (const lx of [-18, -6, 12, 22]) ctx.fillRect(lx, -14, 7, 14);
      circle(ctx, 33, -41, 2.8, '#e74c3c');
      break;
    }
    case 'scorpion': {
      ctx.fillStyle = hurt ? '#ffb3b3' : '#c97b2d';
      ctx.beginPath(); ctx.ellipse(0, -16, 28, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a8641f';
      ctx.beginPath(); ctx.ellipse(-6, -20, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
      // tail
      ctx.strokeStyle = hurt ? '#ffb3b3' : '#c97b2d'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24, -20); ctx.quadraticCurveTo(-52, -34, -44, -62 + wob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-44, -62 + wob); ctx.lineTo(-34, -80 + wob); ctx.lineTo(-52, -78 + wob); ctx.closePath();
      ctx.fillStyle = '#8a5216'; ctx.fill();
      // claws
      for (const dy of [-26, -8]) {
        circle(ctx, 34, dy, 12, hurt ? '#ffb3b3' : '#d98e3d');
        ctx.beginPath(); ctx.moveTo(40, dy - 8); ctx.lineTo(56, dy - 14); ctx.lineTo(44, dy); ctx.closePath();
        ctx.fillStyle = '#a8641f'; ctx.fill();
      }
      ctx.strokeStyle = '#8a5216'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(-12 + i * 12, -6); ctx.lineTo(-20 + i * 14, 2); ctx.stroke();
      }
      circle(ctx, 18, -24, 3, '#2b2b2b');
      break;
    }
    case 'wraith': {
      const fl = Math.sin(t * 3 + e.seed) * 5;
      ctx.beginPath();
      ctx.moveTo(-20, -6 + fl);
      ctx.quadraticCurveTo(-24, -52 + fl, 0, -58 + fl);
      ctx.quadraticCurveTo(24, -52 + fl, 20, -6 + fl);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(15 - i * 10, -16 + fl, 10 - i * 10, -6 + fl);
      ctx.closePath();
      ctx.fillStyle = hurt ? 'rgba(255,179,179,0.95)' : 'rgba(190,228,245,0.92)'; ctx.fill();
      circle(ctx, 4, -40 + fl, 4, '#14405c'); circle(ctx, 14, -40 + fl, 4, '#14405c');
      ctx.beginPath(); ctx.ellipse(9, -28 + fl, 4, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#14405c'; ctx.fill();
      break;
    }
    case 'crab': {
      ctx.fillStyle = hurt ? '#ffc4c4' : '#e05252';
      ctx.beginPath(); ctx.ellipse(0, -16, 27, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -22, 19, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = hurt ? '#ffc4c4' : '#ec6f6f'; ctx.fill();
      for (const s of [-1, 1]) {
        circle(ctx, s * 34, -30 + wob * s, 13, hurt ? '#ffc4c4' : '#e05252');
        ctx.beginPath(); ctx.moveTo(s * 38, -38 + wob * s); ctx.lineTo(s * 52, -46 + wob * s); ctx.lineTo(s * 44, -28 + wob * s); ctx.closePath();
        ctx.fillStyle = '#c23e3e'; ctx.fill();
        ctx.strokeStyle = '#c23e3e'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 18, -8 + i * 2); ctx.lineTo(s * (34 + i * 4), 2); ctx.stroke(); }
      }
      ctx.strokeStyle = '#c23e3e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, -32); ctx.lineTo(-8, -44); ctx.moveTo(6, -32); ctx.lineTo(8, -44); ctx.stroke();
      circle(ctx, -8, -46, 4.4, '#fff'); circle(ctx, 8, -46, 4.4, '#fff');
      circle(ctx, -8, -46, 2.2, '#2b2b2b'); circle(ctx, 8, -46, 2.2, '#2b2b2b');
      break;
    }
    case 'guardian': {
      const stomp = Math.abs(Math.sin(t * 4 + e.seed)) * 4;
      ctx.fillStyle = hurt ? '#ffb3b3' : '#7fb3d5';
      rr(ctx, -34, -96 + stomp, 68, 66, 16); ctx.fill();
      ctx.fillStyle = hurt ? '#ffb3b3' : '#6598bd';
      rr(ctx, -52, -88 + stomp, 20, 62, 9); ctx.fill();
      rr(ctx, 32, -88 + stomp, 20, 62, 9); ctx.fill();
      circle(ctx, -42, -20 + stomp, 15, hurt ? '#ffb3b3' : '#7fb3d5');
      circle(ctx, 42, -20 + stomp, 15, hurt ? '#ffb3b3' : '#7fb3d5');
      ctx.fillStyle = '#5b87ab';
      rr(ctx, -28, -34, 22, 34, 7); ctx.fill(); rr(ctx, 8, -34, 22, 34, 7); ctx.fill();
      // ice crown + core
      ctx.fillStyle = '#d6eefb';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 15 - 7, -96 + stomp); ctx.lineTo(i * 15, -126 + stomp - Math.abs(i) * -6); ctx.lineTo(i * 15 + 7, -96 + stomp); ctx.closePath(); ctx.fill();
      }
      const pulse = 12 + Math.sin(t * 5) * 2.5;
      circle(ctx, 0, -64 + stomp, pulse + 8, 'rgba(127,212,247,0.35)');
      circle(ctx, 0, -64 + stomp, pulse, '#aee6ff');
      circle(ctx, -13, -84 + stomp, 4.5, '#0d2f47'); circle(ctx, 13, -84 + stomp, 4.5, '#0d2f47');
      break;
    }
  }
  ctx.restore();
  // hp bar
  if (e.hp < e.maxhp && e.hp > 0) {
    const w = e.type === 'guardian' ? 110 : 52;
    const by = y - (e.type === 'guardian' ? 142 : 66);
    ctx.fillStyle = 'rgba(20,26,20,0.6)'; rr(ctx, x - w / 2, by, w, 8, 4); ctx.fill();
    ctx.fillStyle = e.type === 'guardian' ? '#7fd4f7' : '#e05252';
    rr(ctx, x - w / 2 + 1.5, by + 1.5, (w - 3) * Math.max(0, e.hp / e.maxhp), 5, 2.5); ctx.fill();
    if (e.type === 'guardian') {
      ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#eaf6ff'; ctx.fillText('FROST GUARDIAN', x, by - 8);
    }
  }
}

function drawPickup(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y + Math.sin(t * 3 + p.x * 0.05) * 4;
  shadow(ctx, p.x - cam.x, p.y - cam.y + 4, 12);
  switch (p.kind) {
    case 'coin':
      circle(ctx, x, y - 12, 10, '#f6c453');
      ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y - 12, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '800 12px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#7a5410';
      ctx.fillText('¢', x, y - 8);
      break;
    case 'heart':
      ctx.fillStyle = '#e05252';
      ctx.beginPath();
      ctx.moveTo(x, y - 2);
      ctx.bezierCurveTo(x - 16, y - 16, x - 8, y - 30, x, y - 20);
      ctx.bezierCurveTo(x + 8, y - 30, x + 16, y - 16, x, y - 2);
      ctx.fill();
      break;
    case 'potion':
      circle(ctx, x, y - 12, 11, '#c0392b');
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; circle(ctx, x - 4, y - 17, 4);
      ctx.fillStyle = '#8a6a42'; ctx.fillRect(x - 4, y - 30, 8, 9);
      break;
    case 'gem':
      ctx.save(); ctx.translate(x, y - 14); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#48c9b0'; ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-9, -9, 9, 9);
      ctx.restore();
      break;
    case 'shard': {
      const glow = ctx.createRadialGradient(x, y - 26, 4, x, y - 26, 52);
      glow.addColorStop(0, 'rgba(246,196,83,0.85)'); glow.addColorStop(1, 'rgba(246,196,83,0)');
      ctx.fillStyle = glow; circle(ctx, x, y - 26, 52);
      ctx.save(); ctx.translate(x, y - 26); ctx.rotate(Math.PI / 4 + Math.sin(t * 2) * 0.15);
      ctx.fillStyle = '#f6c453'; ctx.fillRect(-15, -15, 30, 30);
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-15, -15, 15, 15);
      ctx.restore();
      break;
    }
  }
}

export function darkness(dayT) {
  // dayT 0..1, 0.25 = noon-ish start; night around 0.75..1/0
  const sun = Math.sin((dayT - 0.22) * Math.PI * 2); // -1..1
  return Math.max(0, Math.min(0.62, (0.25 - sun) * 0.75));
}

export function drawScene(ctx, W, H, s) {
  const cam = s.cam, t = s.time;
  drawGround(ctx, W, H, cam, t);

  // y-sorted draw list: props, houses, landmarks, pickups, npcs, enemies, player
  const items = [];
  for (const p of s.world.props) {
    if (p.x < cam.x - 90 || p.x > cam.x + W + 90 || p.y < cam.y - 130 || p.y > cam.y + H + 90) continue;
    items.push({ y: p.y, fn: () => drawProp(ctx, p, cam, t) });
  }
  for (const h of HOUSES) items.push({ y: h.y, fn: () => drawHouse(ctx, h.x, h.y, cam, h.c) });
  for (const lm of LANDMARKS) items.push({ y: lm.y, fn: () => drawLandmark(ctx, lm, cam, t) });
  for (const p of [...s.world.pickups, ...s.world.shards]) {
    if (p.taken) continue;
    items.push({ y: p.y - 1, fn: () => drawPickup(ctx, p, cam, t) });
  }
  for (const n of s.npcs) {
    items.push({ y: n.y, fn: () => drawCharacter(ctx, n.x - cam.x, n.y - cam.y, {
      color: n.color, hat: n.hat, dir: n.dir, walk: n.walk, name: n.name,
      questMark: s.questIdx < QUESTS.length && QUESTS[s.questIdx].id.includes('mira') || (s.questIdx === 4) ? n.id === 'mira' : false,
    }) });
  }
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    if (e.x < cam.x - 140 || e.x > cam.x + W + 140 || e.y < cam.y - 200 || e.y > cam.y + H + 140) continue;
    items.push({ y: e.y, fn: () => drawEnemy(ctx, e, cam, t) });
  }
  const pl = s.player;
  items.push({ y: pl.y, fn: () => drawCharacter(ctx, pl.x - cam.x, pl.y - cam.y, {
    color: '#2e6fb7', hat: '#e8b13c', dir: pl.dir, walk: pl.walk,
    hurt: pl.hurtT > 0, sword: pl.atkT > 0 ? pl.atkT / 0.22 : 0, hasSword: true,
  }) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.fn();

  // particles
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x - cam.x, p.y - cam.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  // floaters
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = 'rgba(20,26,20,0.6)';
    ctx.fillText(f.text, f.x - cam.x + 1.5, f.y - cam.y + 1.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;

  // day/night tint + lantern
  const dark = darkness(s.dayT);
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(16,22,58,${dark})`;
    ctx.fillRect(0, 0, W, H);
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = hash(i, 31) * W, sy = hash(i, 47) * H * 0.55;
      ctx.globalAlpha = dark * (0.4 + hash(i, 53) * 0.6);
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
    const px = pl.x - cam.x, py = pl.y - cam.y - 40;
    const glow = ctx.createRadialGradient(px, py, 30, px, py, 240);
    glow.addColorStop(0, `rgba(255,205,110,${dark * 0.5})`);
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; circle(ctx, px, py, 240);
    // fireflies in forest at night
    if (biomeAt(pl.x, pl.y) === 'forest') {
      for (let i = 0; i < 26; i++) {
        const fx = (hash(i, 71) * W + Math.sin(t * 0.7 + i * 2.4) * 40 + W) % W;
        const fy = (hash(i, 83) * H + Math.cos(t * 0.9 + i * 1.7) * 30 + H) % H;
        ctx.globalAlpha = dark * (0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i)));
        circle(ctx, fx, fy, 2.6, '#ffe97a');
      }
      ctx.globalAlpha = 1;
    }
  }
  // dawn/dusk warmth
  const sun = Math.sin((s.dayT - 0.22) * Math.PI * 2);
  if (Math.abs(sun) < 0.35) {
    ctx.fillStyle = `rgba(255,140,60,${(0.35 - Math.abs(sun)) * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }

  // weather
  if (s.weather !== 'clear') {
    ctx.lineCap = 'round';
    for (const d of s.weatherDrops) {
      if (s.weather === 'rain') {
        ctx.strokeStyle = 'rgba(170,205,240,0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 5, d.y + 17); ctx.stroke();
      } else if (s.weather === 'snow') {
        circle(ctx, d.x + Math.sin(t * 2 + d.seed) * 12, d.y, d.r, 'rgba(255,255,255,0.9)');
      } else { // sand
        ctx.strokeStyle = 'rgba(232,196,124,0.55)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 26, d.y + 3); ctx.stroke();
      }
    }
    if (s.weather === 'rain') { ctx.fillStyle = 'rgba(60,80,110,0.13)'; ctx.fillRect(0, 0, W, H); }
    if (s.weather === 'sand') { ctx.fillStyle = 'rgba(220,180,100,0.16)'; ctx.fillRect(0, 0, W, H); }
  }

  // quest direction arrow at screen edge
  if (s.mode === 'play' && s.questIdx < QUESTS.length) {
    const q = QUESTS[s.questIdx];
    const qx = q.x - cam.x, qy = q.y - cam.y;
    if (qx < 40 || qx > W - 40 || qy < 40 || qy > H - 40) {
      const cx = W / 2, cy = H / 2;
      const ang = Math.atan2(qy - cy, qx - cx);
      const ax = cx + Math.cos(ang) * (Math.min(W, H) / 2 - 64);
      const ay = cy + Math.sin(ang) * (Math.min(W, H) / 2 - 64);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.fillStyle = '#f6c453';
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -13); ctx.lineTo(-5, 0); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      const dist = Math.round(Math.hypot(q.x - pl.x, q.y - pl.y) / 10);
      ctx.font = '700 14px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8e7';
      ctx.fillText(dist + 'm', ax, ay + 34);
    } else {
      // bouncing marker over target
      const my = qy - 130 + Math.sin(t * 3.4) * 7;
      ctx.fillStyle = '#f6c453';
      ctx.beginPath(); ctx.moveTo(qx, my + 20); ctx.lineTo(qx - 13, my - 4); ctx.lineTo(qx + 13, my - 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // hurt vignette
  if (pl.hurtT > 0.12) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(200,30,30,0)'); g.addColorStop(1, 'rgba(200,30,30,0.4)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(16,22,18,0.62)'; rr(ctx, x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) { ctx.fillStyle = fill; rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill(); }
  if (label) {
    ctx.font = '700 12px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText(label, x + 9, y + h - 3.5);
  }
}

export function drawHUD(ctx, W, H, s) {
  const pl = s.player;
  // portrait + bars
  ctx.fillStyle = 'rgba(16,22,18,0.62)'; rr(ctx, 14, 14, 66, 66, 14); ctx.fill();
  drawCharacter(ctx, 47, 74, { color: '#2e6fb7', hat: '#e8b13c', dir: 1, scale: 0.62 });
  ctx.fillStyle = '#f6c453'; rr(ctx, 14, 66, 66, 20, 8); ctx.fill();
  ctx.font = '800 13px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#5c3d05';
  ctx.fillText('Lv ' + pl.level, 47, 80);
  bar(ctx, 92, 18, 240, 19, pl.hp / pl.maxhp, '#e05252', Math.ceil(pl.hp) + ' / ' + pl.maxhp);
  bar(ctx, 92, 45, 240, 13, pl.stam / 100, '#58b368');
  bar(ctx, 92, 65, 240, 11, pl.xp / pl.xpNext, '#b388eb');
  // wallet
  ctx.font = '800 16px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(16,22,18,0.62)'; rr(ctx, 92, 86, 252, 30, 15); ctx.fill();
  circle(ctx, 112, 101, 9, '#f6c453');
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(String(pl.coins), 128, 107);
  circle(ctx, 186, 103, 8, '#c0392b');
  ctx.fillText(pl.potions + '  [Q]', 200, 107);
  ctx.save(); ctx.translate(272, 101); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#48c9b0'; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  ctx.fillStyle = '#fff8e7'; ctx.fillText(String(pl.gems), 288, 107);

  // quest tracker
  if (s.questIdx < QUESTS.length) {
    const q = QUESTS[s.questIdx];
    ctx.fillStyle = 'rgba(16,22,18,0.66)'; rr(ctx, 14, 128, 330, 62, 14); ctx.fill();
    ctx.fillStyle = '#f6c453'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('★ ' + q.title, 28, 152);
    ctx.fillStyle = '#fff8e7'; ctx.font = '600 14px system-ui';
    ctx.fillText(q.text + (q.need > 1 ? `  (${s.questCount}/${q.need})` : ''), 28, 176);
  } else {
    ctx.fillStyle = 'rgba(16,22,18,0.66)'; rr(ctx, 14, 128, 330, 48, 14); ctx.fill();
    ctx.fillStyle = '#ffe97a'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('★ Dawn restored — free roam!', 28, 158);
  }

  // clock + biome + weather
  const hours = Math.floor(((s.dayT + 0.22) % 1) * 24);
  const hh = String(hours).padStart(2, '0') + ':00';
  const biome = BIOME_NAMES[biomeAt(pl.x, pl.y)];
  const wname = { clear: 'Clear', rain: 'Rain', snow: 'Snowfall', sand: 'Sandstorm' }[s.weather];
  ctx.fillStyle = 'rgba(16,22,18,0.62)';
  const label = `${biome} · ${hh} · ${wname}`;
  ctx.font = '700 15px system-ui';
  const lw = ctx.measureText(label).width + 30;
  rr(ctx, W / 2 - lw / 2, 14, lw, 32, 16); ctx.fill();
  ctx.fillStyle = '#fff8e7'; ctx.textAlign = 'center';
  ctx.fillText(label, W / 2, 35);

  drawMinimap(ctx, W, H, s);

  // interact prompt
  if (s.nearNpc && s.mode === 'play') {
    ctx.font = '700 16px system-ui'; ctx.textAlign = 'center';
    const txt = `[E] Talk to ${s.nearNpc.name}`;
    const w = ctx.measureText(txt).width + 36;
    ctx.fillStyle = 'rgba(16,22,18,0.75)'; rr(ctx, W / 2 - w / 2, H - 108, w, 38, 19); ctx.fill();
    ctx.fillStyle = '#ffe97a'; ctx.fillText(txt, W / 2, H - 83);
  }
  // toast
  if (s.toast && s.toastT > 0) {
    ctx.globalAlpha = Math.min(1, s.toastT);
    ctx.font = '700 18px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(s.toast).width + 44;
    ctx.fillStyle = 'rgba(16,22,18,0.78)'; rr(ctx, W / 2 - w / 2, H - 162, w, 42, 21); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.fillText(s.toast, W / 2, H - 135);
    ctx.globalAlpha = 1;
  }
  // banner (quest complete / level up)
  if (s.banner && s.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, s.bannerT);
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui';
    ctx.fillStyle = 'rgba(16,22,18,0.55)';
    ctx.fillText(s.banner, W / 2 + 3, 148 + 3);
    ctx.fillStyle = '#ffe97a';
    ctx.fillText(s.banner, W / 2, 148);
    if (s.bannerSub) {
      ctx.font = '700 19px system-ui'; ctx.fillStyle = '#fff8e7';
      ctx.fillText(s.bannerSub, W / 2, 182);
    }
    ctx.globalAlpha = 1;
  }
  // controls hint
  ctx.font = '600 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,248,231,0.85)';
  ctx.fillText('WASD move · SHIFT sprint · SPACE attack · E talk · Q potion · M map · H help', 16, H - 16);
}

function drawMinimap(ctx, W, H, s) {
  const mw = 196, mh = 147, mx = W - mw - 16, my = 14;
  ctx.fillStyle = 'rgba(16,22,18,0.7)'; rr(ctx, mx - 5, my - 5, mw + 10, mh + 10, 14); ctx.fill();
  const cellW = mw / 24, cellH = mh / 18;
  for (let gy = 0; gy < 18; gy++) for (let gx = 0; gx < 24; gx++) {
    const b = biomeAt((gx + 0.5) / 24 * WORLD_W, (gy + 0.5) / 18 * WORLD_H);
    ctx.fillStyle = GROUND[b][1];
    ctx.fillRect(mx + gx * cellW, my + gy * cellH, cellW + 0.5, cellH + 0.5);
  }
  ctx.fillStyle = '#3fa7c4';
  ctx.fillRect(mx, my + mh * (3320 / WORLD_H), mw, mh * (1 - 3320 / WORLD_H));
  const toMap = (x, y) => [mx + x / WORLD_W * mw, my + y / WORLD_H * mh];
  ctx.fillStyle = '#fff8e7';
  for (const lm of LANDMARKS) { const [lx, ly] = toMap(lm.x, lm.y); circle(ctx, lx, ly, 2.6); }
  if (s.questIdx < QUESTS.length) {
    const q = QUESTS[s.questIdx];
    const [qx, qy] = toMap(q.x, q.y);
    ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = '#f6c453'; ctx.fillText('★', qx, qy + 6);
  }
  const [px, py] = toMap(s.player.x, s.player.y);
  circle(ctx, px, py, 6, 'rgba(255,255,255,0.85)');
  circle(ctx, px, py, 4.2, '#2e6fb7');
  ctx.font = '700 11px system-ui'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,248,231,0.9)';
  ctx.fillText('AURALIS [M]', mx + mw, my + mh + 22);
}

export function drawWorldMap(ctx, W, H, s) {
  ctx.fillStyle = 'rgba(10,16,26,0.72)'; ctx.fillRect(0, 0, W, H);
  const mw = Math.min(W - 140, (H - 176) * WORLD_W / WORLD_H, 980), mh = mw * WORLD_H / WORLD_W;
  const mx = (W - mw) / 2, my = (H - mh) / 2 + 16;
  ctx.fillStyle = '#e8dcc2'; rr(ctx, mx - 14, my - 14, mw + 28, mh + 28, 18); ctx.fill();
  const cellW = mw / 48, cellH = mh / 36;
  for (let gy = 0; gy < 36; gy++) for (let gx = 0; gx < 48; gx++) {
    const b = biomeAt((gx + 0.5) / 48 * WORLD_W, (gy + 0.5) / 36 * WORLD_H);
    ctx.fillStyle = GROUND[b][1];
    ctx.fillRect(mx + gx * cellW, my + gy * cellH, cellW + 0.5, cellH + 0.5);
  }
  ctx.fillStyle = '#3fa7c4';
  ctx.fillRect(mx, my + mh * (3320 / WORLD_H), mw, mh * (1 - 3320 / WORLD_H));
  const toMap = (x, y) => [mx + x / WORLD_W * mw, my + y / WORLD_H * mh];
  // region labels
  ctx.textAlign = 'center';
  const regions = [[700, 900, 'WHISPERWOOD'], [2400, 1500, 'EMBERFALL'], [4150, 1100, 'Suncracked DESERT'], [1750, 320, 'FROSTVEIL'], [2400, 3420, 'GULLCRY SEA']];
  ctx.font = '800 17px system-ui';
  for (const [rx, ry, name] of regions) {
    const [lx, ly] = toMap(rx, ry);
    ctx.fillStyle = 'rgba(30,40,30,0.65)';
    ctx.fillText(name, lx, ly);
  }
  ctx.font = '600 13px system-ui';
  for (const lm of LANDMARKS) {
    const [lx, ly] = toMap(lm.x, lm.y);
    circle(ctx, lx, ly, 5, '#fff8e7');
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3a2f22';
    ctx.fillText(lm.name, lx, ly - 11);
  }
  for (const sh of s.world.shards) {
    if (sh.taken) continue;
    const [sx, sy] = toMap(sh.x, sh.y);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#f6c453'; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  }
  if (s.questIdx < QUESTS.length) {
    const q = QUESTS[s.questIdx];
    const [qx, qy] = toMap(q.x, q.y);
    ctx.font = '900 34px system-ui'; ctx.fillStyle = '#e8a812';
    ctx.fillText('★', qx, qy + 12);
  }
  const [px, py] = toMap(s.player.x, s.player.y);
  circle(ctx, px, py, 10, 'rgba(255,255,255,0.9)');
  circle(ctx, px, py, 7, '#2e6fb7');
  ctx.font = '900 30px system-ui'; ctx.fillStyle = '#fff8e7';
  ctx.fillText('Map of Auralis', W / 2, my - 34);
  ctx.font = '600 15px system-ui';
  ctx.fillText('Press M or ESC to close · ★ = quest · ◆ = Sun Shard', W / 2, my + mh + 48);
}

export function drawDialogue(ctx, W, H, s) {
  const d = s.dialogue;
  if (!d) return;
  const bw = Math.min(860, W - 80), bx = (W - bw) / 2, by = H - 196;
  ctx.fillStyle = 'rgba(18,24,20,0.9)'; rr(ctx, bx, by, bw, 150, 18); ctx.fill();
  ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, 150, 18); ctx.stroke();
  drawCharacter(ctx, bx + 66, by + 122, { color: d.color, hat: d.hat, dir: 1, scale: 1.05 });
  ctx.textAlign = 'left';
  ctx.font = '800 21px system-ui'; ctx.fillStyle = '#f6c453';
  ctx.fillText(d.name, bx + 128, by + 42);
  ctx.font = '600 19px system-ui'; ctx.fillStyle = '#fff8e7';
  wrapText(ctx, d.lines[d.idx], bx + 128, by + 78, bw - 168, 27);
  ctx.font = '700 14px system-ui'; ctx.fillStyle = 'rgba(255,248,231,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText(d.idx < d.lines.length - 1 ? '[E] next ▸' : '[E] close', bx + bw - 22, by + 132);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawTitle(ctx, W, H, s) {
  // dim + vignette over the live world behind
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(12,20,38,0.45)');
  g.addColorStop(0.55, 'rgba(12,20,38,0.18)');
  g.addColorStop(1, 'rgba(12,20,38,0.62)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(20,26,20,0.55)';
  ctx.fillText('AURALIS', W / 2 + 4, 168 + 4);
  const tg = ctx.createLinearGradient(0, 90, 0, 175);
  tg.addColorStop(0, '#ffe97a'); tg.addColorStop(1, '#e8a812');
  ctx.fillStyle = tg;
  ctx.fillText('AURALIS', W / 2, 168);
  ctx.font = '700 27px system-ui'; ctx.fillStyle = '#fff8e7';
  ctx.fillText('— The Five Relics —', W / 2, 212);
  ctx.font = '600 18px system-ui'; ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.fillText('An open-world adventure: 5 biomes · quests · monsters · day & night', W / 2, 252);

  const hasSave = s.hasSave;
  const opts = hasSave ? ['Continue Adventure', 'New Adventure', 'How to Play'] : ['Begin Adventure', 'How to Play'];
  s.titleOpts = opts;
  opts.forEach((label, i) => {
    const bw = 360, bx = W / 2 - bw / 2, by = 330 + i * 74;
    const sel = s.titleSel === i;
    ctx.fillStyle = sel ? 'rgba(246,196,83,0.95)' : 'rgba(16,22,18,0.72)';
    rr(ctx, bx, by, bw, 58, 29); ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, 58, 29); ctx.stroke(); }
    ctx.font = '800 23px system-ui';
    ctx.fillStyle = sel ? '#5c3d05' : '#fff8e7';
    ctx.fillText(label, W / 2, by + 38);
  });
  ctx.font = '600 15px system-ui'; ctx.fillStyle = 'rgba(255,248,231,0.85)';
  ctx.fillText('↑↓ choose · ENTER confirm · WASD move · SPACE attack · E talk · M map', W / 2, H - 42);
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(10,16,26,0.72)'; ctx.fillRect(0, 0, W, H);
  const bw = 640, bh = 520, bx = (W - bw) / 2, by = (H - bh) / 2;
  ctx.fillStyle = 'rgba(18,24,20,0.95)'; rr(ctx, bx, by, bw, bh, 20); ctx.fill();
  ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, bh, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 34px system-ui'; ctx.fillStyle = '#ffe97a';
  ctx.fillText('How to Play', W / 2, by + 56);
  const rows = [
    ['WASD / Arrows', 'Move around the open world'],
    ['SHIFT', 'Sprint (uses stamina)'],
    ['SPACE / J', 'Swing your sword'],
    ['E', 'Talk to villagers · advance dialogue'],
    ['Q', 'Drink a healing potion'],
    ['M', 'World map'],
    ['H', 'This help screen'],
    ['ESC', 'Pause / close'],
  ];
  ctx.font = '600 18px system-ui';
  rows.forEach(([k, v], i) => {
    const y = by + 112 + i * 38;
    ctx.textAlign = 'right'; ctx.fillStyle = '#f6c453'; ctx.font = '800 18px system-ui';
    ctx.fillText(k, bx + 230, y);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff8e7'; ctx.font = '600 18px system-ui';
    ctx.fillText(v, bx + 256, y);
  });
  ctx.textAlign = 'center'; ctx.font = '600 16px system-ui'; ctx.fillStyle = 'rgba(255,248,231,0.9)';
  ctx.fillText('Follow the gold ★ quest marker. Explore all five biomes,', W / 2, by + bh - 74);
  ctx.fillText('level up, and defeat the Frost Guardian to restore the dawn!', W / 2, by + bh - 48);
}

export function drawEnd(ctx, W, H, s, won) {
  ctx.fillStyle = won ? 'rgba(24,32,16,0.55)' : 'rgba(40,10,10,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui';
  ctx.fillStyle = won ? '#ffe97a' : '#ff9a9a';
  ctx.fillText(won ? 'DAWN RESTORED!' : 'YOU FELL…', W / 2, 190);
  ctx.font = '600 20px system-ui'; ctx.fillStyle = '#fff8e7';
  ctx.fillText(won
    ? 'The relics shine again over Auralis. The village celebrates you, hero!'
    : 'The wilds of Auralis claim another wanderer. Rise and try again!', W / 2, 236);
  const st = s.stats;
  const lines = [
    `Level reached: ${s.player.level}`,
    `Monsters defeated: ${st.kills}`,
    `Coins gathered: ${s.player.coins}   Gems: ${s.player.gems}`,
    `Quests completed: ${Math.min(s.questIdx, QUESTS.length)} / ${QUESTS.length}`,
    `Time adventuring: ${Math.floor(st.playSeconds / 60)}m ${Math.floor(st.playSeconds % 60)}s`,
  ];
  ctx.font = '700 21px system-ui';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 310 + i * 40));
  ctx.font = '800 22px system-ui'; ctx.fillStyle = '#f6c453';
  ctx.fillText(won ? 'Press ENTER to keep exploring (free roam)' : 'Press ENTER to respawn in the village', W / 2, 310 + lines.length * 40 + 44);
}
