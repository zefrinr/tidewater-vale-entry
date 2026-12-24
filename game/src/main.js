// Tidewater Vale — Courier of the Nine Lanterns.
// An original open-world courier game: one valley, twelve named landmarks,
// six tasks that cross it on foot and by brass runabout, a dotted route on
// the road network, a live minimap and a full parchment map (M).

import { WORLD, LANDMARKS, ROADS, RIVER, HOUSES, VILLAGERS, QUESTS, landmarkById, scatterFlora, scatterMotes, orchardFruit } from './world.js';
import { paintGround, paintRiverAndRoads, paintFlora, paintLandmark, paintPerson, paintRunabout, paintMote, paintStarfruit, label, ellipse, roundRect } from './render.js';
import { ValeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotMode = params.get('shot');

let W = 1280;
let H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const audio = new ValeAudio();
const flora = scatterFlora(seed);

const game = {
  state: 'title', // title | play | win
  t: 0,
  clock: 8 * 60, // minutes from midnight; the courier's day starts at 8:00
  elapsed: 0,
  score: 0,
  questIndex: 0,
  fruit: 0,
  lanterns: 0,
  flagRaised: false,
  mapOpen: false,
  paused: false,
  toast: '',
  toastUntil: 0,
  dialogue: null,
  waypoint: null,
  motes: scatterMotes(seed),
  starfruit: orchardFruit(),
  droveLens: false,
  finishedAt: 0,
};

const player = {
  x: 900, y: 1620, vx: 0, vy: 0, faceX: 0, faceY: 1,
  moving: false, phase: 0, color: '#e4572e', stamina: 1, inVehicle: false,
};
const vehicle = { x: 1010, y: 1580, angle: -0.4, speed: 0, parked: true };
const camera = { x: player.x, y: player.y, zoom: 1 };

const villagers = VILLAGERS.map((v, i) => ({
  ...v, x: v.home.x + 40, y: v.home.y + 30, tx: v.home.x, ty: v.home.y,
  wait: i * 1.7, moving: false, phase: i * 2.3, faceX: 0,
}));

const keys = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  audio.ensure();
  if (game.state === 'title' && (k === 'enter' || k === ' ')) startDay();
  else if (game.state === 'win' && (k === 'enter' || k === 'r')) resetDay();
  else if (game.state === 'play') {
    if (k === 'e' || k === 'f') interact();
    if (k === 'm' || k === 'tab') { e.preventDefault(); game.mapOpen = !game.mapOpen; }
    if (k === 'p') game.paused = !game.paused;
    if (k === 'r') resetDay();
    if (k === '+' || k === '=') camera.zoom = Math.min(1.5, camera.zoom + 0.1);
    if (k === '-') camera.zoom = Math.max(0.65, camera.zoom - 0.1);
  }
  if (k === 'm' && e.shiftKey) audio.toggleMute();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener('pointerdown', (e) => {
  audio.ensure();
  const mx = e.clientX;
  const my = e.clientY;
  if (game.state === 'title') { startDay(); return; }
  if (game.state === 'win') { resetDay(); return; }
  if (game.mapOpen) { game.mapOpen = false; return; }
  // Click the world to walk/drive there; click near yourself to interact.
  const wx = camera.x + (mx - W / 2) / camera.zoom;
  const wy = camera.y + (my - H / 2) / camera.zoom;
  if (Math.hypot(wx - player.x, wy - player.y) < 90) interact();
  else game.waypoint = { x: clamp(wx, 60, WORLD.w - 60), y: clamp(wy, 60, WORLD.h - 60) };
});

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function toast(text, seconds = 4.5) {
  game.toast = text;
  game.toastUntil = game.t + seconds;
  statusEl.textContent = text;
}

function startDay() {
  if (game.state !== 'title') return;
  game.state = 'play';
  toast('Task 1: ' + QUESTS[0].brief + '. Follow the dotted route!');
  audio.taskDone();
}

function resetDay() {
  game.state = 'play';
  game.questIndex = 0;
  game.fruit = 0;
  game.lanterns = 0;
  game.flagRaised = false;
  game.score = 0;
  game.elapsed = 0;
  game.clock = 8 * 60;
  game.motes = scatterMotes(seed);
  game.starfruit = orchardFruit();
  game.droveLens = false;
  player.x = 900; player.y = 1620; player.inVehicle = false;
  vehicle.x = 1010; vehicle.y = 1580; vehicle.speed = 0; vehicle.parked = true;
  toast('A new morning in Tidewater Vale. Task 1: ' + QUESTS[0].brief);
}

function currentQuest() { return QUESTS[game.questIndex] || null; }

function objective() {
  const q = currentQuest();
  if (!q) return null;
  if (q.need && game.fruit < q.need) return landmarkById(q.gatherAt);
  return landmarkById(q.at);
}

// --- route over the road network (Dijkstra on merged road points) ---------

const roadNodes = [];
const nodeIndex = new Map();
function nodeFor(p) {
  const key = p.x + ',' + p.y;
  if (!nodeIndex.has(key)) {
    nodeIndex.set(key, roadNodes.length);
    roadNodes.push({ x: p.x, y: p.y, edges: [] });
  }
  return nodeIndex.get(key);
}
for (const road of ROADS) {
  for (let i = 0; i < road.length - 1; i++) {
    const a = nodeFor(road[i]);
    const b = nodeFor(road[i + 1]);
    const w = dist(road[i], road[i + 1]);
    roadNodes[a].edges.push([b, w]);
    roadNodes[b].edges.push([a, w]);
  }
}

function computeRoute(from, to) {
  if (!to) return [];
  const nearest = (p) => roadNodes
    .map((n, i) => [dist(p, n), i])
    .sort((a, b) => a[0] - b[0])
    .slice(0, 3);
  const startLinks = nearest(from);
  const endLinks = nearest(to);
  const distTo = new Array(roadNodes.length).fill(Infinity);
  const prev = new Array(roadNodes.length).fill(-1);
  const open = [];
  for (const [d, i] of startLinks) { distTo[i] = d; open.push([d, i]); }
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [d, i] = open.shift();
    if (d > distTo[i]) continue;
    for (const [j, w] of roadNodes[i].edges) {
      if (d + w < distTo[j]) { distTo[j] = d + w; prev[j] = i; open.push([d + w, j]); }
    }
  }
  let best = -1;
  let bestCost = Infinity;
  for (const [d, i] of endLinks) {
    if (distTo[i] + d < bestCost) { bestCost = distTo[i] + d; best = i; }
  }
  if (best < 0 || !isFinite(bestCost)) return [from, to];
  const path = [];
  for (let i = best; i >= 0; i = prev[i]) path.unshift({ x: roadNodes[i].x, y: roadNodes[i].y });
  return [{ x: from.x, y: from.y }, ...path, { x: to.x, y: to.y }];
}

