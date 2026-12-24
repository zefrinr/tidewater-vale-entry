// Procedural canvas painting for Tidewater Vale: meadows, the river,
// roads, landmarks, villagers, the courier and the brass runabout.
// Everything is drawn from shapes; there are no image assets.

import { WORLD, LANDMARKS, RIVER, ROADS, HOUSES, makeRng } from './world.js';

const TAU = Math.PI * 2;

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function label(ctx, text, x, y, size = 17, color = '#fff8e7') {
  ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(43,32,18,0.75)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// --- ground ---------------------------------------------------------------

export function paintGround(ctx, view, t) {
  // Meadow base with soft biome washes: snow north-west, dunes south-east,
  // orchard green, harbor sand.
  const g = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  g.addColorStop(0, '#a8d08d');
  g.addColorStop(0.45, '#8fce7a');
  g.addColorStop(1, '#cfe08a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ellipse(ctx, 420, 320, 620, 430, 'rgba(234,246,255,0.85)');
  ellipse(ctx, 420, 300, 430, 300, 'rgba(255,255,255,0.9)');
  ellipse(ctx, 2900, 2250, 760, 520, 'rgba(233,196,106,0.75)');
  ellipse(ctx, 3150, 1050, 560, 620, 'rgba(244,222,168,0.8)');
  ellipse(ctx, 1320, 640, 430, 330, 'rgba(127,176,105,0.45)');
  ellipse(ctx, 2050, 2050, 430, 340, 'rgba(255,183,3,0.16)');
  ellipse(ctx, 1180, 1980, 420, 320, 'rgba(157,78,221,0.13)');

  // Grass tufts and wildflowers, deterministic and only inside the view.
  const rng = makeRng(4242);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w;
    const y = rng() * WORLD.h;
    const kind = rng();
    if (x < view.x - 40 || x > view.x + view.w + 40 || y < view.y - 40 || y > view.y + view.h + 40) continue;
    if (kind < 0.62) {
      ctx.strokeStyle = 'rgba(62,120,52,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y - 8);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 6, y - 9);
      ctx.stroke();
    } else {
      const colors = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff', '#ff9770'];
      ellipse(ctx, x, y, 4, 4, colors[(kind * 997) % colors.length | 0]);
      ellipse(ctx, x, y, 1.8, 1.8, '#fff3b0');
    }
  }
}

function strokePath(ctx, pts, width, color, dash = null) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[i - 1];
    const mx = (prev.x + p.x) / 2;
    const my = (prev.y + p.y) / 2;
    ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function paintRiverAndRoads(ctx, t) {
  // Roads first (dirt with a pale centre), then the river over them, then
  // the bridge deck back over the river.
  for (const road of ROADS) {
    strokePath(ctx, road, 54, '#c9a876');
    strokePath(ctx, road, 44, '#dfc08e');
    strokePath(ctx, road, 3, 'rgba(255,248,220,0.55)', [16, 22]);
  }
  strokePath(ctx, RIVER, 150, '#7fc8bc');
  strokePath(ctx, RIVER, 128, '#4fb3c9');
  strokePath(ctx, RIVER, 92, '#35a3c4');
  // Moving sparkle strokes on the water.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i];
    const b = RIVER[i + 1];
    for (let k = 0; k < 5; k++) {
      const f = ((k / 5) + (t * 0.03) % 0.2) % 1;
      const x = a.x + (b.x - a.x) * f + Math.sin(t + k * 2.1) * 18;
      const y = a.y + (b.y - a.y) * f;
      ctx.beginPath();
      ctx.moveTo(x - 16, y);
      ctx.quadraticCurveTo(x, y - 5, x + 16, y);
      ctx.stroke();
    }
  }
  // Copper Bridge deck.
  const bx = 1880;
  const by = 1320;
  roundRect(ctx, bx - 150, by - 34, 300, 68, 14, '#b87333');
  roundRect(ctx, bx - 150, by - 26, 300, 52, 10, '#d99a5c');
  ctx.strokeStyle = 'rgba(90,50,20,0.55)';
  ctx.lineWidth = 3;
  for (let x = bx - 140; x <= bx + 140; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, by - 26);
    ctx.lineTo(x, by + 26);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#8c5a2b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(bx - 150, by + side * 36);
    ctx.quadraticCurveTo(bx, by + side * 52, bx + 150, by + side * 36);
    ctx.stroke();
    for (let x = bx - 140; x <= bx + 140; x += 35) {
      ellipse(ctx, x, by + side * (40 + Math.cos((x - bx) / 150 * Math.PI / 2) * 8), 5, 5, '#6f451f');
    }
  }
}

