// Tidewater Vale — world data: one hand-laid valley, no tiles copied from
// anywhere. Coordinates are world pixels; the vale is 3600 x 2600, crossed
// on foot in about two minutes and by runabout in well under one.

export const WORLD = { w: 3600, h: 2600 };

// Deterministic scatter so every visit (and every screenshot) shows the
// same valley. A tiny LCG keeps the layout stable without Math.random.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Landmarks the map names and the route can point at. `kind` picks the
// painter in render.js; `r` is the collision / interact radius.
export const LANDMARKS = [
  { id: 'posthouse', name: 'Post House', kind: 'posthouse', x: 900, y: 1500, r: 92, color: '#e4572e' },
  { id: 'village', name: 'Bramble Village', kind: 'village', x: 760, y: 1280, r: 150, color: '#f2a541' },
  { id: 'windmill', name: 'Old Windmill', kind: 'windmill', x: 560, y: 760, r: 80, color: '#d9c7a7' },
  { id: 'orchard', name: 'Starfruit Orchard', kind: 'orchard', x: 1320, y: 640, r: 170, color: '#7fb069' },
  { id: 'bridge', name: 'Copper Bridge', kind: 'bridge', x: 1880, y: 1320, r: 120, color: '#b87333' },
  { id: 'lighthouse', name: 'Lantern Lighthouse', kind: 'lighthouse', x: 3220, y: 560, r: 86, color: '#e63946' },
  { id: 'harbor', name: 'Tidewater Harbor', kind: 'harbor', x: 3080, y: 1180, r: 160, color: '#457b9d' },
  { id: 'falls', name: 'Mistral Falls', kind: 'falls', x: 2380, y: 420, r: 130, color: '#90e0ef' },
  { id: 'shrine', name: 'Nine-Lantern Shrine', kind: 'shrine', x: 2050, y: 2050, r: 120, color: '#ffb703' },
  { id: 'market', name: 'Cinder Market', kind: 'market', x: 1180, y: 1980, r: 150, color: '#9d4edd' },
  { id: 'snowcap', name: 'Snowcap Lookout', kind: 'snowcap', x: 420, y: 340, r: 170, color: '#eaf6ff' },
  { id: 'dunes', name: 'Amber Dunes', kind: 'dunes', x: 2820, y: 2180, r: 220, color: '#e9c46a' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// The river runs north-south with a lazy S; the bridge is the dry crossing,
// the shallows by the falls are the wet one.
export const RIVER = [
  { x: 2150, y: -80 }, { x: 2050, y: 420 }, { x: 1960, y: 900 },
  { x: 1880, y: 1320 }, { x: 1960, y: 1760 }, { x: 2100, y: 2200 },
  { x: 2200, y: 2680 },
];

// Roads: polylines the route line follows leg by leg. The dotted route the
// player sees is drawn along these, so following it always works.
export const ROADS = [
  // village -> post house -> market -> shrine -> dunes
  [{ x: 760, y: 1280 }, { x: 900, y: 1500 }, { x: 1040, y: 1760 }, { x: 1180, y: 1980 }, { x: 1600, y: 2050 }, { x: 2050, y: 2050 }, { x: 2450, y: 2120 }, { x: 2820, y: 2180 }],
  // village -> windmill -> snowcap
  [{ x: 760, y: 1280 }, { x: 660, y: 1020 }, { x: 560, y: 760 }, { x: 480, y: 520 }, { x: 420, y: 340 }],
  // village -> orchard -> falls
  [{ x: 760, y: 1280 }, { x: 1000, y: 980 }, { x: 1320, y: 640 }, { x: 1800, y: 520 }, { x: 2380, y: 420 }],
  // post house -> bridge -> harbor -> lighthouse
  [{ x: 900, y: 1500 }, { x: 1300, y: 1420 }, { x: 1620, y: 1360 }, { x: 1880, y: 1320 }, { x: 2200, y: 1300 }, { x: 2620, y: 1240 }, { x: 3080, y: 1180 }, { x: 3180, y: 880 }, { x: 3220, y: 560 }],
  // shrine -> bridge (the valley loop)
  [{ x: 2050, y: 2050 }, { x: 2000, y: 1700 }, { x: 1880, y: 1320 }],
  // market -> orchard shortcut through the meadow
  [{ x: 1180, y: 1980 }, { x: 1220, y: 1500 }, { x: 1320, y: 640 }],
];

// Houses of Bramble Village and the market stalls: solid, painted with
// pitched roofs, chimneys and window glow.
export const HOUSES = [
  { x: 640, y: 1180, w: 118, h: 92, roof: '#c1443c', wall: '#f4e3c1' },
  { x: 820, y: 1140, w: 104, h: 84, roof: '#7f5539', wall: '#ffe8d6' },
  { x: 700, y: 1400, w: 96, h: 80, roof: '#386641', wall: '#f2e8cf' },
  { x: 880, y: 1360, w: 88, h: 76, roof: '#bc6c25', wall: '#fefae0' },
  { x: 560, y: 1340, w: 84, h: 72, roof: '#606c38', wall: '#faedcd' },
  { x: 1020, y: 1240, w: 92, h: 78, roof: '#9d0208', wall: '#ffecd1' },
  { x: 2960, y: 1080, w: 96, h: 80, roof: '#1d3557', wall: '#f1faee' },
  { x: 3180, y: 1300, w: 88, h: 74, roof: '#457b9d', wall: '#fefae0' },
];

// Villagers with somewhere to be. Each walks a small loop and has one line
// for the courier; names are the vale's own.
export const VILLAGERS = [
  { name: 'Mabel', color: '#e4572e', home: { x: 760, y: 1280 }, line: 'Nine lanterns, one courier. That is you, dear.' },
  { name: 'Tomas', color: '#386641', home: { x: 1320, y: 700 }, line: 'Starfruit ripens when it hums. Listen for it.' },
  { name: 'Ivy', color: '#9d4edd', home: { x: 1180, y: 1980 }, line: 'Cinder Market trades in gossip and cinnamon.' },
  { name: 'Captain Rho', color: '#1d3557', home: { x: 3080, y: 1180 }, line: 'Tide is kind today. The harbor thanks you.' },
  { name: 'Wren', color: '#f2a541', home: { x: 560, y: 820 }, line: 'The windmill turns even when the air forgets.' },
  { name: 'Old Sef', color: '#606c38', home: { x: 2050, y: 2050 }, line: 'Light them in any order. The shrine counts, not judges.' },
  { name: 'Pell', color: '#457b9d', home: { x: 1880, y: 1400 }, line: 'Copper Bridge sings under cart wheels. Hear it?' },
  { name: 'Noor', color: '#e63946', home: { x: 3220, y: 660 }, line: 'A lighthouse is just a lantern with ambition.' },
];

// The courier's day: six tasks that walk the whole map — pickup, deliver,
// gather, drive, climb, and light the shrine. `at` is a landmark id, `need`
// an optional count of pickups on the way.
export const QUESTS = [
  {
    id: 'parcel', title: 'The Morning Parcel',
    brief: 'Pick up the sealed parcel at the Post House',
    at: 'posthouse', action: 'Take the parcel',
    done: 'Parcel tucked under your arm. It smells of cinnamon.',
  },
  {
    id: 'deliver', title: 'Across Copper Bridge',
    brief: 'Carry the parcel to Captain Rho at Tidewater Harbor',
    at: 'harbor', action: 'Hand over the parcel',
    done: 'Captain Rho salutes. "Right on the tide, courier."',
  },
  {
    id: 'starfruit', title: 'Three Humming Starfruit',
    brief: 'Gather 3 starfruit in the orchard, then bring them to the Post House',
    at: 'posthouse', action: 'Deliver the starfruit', need: 3, gatherAt: 'orchard',
    done: 'Mabel slices one open. It hums a little tune.',
  },
  {
    id: 'lens', title: 'The Lighthouse Lens',
    brief: 'Take the brass runabout (E) and drive the lens crate to the Lantern Lighthouse',
    at: 'lighthouse', action: 'Fit the new lens', vehicle: true,
    done: 'The lens clicks home. The whole vale looks brighter.',
  },
  {
    id: 'lookout', title: 'Snowcap Signal',
    brief: 'Climb to Snowcap Lookout and raise the festival flag',
    at: 'snowcap', action: 'Raise the flag',
    done: 'The flag snaps in the cold wind. The vale can see it.',
  },
  {
    id: 'shrine', title: 'Nine Lanterns',
    brief: 'Light the nine lanterns at the shrine to open the festival',
    at: 'shrine', action: 'Light the nine lanterns',
    done: 'Nine flames rise together. The festival begins!',
  },
];

// Fireflies / waymarks scattered off the roads for explorers: 24 golden
// motes, each worth score and a soft chime.
export function scatterMotes(seed = 7) {
  const rng = makeRng(seed * 7919 + 13);
  const motes = [];
  while (motes.length < 24) {
    const x = 160 + rng() * (WORLD.w - 320);
    const y = 160 + rng() * (WORLD.h - 320);
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < l.r + 60)) continue;
    motes.push({ x, y, taken: false, phase: rng() * Math.PI * 2 });
  }
  return motes;
}