// --- collision --------------------------------------------------------------

function riverDistance(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i];
    const b = RIVER[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const f = clamp(((x - a.x) * dx + (y - a.y) * dy) / len2, 0, 1);
    best = Math.min(best, Math.hypot(x - (a.x + dx * f), y - (a.y + dy * f)));
  }
  return best;
}

function blocked(x, y, radius) {
  if (x < 50 || y < 50 || x > WORLD.w - 50 || y > WORLD.h - 50) return true;
  const onBridge = Math.abs(y - 1320) < 46 && x > 1700 && x < 2060;
  if (!onBridge && riverDistance(x, y) < 58 + radius * 0.4) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + radius && Math.abs(y - h.y) < h.h / 2 + radius) return true;
  }
  const solid = { posthouse: 62, windmill: 46, lighthouse: 44, shrine: 0, snowcap: 0 };
  for (const lm of LANDMARKS) {
    const r = solid[lm.id];
    if (r && Math.hypot(x - lm.x, y - lm.y) < r + radius) return true;
  }
  return false;
}

function moveActor(actor, dx, dy, radius) {
  if (!blocked(actor.x + dx, actor.y, radius)) actor.x += dx;
  if (!blocked(actor.x, actor.y + dy, radius)) actor.y += dy;
}

// --- interaction --------------------------------------------------------------