// --- flora ----------------------------------------------------------------

export function paintFlora(ctx, flora, view, t) {
  for (const f of flora) {
    if (f.x < view.x - 90 || f.x > view.x + view.w + 90 || f.y < view.y - 120 || f.y > view.y + view.h + 90) continue;
    const sway = Math.sin(t * 1.3 + f.x * 0.01 + f.y * 0.013) * 2.2;
    ellipse(ctx, f.x + 8, f.y + 6, 26 * f.s, 10 * f.s, 'rgba(40,80,40,0.25)');
    if (f.kind === 'pine') {
      ctx.fillStyle = '#6f451f';
      ctx.fillRect(f.x - 4 * f.s, f.y - 16 * f.s, 8 * f.s, 20 * f.s);
      for (let i = 0; i < 3; i++) {
        const w = (44 - i * 11) * f.s;
        const y = f.y - 14 * f.s - i * 26 * f.s;
        ctx.fillStyle = ['#2d6a4f', '#40916c', '#52b788'][i];
        ctx.beginPath();
        ctx.moveTo(f.x - w / 2 + sway * i * 0.4, y);
        ctx.lineTo(f.x + sway * (i + 1) * 0.4, y - 40 * f.s);
        ctx.lineTo(f.x + w / 2 + sway * i * 0.4, y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (f.kind === 'palm') {
      ctx.strokeStyle = '#8c5a2b';
      ctx.lineWidth = 7 * f.s;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo(f.x + 10 * f.s, f.y - 34 * f.s, f.x + 18 * f.s + sway, f.y - 58 * f.s);
      ctx.stroke();
      ctx.strokeStyle = '#40916c';
      ctx.lineWidth = 5 * f.s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.4;
        ctx.beginPath();
        ctx.moveTo(f.x + 18 * f.s + sway, f.y - 58 * f.s);
        ctx.quadraticCurveTo(
          f.x + 18 * f.s + Math.cos(a) * 30 * f.s,
          f.y - 58 * f.s + Math.sin(a) * 16 * f.s - 12 * f.s,
          f.x + 18 * f.s + Math.cos(a) * 46 * f.s,
          f.y - 58 * f.s + Math.sin(a) * 26 * f.s + 8 * f.s,
        );
        ctx.stroke();
      }
    } else if (f.kind === 'cactus') {
      ctx.fillStyle = '#2d6a4f';
      roundRect(ctx, f.x - 9 * f.s, f.y - 52 * f.s, 18 * f.s, 56 * f.s, 9 * f.s, '#2d6a4f');
      roundRect(ctx, f.x - 26 * f.s, f.y - 38 * f.s, 12 * f.s, 26 * f.s, 6 * f.s, '#40916c');
      roundRect(ctx, f.x + 14 * f.s, f.y - 44 * f.s, 12 * f.s, 30 * f.s, 6 * f.s, '#40916c');
      ellipse(ctx, f.x, f.y - 56 * f.s, 6 * f.s, 6 * f.s, '#ff8fab');
    } else {
      ctx.fillStyle = '#7f5539';
      ctx.fillRect(f.x - 5 * f.s, f.y - 22 * f.s, 10 * f.s, 26 * f.s);
      const greens = ['#40916c', '#52b788', '#74c69d'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + f.hue * 3;
        ellipse(ctx, f.x + Math.cos(a) * 20 * f.s + sway, f.y - 44 * f.s + Math.sin(a) * 14 * f.s, 26 * f.s, 22 * f.s, greens[i % 3]);
      }
      ellipse(ctx, f.x + sway, f.y - 52 * f.s, 30 * f.s, 25 * f.s, '#5aa469');
      if (f.hue > 0.72) {
        for (let i = 0; i < 6; i++) ellipse(ctx, f.x + Math.cos(i * 2.4) * 24 * f.s, f.y - 48 * f.s + Math.sin(i * 2.4) * 16 * f.s, 4, 4, '#ffb703');
      }
    }
  }
}

// --- buildings & landmarks --------------------------------------------------

function paintHouse(ctx, h, t) {
  ellipse(ctx, h.x + 10, h.y + h.h / 2 + 8, h.w * 0.62, 16, 'rgba(40,60,30,0.28)');
  roundRect(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 6, h.wall);
  // Pitched roof with ridge and shingle lines.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 12, h.y - h.h / 2 + 6);
  ctx.lineTo(h.x, h.y - h.h / 2 - 40);
  ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const y = h.y - h.h / 2 + 6 - i * 10;
    const inset = i * (h.w / 8);
    ctx.beginPath();
    ctx.moveTo(h.x - h.w / 2 - 12 + inset, y);
    ctx.lineTo(h.x + h.w / 2 + 12 - inset, y);
    ctx.stroke();
  }
  roundRect(ctx, h.x + h.w * 0.24, h.y - h.h / 2 - 34, 16, 30, 3, '#9c6644');
  const puff = (t * 0.35 + h.x * 0.01) % 1;
  ellipse(ctx, h.x + h.w * 0.24 + 8 + puff * 14, h.y - h.h / 2 - 44 - puff * 30, 7 + puff * 9, 6 + puff * 7, `rgba(255,255,255,${0.55 - puff * 0.45})`);
  roundRect(ctx, h.x - 13, h.y + h.h / 2 - 42, 26, 42, 10, '#6f451f');
  ellipse(ctx, h.x + 7, h.y + h.h / 2 - 20, 3, 3, '#ffd166');
  for (const dx of [-h.w * 0.32, h.w * 0.32]) {
    roundRect(ctx, h.x + dx - 11, h.y - 12, 22, 24, 4, '#ffe9a8');
    ctx.strokeStyle = '#8c5a2b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(h.x + dx - 11, h.y - 12, 22, 24);
    ctx.beginPath();
    ctx.moveTo(h.x + dx, h.y - 12);
    ctx.lineTo(h.x + dx, h.y + 12);
    ctx.stroke();
  }
}

export function paintLandmark(ctx, lm, t, state) {
  const { x, y } = lm;
  if (lm.kind === 'village') {
    for (const h of HOUSES.slice(0, 6)) paintHouse(ctx, h, t);
    // Village well and bunting.
    ellipse(ctx, x, y + 40, 34, 20, '#8d99ae');
    ellipse(ctx, x, y + 36, 26, 14, '#35a3c4');
    for (let i = 0; i < 9; i++) {
      const bx = x - 190 + i * 47;
      const by = y - 150 + Math.sin(i * 0.8) * 10;
      ctx.fillStyle = ['#e4572e', '#f2a541', '#7fb069', '#457b9d', '#9d4edd'][i % 5];
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 22, by + 3);
      ctx.lineTo(bx + 11, by + 24);
      ctx.closePath();
      ctx.fill();
    }
  } else if (lm.kind === 'posthouse') {
    paintHouse(ctx, { x, y, w: 150, h: 110, roof: '#e4572e', wall: '#fff3d6' }, t);
    roundRect(ctx, x - 62, y - 108, 124, 30, 8, '#7f5539');
    label(ctx, 'POST HOUSE', x, y - 86, 19, '#ffe9a8');
    // Parcel stack and a waiting hand-cart.
    for (let i = 0; i < 3; i++) roundRect(ctx, x + 92, y + 30 - i * 24, 40, 24, 3, ['#d9a05b', '#c98d45', '#e5b877'][i]);
    ellipse(ctx, x - 108, y + 58, 16, 16, '#5a3d1e');
    ellipse(ctx, x - 108, y + 58, 7, 7, '#d9c7a7');
    roundRect(ctx, x - 142, y + 18, 68, 30, 5, '#9c6644');
  } else if (lm.kind === 'windmill') {
    ellipse(ctx, x + 12, y + 66, 70, 16, 'rgba(40,60,30,0.28)');
    ctx.fillStyle = '#e9dcc3';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 66);
    ctx.lineTo(x - 26, y - 92);
    ctx.lineTo(x + 26, y - 92);
    ctx.lineTo(x + 44, y + 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9d0208';
    ctx.beginPath();
    ctx.moveTo(x - 36, y - 88);
    ctx.lineTo(x, y - 138);
    ctx.lineTo(x + 36, y - 88);
    ctx.closePath();
    ctx.fill();
    roundRect(ctx, x - 14, y + 22, 28, 44, 12, '#6f451f');
    roundRect(ctx, x - 11, y - 62, 22, 26, 4, '#ffe9a8');
    const rot = t * 0.55;
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      ctx.save();
      ctx.translate(x, y - 96);
      ctx.rotate(a);
      roundRect(ctx, -6, -118, 34, 112, 8, 'rgba(255,248,231,0.92)');
      ctx.strokeStyle = '#b08968';
      ctx.lineWidth = 3;
      ctx.strokeRect(-6, -118, 34, 112);
      ctx.restore();
    }
    ellipse(ctx, x, y - 96, 11, 11, '#7f5539');
  } else if (lm.kind === 'orchard') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.4;
      const tx = x + Math.cos(a) * 118;
      const ty = y + Math.sin(a) * 92;
      ellipse(ctx, tx + 6, ty + 8, 30, 11, 'rgba(40,80,40,0.25)');
      ctx.fillStyle = '#7f5539';
      ctx.fillRect(tx - 5, ty - 24, 10, 28);
      ellipse(ctx, tx, ty - 52, 42, 34, '#40916c');
      ellipse(ctx, tx - 18, ty - 66, 28, 23, '#52b788');
      ellipse(ctx, tx + 20, ty - 64, 26, 21, '#74c69d');
    }
    roundRect(ctx, x - 58, y + 118, 116, 28, 8, '#7f5539');
    label(ctx, 'STARFRUIT', x, y + 138, 17, '#ffe9a8');
  } else if (lm.kind === 'lighthouse') {
    ellipse(ctx, x, y + 96, 96, 24, 'rgba(60,60,80,0.3)');
    ellipse(ctx, x, y + 84, 120, 40, '#cdbfa3');
    for (let i = 0; i < 5; i++) {
      const wTop = 34 - i * 3;
      const wBot = 40 - i * 3;
      const yTop = y + 70 - (i + 1) * 42;
      ctx.fillStyle = i % 2 ? '#f8f4ec' : '#e63946';
      ctx.beginPath();
      ctx.moveTo(x - wBot, yTop + 42);
      ctx.lineTo(x - wTop, yTop);
      ctx.lineTo(x + wTop, yTop);
      ctx.lineTo(x + wBot, yTop + 42);
      ctx.closePath();
      ctx.fill();
    }
    roundRect(ctx, x - 24, y - 176, 48, 38, 6, '#2b2d42');
    const beam = 0.55 + Math.sin(t * 1.6) * 0.2;
    ellipse(ctx, x, y - 157, 15, 15, `rgba(255,224,130,${beam + 0.35})`);
    ctx.fillStyle = `rgba(255,224,130,${beam * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(x, y - 157);
    ctx.lineTo(x - 330, y - 230 + Math.sin(t * 0.7) * 40);
    ctx.lineTo(x - 330, y - 84 + Math.sin(t * 0.7) * 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath();
    ctx.moveTo(x - 32, y - 174);
    ctx.lineTo(x, y - 212);
    ctx.lineTo(x + 32, y - 174);
    ctx.closePath();
    ctx.fill();
    roundRect(ctx, x - 12, y + 30, 24, 40, 10, '#2b2d42');
  } else if (lm.kind === 'harbor') {
    for (const h of HOUSES.slice(6)) paintHouse(ctx, h, t);
    // Pier, crates and two bobbing boats.
    roundRect(ctx, x + 60, y - 16, 250, 34, 8, '#9c6644');
    ctx.strokeStyle = 'rgba(70,45,20,0.6)';
    ctx.lineWidth = 3;
    for (let px = x + 76; px < x + 300; px += 30) {
      ctx.beginPath();
      ctx.moveTo(px, y - 16);
      ctx.lineTo(px, y + 18);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) roundRect(ctx, x - 120 + i * 42, y + 66 - (i % 2) * 26, 38, 30, 3, ['#d9a05b', '#b08968', '#c98d45', '#e5b877'][i]);
    for (const [bx, by, hull, sail] of [[x + 210, y - 96, '#e4572e', '#fff8e7'], [x + 300, y + 86, '#457b9d', '#ffe9a8']]) {
      const bob = Math.sin(t * 1.8 + bx * 0.01) * 5;
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(bx - 58, by + bob);
      ctx.lineTo(bx + 58, by + bob);
      ctx.lineTo(bx + 38, by + 30 + bob);
      ctx.lineTo(bx - 38, by + 30 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6f451f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx, by + bob);
      ctx.lineTo(bx, by - 88 + bob);
      ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath();
      ctx.moveTo(bx + 4, by - 84 + bob);
      ctx.lineTo(bx + 4, by - 8 + bob);
      ctx.lineTo(bx + 50, by - 8 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.moveTo(bx, by - 88 + bob);
      ctx.lineTo(bx + 30, by - 80 + bob);
      ctx.lineTo(bx, by - 72 + bob);
      ctx.closePath();
      ctx.fill();
    }
  } else if (lm.kind === 'falls') {
    ellipse(ctx, x, y + 90, 170, 54, '#8ecae6');
    ellipse(ctx, x, y + 84, 132, 40, '#bde0fe');
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(x - 150, y + 80);
    ctx.lineTo(x - 90, y - 130);
    ctx.lineTo(x + 90, y - 130);
    ctx.lineTo(x + 150, y + 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8b6c4';
    ctx.beginPath();
    ctx.moveTo(x - 90, y - 130);
    ctx.lineTo(x, y - 190);
    ctx.lineTo(x + 90, y - 130);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const fx = x - 48 + i * 32;
      const grad = ctx.createLinearGradient(0, y - 120, 0, y + 84);
      grad.addColorStop(0, 'rgba(189,224,254,0.95)');
      grad.addColorStop(1, 'rgba(255,255,255,0.75)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx, y - 124 + ((t * 90 + i * 37) % 18), 20, 208);
    }
    for (let i = 0; i < 7; i++) {
      const mx = x - 90 + i * 30 + Math.sin(t * 2 + i) * 8;
      ellipse(ctx, mx, y + 78 + Math.cos(t * 1.7 + i) * 6, 26, 13, 'rgba(255,255,255,0.65)');
    }
    // Rainbow in the mist.
    const bands = ['rgba(230,57,70,0.4)', 'rgba(242,165,65,0.4)', 'rgba(255,209,102,0.45)', 'rgba(127,176,105,0.4)', 'rgba(69,123,157,0.4)'];
    bands.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(x, y + 70, 150 - i * 10, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    });
  } else if (lm.kind === 'shrine') {
    ellipse(ctx, x, y + 60, 190, 60, 'rgba(120,90,40,0.25)');
    ellipse(ctx, x, y + 40, 165, 52, '#e9dcc3');
    // Torii-like gate in the vale's own style: two posts, double lintel.
    ctx.fillStyle = '#c1443c';
    ctx.fillRect(x - 86, y - 120, 18, 190);
    ctx.fillRect(x + 68, y - 120, 18, 190);
    roundRect(ctx, x - 118, y - 148, 236, 22, 9, '#c1443c');
    roundRect(ctx, x - 96, y - 104, 192, 15, 7, '#a83a34');
    // Nine lanterns in a ring; lit ones glow (state.lanterns 0..9).
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU - Math.PI / 2;
      const lx = x + Math.cos(a) * 128;
      const ly = y + 26 + Math.sin(a) * 58;
      const lit = state && i < state.lanterns;
      ctx.strokeStyle = '#6f451f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 22);
      ctx.lineTo(lx, ly - 14);
      ctx.stroke();
      if (lit) ellipse(ctx, lx, ly - 26, 30 + Math.sin(t * 3 + i) * 4, 30, 'rgba(255,183,3,0.35)');
      roundRect(ctx, lx - 13, ly - 42, 26, 32, 9, lit ? '#ffd166' : '#d9c7a7');
      ctx.strokeStyle = '#9c6644';
      ctx.lineWidth = 2;
      ctx.strokeRect(lx - 13, ly - 42, 26, 32);
      roundRect(ctx, lx - 16, ly - 50, 32, 9, 4, '#7f5539');
    }
  } else if (lm.kind === 'market') {
    for (let i = 0; i < 5; i++) {
      const sx = x - 190 + i * 96;
      const sy = y + (i % 2 ? 54 : -30);
      roundRect(ctx, sx - 42, sy, 84, 44, 5, '#9c6644');
      const stripe = ['#9d4edd', '#e4572e', '#457b9d', '#f2a541', '#7fb069'][i];
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = k % 2 ? '#fff8e7' : stripe;
        ctx.beginPath();
        ctx.moveTo(sx - 52 + k * 21, sy - 6);
        ctx.lineTo(sx - 42 + k * 21, sy - 40);
        ctx.lineTo(sx - 21 + k * 21, sy - 40);
        ctx.lineTo(sx - 31 + k * 21, sy - 6);
        ctx.closePath();
        ctx.fill();
      }
      for (let k = 0; k < 4; k++) ellipse(ctx, sx - 28 + k * 19, sy + 16, 8, 8, ['#ff9770', '#ffd166', '#c77dff', '#90e0ef'][k]);
    }
    roundRect(ctx, x - 84, y - 150, 168, 32, 9, '#5a189a');
    label(ctx, 'CINDER MARKET', x, y - 127, 19, '#ffe9a8');
  } else if (lm.kind === 'snowcap') {
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.moveTo(x - 230, y + 150);
    ctx.lineTo(x, y - 190);
    ctx.lineTo(x + 230, y + 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - 84, y - 66);
    ctx.lineTo(x, y - 190);
    ctx.lineTo(x + 84, y - 66);
    ctx.lineTo(x + 40, y - 92);
    ctx.lineTo(x, y - 60);
    ctx.lineTo(x - 42, y - 94);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,200,0.5)';
    ctx.lineWidth = 4;
    for (const dx of [-120, -50, 60, 130]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.3, y - 90);
      ctx.lineTo(x + dx, y + 140);
      ctx.stroke();
    }
    // Festival flagpole; the flag flies once raised.
    ctx.strokeStyle = '#6f451f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 150);
    ctx.lineTo(x, y - 262);
    ctx.stroke();
    if (state && state.flagRaised) {
      const wave = Math.sin(t * 6) * 7;
      ctx.fillStyle = '#e4572e';
      ctx.beginPath();
      ctx.moveTo(x, y - 262);
      ctx.quadraticCurveTo(x + 44, y - 252 + wave, x + 88, y - 240 + wave);
      ctx.quadraticCurveTo(x + 44, y - 228 + wave, x, y - 222);
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, x + 34, y - 242 + wave * 0.6, 10, 10, '#ffd166');
    }
  } else if (lm.kind === 'dunes') {
    for (let i = 0; i < 5; i++) {
      const dx = x - 260 + i * 130;
      const dy = y + (i % 2 ? 70 : -40);
      ctx.fillStyle = i % 2 ? '#e9c46a' : '#f4d58d';
      ctx.beginPath();
      ctx.moveTo(dx - 150, dy + 70);
      ctx.quadraticCurveTo(dx, dy - 90, dx + 150, dy + 70);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,130,50,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dx - 20, dy - 52);
      ctx.quadraticCurveTo(dx + 50, dy - 20, dx + 110, dy + 52);
      ctx.stroke();
    }
    // A buried brass bell poking out of the sand.
    ellipse(ctx, x + 40, y + 30, 44, 20, '#c98d45');
    roundRect(ctx, x + 8, y - 26, 64, 58, 26, '#d9a441');
    ellipse(ctx, x + 40, y - 34, 12, 12, '#b87333');
  }
  if (lm.kind !== 'bridge') label(ctx, lm.name, x, y - lm.r - 26, 19);
}

// --- people & vehicle -------------------------------------------------------

export function paintPerson(ctx, p, t, opts = {}) {
  const bob = p.moving ? Math.abs(Math.sin(t * 11 + (p.phase || 0))) * 4 : Math.sin(t * 2 + (p.phase || 0)) * 1.2;
  const x = p.x;
  const y = p.y - bob;
  ellipse(ctx, p.x + 4, p.y + 22, 20, 7, 'rgba(40,60,30,0.3)');
  // Legs stepping.
  ctx.strokeStyle = '#3d405b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const step = p.moving ? Math.sin(t * 11 + (p.phase || 0)) * 9 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8);
  ctx.lineTo(x - 6 + step, p.y + 22);
  ctx.moveTo(x + 5, y + 8);
  ctx.lineTo(x + 6 - step, p.y + 22);
  ctx.stroke();
  // Coat / dress body in the person's colour.
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 14);
  ctx.quadraticCurveTo(x - 17, y - 16, x - 9, y - 22);
  ctx.lineTo(x + 9, y - 22);
  ctx.quadraticCurveTo(x + 17, y - 16, x + 15, y + 14);
  ctx.closePath();
  ctx.fill();
  // Arms swinging opposite the legs.
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 16);
  ctx.lineTo(x - 18 - step * 0.7, y + 4);
  ctx.moveTo(x + 12, y - 16);
  ctx.lineTo(x + 18 + step * 0.7, y + 4);
  ctx.stroke();
  // Head, hair cap and a cheerful face toward travel direction.
  ellipse(ctx, x, y - 34, 13, 14, '#f2c09a');
  ctx.fillStyle = opts.hair || '#5a3d1e';
  ctx.beginPath();
  ctx.arc(x, y - 38, 13.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  const fx = (p.faceX || 0) * 4;
  ellipse(ctx, x - 4.5 + fx, y - 33, 1.8, 2.4, '#2b2d42');
  ellipse(ctx, x + 4.5 + fx, y - 33, 1.8, 2.4, '#2b2d42');
  ctx.strokeStyle = '#9c6644';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + fx, y - 28, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (opts.satchel) {
    roundRect(ctx, x + 10, y - 12, 20, 18, 4, '#9c6644');
    roundRect(ctx, x + 10, y - 12, 20, 8, 4, '#7f5539');
    ellipse(ctx, x + 20, y - 4, 3, 3, '#ffd166');
  }
  if (opts.parcel) roundRect(ctx, x - 26, y - 16, 22, 18, 3, '#d9a05b');
  if (opts.name) label(ctx, opts.name, x, y - 58, 15, '#ffffff');
}

export function paintRunabout(ctx, v, t) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.angle);
  ellipse(ctx, 6, 10, 62, 30, 'rgba(40,50,30,0.32)');
  // Wheels with brass hubs.
  for (const [wx, wy] of [[-38, -30], [38, -30], [-38, 30], [38, 30]]) {
    ellipse(ctx, wx, wy, 15, 15, '#2b2d42');
    ellipse(ctx, wx, wy, 7, 7, '#d9a441');
  }
  // Rounded brass-and-teal body.
  roundRect(ctx, -58, -30, 116, 60, 26, '#178582');
  roundRect(ctx, -58, -30, 116, 24, 20, '#1fa39c');
  roundRect(ctx, -26, -24, 58, 48, 16, '#0f5f5c');
  roundRect(ctx, -18, -18, 42, 36, 12, '#bde0fe');
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 4;
  ctx.strokeRect(-18, -18, 42, 36);
  // Lantern headlamps and a parcel rack.
  ellipse(ctx, 56, -18, 9, 9, '#ffd166');
  ellipse(ctx, 56, 18, 9, 9, '#ffd166');
  if (v.speed > 40) {
    ctx.fillStyle = 'rgba(255,224,130,0.28)';
    ctx.beginPath();
    ctx.moveTo(60, -20);
    ctx.lineTo(190, -52);
    ctx.lineTo(190, 52);
    ctx.lineTo(60, 20);
    ctx.closePath();
    ctx.fill();
  }
  roundRect(ctx, -56, -16, 24, 32, 5, '#9c6644');
  roundRect(ctx, -52, -12, 17, 24, 3, '#d9a05b');
  ctx.restore();
  if (v.parked) label(ctx, 'Brass Runabout — E to drive', v.x, v.y - 62, 16, '#ffe9a8');
}

export function paintMote(ctx, m, t) {
  if (m.taken) return;
  const bob = Math.sin(t * 2.6 + m.phase) * 6;
  ellipse(ctx, m.x, m.y + bob, 17 + Math.sin(t * 4 + m.phase) * 3, 17, 'rgba(255,209,102,0.3)');
  ellipse(ctx, m.x, m.y + bob, 7, 7, '#ffd166');
  ellipse(ctx, m.x - 2, m.y - 2 + bob, 2.6, 2.6, '#fff8e7');
}

export function paintStarfruit(ctx, f, t) {
  if (f.taken) return;
  const bob = Math.sin(t * 3 + f.phase) * 4;
  ellipse(ctx, f.x, f.y + bob, 24, 24, 'rgba(255,209,102,0.35)');
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2 + Math.sin(t + f.phase) * 0.2;
    const r = i % 2 ? 8 : 17;
    const px = f.x + Math.cos(a) * r;
    const py = f.y + bob + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e09f3e';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export { label, ellipse, roundRect, strokePath };