// Trees, pines, palms and cacti by biome band; kept off roads and water by
// a simple distance check at scatter time.
export function scatterFlora(seed = 7) {
  const rng = makeRng(seed * 104729 + 5);
  const flora = [];
  const nearRoad = (x, y) => ROADS.some((road) => road.some((p) => Math.hypot(p.x - x, p.y - y) < 120));
  const nearRiver = (x, y) => RIVER.some((p) => Math.hypot(p.x - x, p.y - y) < 150);
  let guard = 0;
  while (flora.length < 420 && guard++ < 6000) {
    const x = 80 + rng() * (WORLD.w - 160);
    const y = 80 + rng() * (WORLD.h - 160);
    if (nearRoad(x, y) || nearRiver(x, y)) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < l.r * 0.9)) continue;
    let kind = 'oak';
    if (y < 620 && x < 1100) kind = 'pine';
    else if (x > 2400 && y > 1800) kind = rng() < 0.5 ? 'cactus' : 'palm';
    else if (x > 2600) kind = rng() < 0.6 ? 'palm' : 'oak';
    else if (rng() < 0.25) kind = 'pine';
    flora.push({ x, y, kind, s: 0.75 + rng() * 0.7, hue: rng() });
  }
  return flora;
}

// Starfruit trees for the gather task, ringed around the orchard.
export function orchardFruit() {
  const c = landmarkById('orchard');
  const fruit = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    fruit.push({ x: c.x + Math.cos(a) * 118, y: c.y + Math.sin(a) * 92, taken: false, phase: i * 1.3 });
  }
  return fruit;
}