function nearLandmark(lm, extra = 46) {
  return lm && dist(player, lm) < lm.r + extra;
}

function interact() {
  if (game.state !== 'play' || game.paused) return;
  // Vehicle first: climb in or out.
  if (!player.inVehicle && dist(player, vehicle) < 96) {
    player.inVehicle = true;
    vehicle.parked = false;
    audio.door();
    toast('You climb into the brass runabout. WASD drives, E hops out.');
    return;
  }
  if (player.inVehicle && Math.abs(vehicle.speed) < 30) {
    // Still allow quest hand-in from the seat at the destination.
    const q = currentQuest();
    if (!(q && nearLandmark(landmarkById(q.at), 70))) {
      player.inVehicle = false;
      vehicle.parked = true;
      player.x = vehicle.x + 56;
      player.y = vehicle.y + 30;
      audio.door();
      toast('You hop out. The runabout ticks as it cools.');
      return;
    }
  }
  const q = currentQuest();
  if (q && nearLandmark(landmarkById(q.at), 70)) {
    if (q.need && game.fruit < q.need) {
      toast(`Mabel shakes her head: "${game.fruit} of ${q.need} starfruit, courier." The orchard hums to the north-east.`);
      audio.talk();
      return;
    }
    completeQuest(q);
    return;
  }
  for (const v of villagers) {
    if (dist(player, v) < 86) {
      game.dialogue = { name: v.name, line: v.line, until: game.t + 4 };
      audio.talk();
      return;
    }
  }
  toast('Nothing to do here — follow the dotted route, or press M for the map.', 2.6);
}

function completeQuest(q) {
  game.score += 300 + Math.max(0, 240 - Math.floor(game.elapsed / 6));
  if (q.id === 'shrine') game.lanterns = 9;
  if (q.id === 'lookout') game.flagRaised = true;
  if (q.id === 'lens' && player.inVehicle) { game.droveLens = true; game.score += 150; }
  game.questIndex++;
  audio.taskDone();
  const next = currentQuest();
  if (!next) {
    game.state = 'win';
    game.finishedAt = game.elapsed;
    game.score += game.motes.filter((m) => m.taken).length * 25;
    audio.festival();
    statusEl.textContent = 'The nine lanterns are lit. Festival!';
  } else {
    toast('✓ ' + q.done + '  Next: ' + next.brief, 6);
  }
}

// --- update -------------------------------------------------------------------

function update(dt) {
  game.t += dt;
  if (game.state !== 'play' || game.paused || game.mapOpen) return;
  game.elapsed += dt;
  game.clock += dt * 1.6; // a vale day in about nine real minutes

  let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if ((ix || iy) && game.waypoint) game.waypoint = null;
  if (!ix && !iy && game.waypoint) {
    const dx = game.waypoint.x - player.x;
    const dy = game.waypoint.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) game.waypoint = null;
    else { ix = dx / d; iy = dy / d; }
  }

  if (player.inVehicle) {
    const throttle = iy ? -iy : (game.waypoint ? 0.85 : 0);
    const steer = ix;
    vehicle.speed += throttle * 340 * dt;
    vehicle.speed -= vehicle.speed * 1.15 * dt;
    vehicle.speed = clamp(vehicle.speed, -170, 470);
    if (Math.abs(vehicle.speed) > 6) {
      vehicle.angle += steer * 1.9 * dt * Math.sign(vehicle.speed) * clamp(Math.abs(vehicle.speed) / 220, 0.35, 1);
      if (game.waypoint) {
        const want = Math.atan2(game.waypoint.y - vehicle.y, game.waypoint.x - vehicle.x);
        let diff = want - vehicle.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        vehicle.angle += clamp(diff, -2.2 * dt, 2.2 * dt);
      }
    }
    const vx = Math.cos(vehicle.angle) * vehicle.speed * dt;
    const vy = Math.sin(vehicle.angle) * vehicle.speed * dt;
    const beforeX = vehicle.x;
    const beforeY = vehicle.y;
    moveActor(vehicle, vx, vy, 34);
    const intended = Math.abs(vx) + Math.abs(vy);
    const moved = Math.abs(vehicle.x - beforeX) + Math.abs(vehicle.y - beforeY);
    if (intended > 0.01 && moved < intended * 0.35) vehicle.speed *= 0.55;
    player.x = vehicle.x;
    player.y = vehicle.y;
    player.moving = Math.abs(vehicle.speed) > 12;
    audio.engine(Math.abs(vehicle.speed) / 470);
  } else {
    const sprint = (keys.has('shift')) && player.stamina > 0.02 && (ix || iy);
    const speed = sprint ? 330 : 205;
    player.stamina = clamp(player.stamina + (sprint ? -0.32 : 0.22) * dt, 0, 1);
    const len = Math.hypot(ix, iy) || 1;
    player.moving = Boolean(ix || iy);
    if (player.moving) {
      player.faceX = ix / len;
      player.faceY = iy / len;
      moveActor(player, (ix / len) * speed * dt, (iy / len) * speed * dt, 18);
    }
  }

  // Villagers amble around home.
  for (const v of villagers) {
    v.wait -= dt;
    const d = Math.hypot(v.tx - v.x, v.ty - v.y);
    if (d < 12) {
      v.moving = false;
      if (v.wait <= 0) {
        v.tx = v.home.x + (Math.sin(game.t * 0.7 + v.phase * 9) * 130);
        v.ty = v.home.y + (Math.cos(game.t * 0.53 + v.phase * 7) * 90);
        v.wait = 2.5 + (v.phase % 3);
      }
    } else {
      v.moving = true;
      v.faceX = (v.tx - v.x) / d;
      v.x += ((v.tx - v.x) / d) * 52 * dt;
      v.y += ((v.ty - v.y) / d) * 52 * dt;
    }
  }

  // Pickups.
  for (const m of game.motes) {
    if (!m.taken && dist(player, m) < 42) {
      m.taken = true;
      game.score += 25;
      audio.mote();
      toast('Golden mote gathered (+25). ' + game.motes.filter((x) => x.taken).length + ' of 24.', 2.4);
    }
  }
  const q = currentQuest();
  if (q && q.need) {
    for (const f of game.starfruit) {
      if (!f.taken && dist(player, f) < 52 && game.fruit < q.need + 2) {
        f.taken = true;
        game.fruit++;
        game.score += 60;
        audio.pickup();
        toast(game.fruit >= q.need
          ? 'That is ' + q.need + ' humming starfruit. Back to the Post House!'
          : 'Starfruit ' + game.fruit + ' of ' + q.need + ' — it hums softly.', 3);
      }
    }
  }

  camera.x += (player.x - camera.x) * Math.min(1, dt * 5);
  camera.y += (player.y - camera.y) * Math.min(1, dt * 5);
  camera.x = clamp(camera.x, W / 2 / camera.zoom - 240, WORLD.w - W / 2 / camera.zoom + 240);
  camera.y = clamp(camera.y, H / 2 / camera.zoom - 240, WORLD.h - H / 2 / camera.zoom + 240);
}

// --- drawing --------------------------------------------------------------------

function viewRect() {
  return {
    x: camera.x - W / 2 / camera.zoom,
    y: camera.y - H / 2 / camera.zoom,
    w: W / camera.zoom,
    h: H / camera.zoom,
  };
}

// Static valley (ground, river, roads, flora) painted once to an offscreen
// canvas; each frame blits only the visible slice, then the living things
// (landmark animation, people, vehicle, route) draw on top.
let staticLayer = null;
function buildStaticLayer() {
  staticLayer = document.createElement('canvas');
  staticLayer.width = WORLD.w;
  staticLayer.height = WORLD.h;
  const sctx = staticLayer.getContext('2d');
  paintGround(sctx, { x: 0, y: 0, w: WORLD.w, h: WORLD.h }, 0);
  paintRiverAndRoads(sctx, 0);
  paintFlora(sctx, flora, { x: 0, y: 0, w: WORLD.w, h: WORLD.h }, 0);
}

// Route cache: recompute only when the task changes or the courier has
// moved a good stretch, not every frame.
let routeCache = { key: '', points: [] };
function currentRoute(target) {
  if (!target) return [];
  const key = target.id + ':' + Math.round(player.x / 160) + ':' + Math.round(player.y / 160);
  if (routeCache.key !== key) routeCache = { key, points: computeRoute(player, target) };
  return routeCache.points;
}

function drawWorld() {
  const view = viewRect();
  if (!staticLayer) buildStaticLayer();
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = '#8fce7a';
  ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);
  ctx.drawImage(staticLayer, view.x, view.y, view.w, view.h, view.x, view.y, view.w, view.h);

  // The dotted route to the current task, along real roads.
  const target = objective();
  if (game.state === 'play' && target) {
    const route = currentRoute(target);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 9;
    ctx.setLineDash([2, 26]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    route.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 6;
    ctx.lineDashOffset = -game.t * 46;
    ctx.beginPath();
    route.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // Pulsing objective beacon.
    const pulse = 1 + Math.sin(game.t * 3.4) * 0.16;
    ellipse(ctx, target.x, target.y - target.r - 74, 30 * pulse, 30 * pulse, 'rgba(255,209,102,0.4)');
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(target.x, target.y - target.r - 34);
    ctx.lineTo(target.x - 17, target.y - target.r - 72);
    ctx.lineTo(target.x + 17, target.y - target.r - 72);
    ctx.closePath();
    ctx.fill();
    label(ctx, '★', target.x, target.y - target.r - 78, 30, '#ffd166');
  }
  if (game.waypoint) {
    ellipse(ctx, game.waypoint.x, game.waypoint.y, 16 + Math.sin(game.t * 5) * 3, 16, 'rgba(69,123,157,0.45)');
    label(ctx, '⚑', game.waypoint.x, game.waypoint.y + 6, 24, '#ffffff');
  }

  const sorted = [...LANDMARKS].sort((a, b) => a.y - b.y);
  for (const lm of sorted) {
    if (lm.x < view.x - 420 || lm.x > view.x + view.w + 420 || lm.y < view.y - 460 || lm.y > view.y + view.h + 420) continue;
    paintLandmark(ctx, lm, game.t, game);
  }
  for (const m of game.motes) paintMote(ctx, m, game.t);
  if (currentQuest() && currentQuest().need) for (const f of game.starfruit) paintStarfruit(ctx, f, game.t);
  for (const v of villagers) paintPerson(ctx, v, game.t, { name: v.name });
  paintRunabout(ctx, vehicle, game.t);
  if (!player.inVehicle) {
    paintPerson(ctx, player, game.t, {
      satchel: true,
      parcel: game.questIndex === 1,
      name: 'You · Courier',
      hair: '#2b2d42',
    });
  }
  ctx.restore();
}

function panel(x, y, w, h, fill = 'rgba(43,32,18,0.82)') {
  roundRect(ctx, x, y, w, h, 16, fill);
  ctx.strokeStyle = 'rgba(255,217,140,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.stroke();
}

function clockText() {
  const mins = Math.floor(game.clock) % (24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return hh + ':' + mm;
}

function drawMinimap(x, y, w, h, big = false) {
  panel(x - 8, y - 8, w + 16, h + 16, 'rgba(250,240,214,0.94)');
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = '#a8d08d';
  ctx.fillRect(x, y, w, h);
  ellipse(ctx, sx(420), sy(320), w * 0.17, h * 0.17, '#eaf6ff');
  ellipse(ctx, sx(2900), sy(2250), w * 0.21, h * 0.2, '#e9c46a');
  ellipse(ctx, sx(3150), sy(1050), w * 0.16, h * 0.24, '#f4dea8');
  ctx.strokeStyle = '#35a3c4';
  ctx.lineWidth = big ? 13 : 7;
  ctx.beginPath();
  RIVER.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
  ctx.stroke();
  ctx.strokeStyle = '#dfc08e';
  ctx.lineWidth = big ? 7 : 4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
    ctx.stroke();
  }
  const target = objective();
  if (target && game.state === 'play') {
    const route = currentRoute(target);
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = big ? 5 : 3.4;
    ctx.setLineDash([2, big ? 13 : 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    route.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ellipse(ctx, sx(lm.x), sy(lm.y), big ? 8 : 5, big ? 8 : 5, lm.color);
    ctx.strokeStyle = '#fff8e7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx(lm.x), sy(lm.y), big ? 8 : 5, 0, Math.PI * 2);
    ctx.stroke();
    if (big) {
      ctx.font = '700 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3d2c14';
      ctx.fillText(lm.name, sx(lm.x), sy(lm.y) - 15);
    }
  }
  if (target) label(ctx, '★', sx(target.x), sy(target.y) - (big ? 30 : 15), big ? 30 : 20, '#e4572e');
  // Player arrow.
  const px = sx(player.x);
  const py = sy(player.y);
  const ang = player.inVehicle ? vehicle.angle : Math.atan2(player.faceY, player.faceX);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(ang);
  ctx.fillStyle = '#e4572e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(big ? 15 : 10, 0);
  ctx.lineTo(big ? -10 : -7, big ? -8 : -5.5);
  ctx.lineTo(big ? -10 : -7, big ? 8 : 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  label(ctx, big ? 'TIDEWATER VALE — MAP' : 'MAP · M', x + w / 2, y - 18, big ? 24 : 15, '#ffe9a8');
}

function drawHud() {
  const q = currentQuest();
  const target = objective();
  // Task card.
  panel(18, 18, 430, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(q ? `TASK ${game.questIndex + 1} OF ${QUESTS.length} · ${q.title.toUpperCase()}` : 'THE FESTIVAL', 38, 46);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '600 20px Georgia, serif';
  wrapText(q ? q.brief : 'All nine lanterns are lit.', 38, 74, 392, 24);
  if (target) {
    const d = Math.round(dist(player, target) / 10);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`★ ${target.name} · ${d} m ${player.inVehicle ? '· driving' : '· on foot'}`, 38, 124);
  }
  // Score / clock / motes.
  panel(18, 148, 430, 44);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 17px Georgia, serif';
  const motes = game.motes.filter((m) => m.taken).length;
  ctx.fillText(`☀ ${clockText()}   ✦ Score ${game.score}   ● Motes ${motes}/24${q && q.need ? `   ★ Fruit ${Math.min(game.fruit, q.need)}/${q.need}` : ''}`, 38, 176);
  // Stamina or speed.
  panel(18, H - 64, 300, 46);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 14px Georgia, serif';
  if (player.inVehicle) {
    ctx.fillText(`BRASS RUNABOUT · ${Math.round(Math.abs(vehicle.speed) * 0.22)} km/h`, 36, H - 36);
    roundRect(ctx, 190, H - 48, 108, 10, 5, 'rgba(255,255,255,0.25)');
    roundRect(ctx, 190, H - 48, 108 * clamp(Math.abs(vehicle.speed) / 470, 0, 1), 10, 5, '#ffd166');
  } else {
    ctx.fillText('STAMINA (Shift = sprint)', 36, H - 36);
    roundRect(ctx, 190, H - 48, 108, 10, 5, 'rgba(255,255,255,0.25)');
    roundRect(ctx, 190, H - 48, 108 * player.stamina, 10, 5, '#7fb069');
  }
  // Controls hint.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('WASD move · E interact / drive · M map · click to travel · P pause', W - 20, H - 20);
  ctx.textAlign = 'left';

  drawMinimap(W - 318, 44, 292, 212);

  // Interact prompt.
  let prompt = '';
  if (!player.inVehicle && dist(player, vehicle) < 96) prompt = 'E — drive the brass runabout';
  else if (q && nearLandmark(landmarkById(q.at), 70)) prompt = 'E — ' + q.action;
  else if (villagers.some((v) => dist(player, v) < 86)) prompt = 'E — talk';
  else if (player.inVehicle && Math.abs(vehicle.speed) < 30) prompt = 'E — hop out';
  if (prompt) {
    const w = 360;
    panel(W / 2 - w / 2, H - 122, w, 48, 'rgba(228,87,46,0.92)');
    label(ctx, prompt, W / 2, H - 91, 21, '#ffffff');
  }
  if (game.dialogue && game.t < game.dialogue.until) {
    panel(W / 2 - 330, H - 196, 660, 62);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(game.dialogue.name, W / 2 - 306, H - 170);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'italic 600 19px Georgia, serif';
    ctx.fillText('“' + game.dialogue.line + '”', W / 2 - 306, H - 144);
  } else if (game.toast && game.t < game.toastUntil) {
    panel(W / 2 - 400, H - 196, 800, 62);
    ctx.fillStyle = '#fff8e7';
    ctx.font = '600 19px Georgia, serif';
    ctx.textAlign = 'center';
    wrapText(game.toast, W / 2, H - 168, 760, 24, true);
    ctx.textAlign = 'left';
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    ctx.fillRect(0, 0, W, H);
    label(ctx, 'Paused — P to resume', W / 2, H / 2, 40, '#ffe9a8');
  }
}

function wrapText(text, x, y, maxWidth, lineHeight, centered = false) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, centered ? x : x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

function drawTitle() {
  drawWorld();
  ctx.fillStyle = 'rgba(24,32,28,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 470, 64, 940, 470, 'rgba(250,240,214,0.96)');
  label(ctx, 'TIDEWATER VALE', W / 2, 152, 72, '#9c3d1e');
  label(ctx, 'Courier of the Nine Lanterns', W / 2, 202, 34, '#386641');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3d2c14';
  ctx.font = '600 21px Georgia, serif';
  wrapText('One open valley, twelve landmarks, six tasks before the festival. Cross it on foot or in the brass runabout, follow the dotted route, gather golden motes, and light the nine lanterns at the shrine.', W / 2, 252, 800, 30, true);
  const rows = [
    '🗺  Map & route — minimap always on, M opens the parchment map',
    '🚶  On foot — WASD / arrows, Shift to sprint, E to talk and deliver',
    '🛺  By vehicle — E beside the brass runabout, WASD to drive',
    '★  Tasks — parcel, bridge, starfruit, lighthouse lens, flag, lanterns',
  ];
  ctx.font = '600 20px Georgia, serif';
  rows.forEach((row, i) => ctx.fillText(row, W / 2, 356 + i * 36));
  const pulse = 1 + Math.sin(game.t * 3) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 522);
  ctx.scale(pulse, pulse);
  roundRect(ctx, -190, -30, 380, 60, 30, '#e4572e');
  label(ctx, '▶  Start the courier day', 0, 8, 25, '#ffffff');
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawWin() {
  drawWorld();
  // Festival glow and rising lanterns.
  ctx.fillStyle = 'rgba(30,24,60,0.38)';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const lx = ((i * 173 + game.t * (14 + i % 5 * 4)) % (W + 120)) - 60;
    const ly = H - ((game.t * (26 + i % 7 * 5) + i * 97) % (H + 160)) + 60;
    ellipse(ctx, lx, ly, 20, 26, 'rgba(255,183,3,0.28)');
    roundRect(ctx, lx - 11, ly - 15, 22, 30, 9, i % 3 ? '#ffd166' : '#ff9770');
  }
  panel(W / 2 - 440, 92, 880, 430, 'rgba(250,240,214,0.97)');
  label(ctx, '🏮 THE NINE LANTERNS ARE LIT 🏮', W / 2, 176, 44, '#9c3d1e');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3d2c14';
  ctx.font = '600 22px Georgia, serif';
  wrapText('The festival opens over Tidewater Vale. Every parcel delivered, the lens fitted, the flag flying — and nine flames rising together over the shrine.', W / 2, 224, 760, 31, true);
  const mins = Math.floor(game.finishedAt / 60);
  const secs = Math.floor(game.finishedAt % 60);
  const motes = game.motes.filter((m) => m.taken).length;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillStyle = '#386641';
  ctx.fillText(`Score ${game.score}   ·   Day done in ${mins}:${String(secs).padStart(2, '0')}   ·   Motes ${motes}/24`, W / 2, 340);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = '#3d2c14';
  ctx.fillText(game.droveLens ? 'Bonus: you drove the lens crate to the lighthouse yourself. +150' : 'Tip: drive the lens crate yourself next day for a bonus.', W / 2, 384);
  roundRect(ctx, W / 2 - 190, 424, 380, 60, 30, '#e4572e');
  label(ctx, '↻  Courier another day (Enter)', W / 2, 462, 24, '#ffffff');
  ctx.textAlign = 'left';
}

function drawMapOverlay() {
  ctx.fillStyle = 'rgba(24,20,12,0.62)';
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(W - 140, 1080);
  const h = w * (WORLD.h / WORLD.w);
  drawMinimap(W / 2 - w / 2, H / 2 - h / 2 + 16, w, h, true);
  label(ctx, 'Dotted line = route to your task · ★ = destination · arrow = you · M / click to close', W / 2, H / 2 + h / 2 + 52, 19, '#ffe9a8');
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  if (game.state === 'title') drawTitle();
  else if (game.state === 'win') drawWin();
  else {
    drawWorld();
    drawHud();
    if (game.mapOpen) drawMapOverlay();
  }
  requestAnimationFrame(frame);
}

// --- screenshot staging (?shot=…) -------------------------------------------
// Real states of the real game, posed for the hand-in screenshots.
function stageShot(name) {
  game.state = 'play';
  if (name === 'title') {
    game.state = 'title';
    player.x = 900; player.y = 1620;
  } else if (name === 'cover') {
    game.questIndex = 1; // carrying the parcel to the harbor
    player.x = 1420; player.y = 1406;
    vehicle.x = 1010; vehicle.y = 1580;
    toast('✓ Parcel tucked under your arm. Next: carry it across Copper Bridge to Tidewater Harbor.', 30);
  } else if (name === 'drive') {
    game.questIndex = 3; // lens crate run
    player.inVehicle = true;
    vehicle.parked = false;
    vehicle.x = 1880; vehicle.y = 1320; vehicle.angle = 0.02; vehicle.speed = 380;
    player.x = vehicle.x; player.y = vehicle.y;
    toast('Driving the lens crate across Copper Bridge — the dotted route leads to the Lantern Lighthouse.', 30);
  } else if (name === 'map') {
    game.questIndex = 2;
    game.fruit = 2;
    player.x = 1320; player.y = 760;
    game.mapOpen = true;
  } else if (name === 'festival') {
    game.questIndex = QUESTS.length;
    game.lanterns = 9;
    game.flagRaised = true;
    game.score = 2485;
    game.finishedAt = 386;
    game.state = 'win';
    player.x = 2050; player.y = 2140;
  }
  camera.x = player.x;
  camera.y = player.y;
  game.t = 12.5;
  statusEl.textContent = 'Tidewater Vale — ' + name;
}
if (shotMode) stageShot(shotMode);

// Play-test / tooling handle: the same objects the game itself uses.
window.__vale = { game, player, vehicle, camera, keys, interact, startDay, resetDay, objective, computeRoute, blocked, QUESTS, LANDMARKS };
requestAnimationFrame(frame);
