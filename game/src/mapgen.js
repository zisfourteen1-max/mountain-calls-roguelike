// The seeded mountain pass: nine connected regions, terrain, gear chests,
// clue stones, foes and the quest objective. The same seed always builds
// the same pass, so a screenshot scene can be replayed exactly.

import { DIVIDER_COLS, DIVIDER_ROWS, MAP_COLS, MAP_ROWS, QUEST_TYPES, REGIONS, T } from './config.js';
import { createRng } from './rng.js';
import { ENEMY_TYPES } from './enemies.js';

function idx(x, y) { return y * MAP_COLS + x; }
function inRect(r, x, y) { return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }
export function regionAt(x, y) {
  for (const r of REGIONS) if (inRect(r, x, y)) return r;
  return null;
}

/** Carve the passes through a divider wall: two open tiles per region band. */
function carvePasses(rng, tiles, passes) {
  // Vertical dividers: one pass in each row band.
  for (const col of DIVIDER_COLS) {
    const bands = [[1, 5], [7, 12], [14, 18]];
    for (const [lo, hi] of bands) {
      const y = rng.range(lo, hi - 1);
      tiles[idx(col, y)] = T.PASS;
      tiles[idx(col, y + 1)] = T.PASS;
      passes.push({ x: col, y, dir: 'v' });
    }
  }
  // Horizontal dividers: one pass in each column band.
  for (const row of DIVIDER_ROWS) {
    const bands = [[1, 25], [27, 52], [54, 78]];
    for (const [lo, hi] of bands) {
      const x = rng.range(lo, hi - 1);
      tiles[idx(x, row)] = T.PASS;
      tiles[idx(x + 1, row)] = T.PASS;
      passes.push({ x, y: row, dir: 'h' });
    }
  }
}

function scatter(rng, tiles, region, code, count, avoid) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < 400) {
    guard += 1;
    const x = rng.range(region.x0, region.x1);
    const y = rng.range(region.y0, region.y1);
    const key = `${x},${y}`;
    if (tiles[idx(x, y)] !== T.FLOOR || avoid.has(key)) continue;
    tiles[idx(x, y)] = code;
    avoid.add(key);
    placed += 1;
  }
}

function pickFloor(rng, tiles, region, avoid) {
  let guard = 0;
  while (guard < 400) {
    guard += 1;
    const x = rng.range(region.x0, region.x1);
    const y = rng.range(region.y0, region.y1);
    const key = `${x},${y}`;
    if (tiles[idx(x, y)] === T.FLOOR && !avoid.has(key)) {
      avoid.add(key);
      return { x, y };
    }
  }
  return { x: region.x0, y: region.y0 };
}

/** Build the whole pass for a seed. Returns everything the world needs. */
export function generatePass(seed) {
  const rng = createRng(seed);
  const questType = QUEST_TYPES[((seed % 3) + 3) % 3];
  const tiles = new Array(MAP_COLS * MAP_ROWS).fill(T.WALL);
  const features = {}; // "x,y" -> { kind, ... } for chests, stones, objective tiles
  const passes = [];
  const avoid = new Set();

  // Carve every region's floor.
  for (const r of REGIONS) {
    for (let y = r.y0; y <= r.y1; y += 1) {
      for (let x = r.x0; x <= r.x1; x += 1) tiles[idx(x, y)] = T.FLOOR;
    }
  }
  carvePasses(rng, tiles, passes);

  const region = (id) => REGIONS[id - 1];

  // Region 1 — Base Camp: the campfire tile is home, and the way back ends here.
  const camp = { x: 13, y: 3 };
  tiles[idx(camp.x, camp.y)] = T.CAMP;
  avoid.add(`${camp.x},${camp.y}`);
  scatter(rng, tiles, region(1), T.TREE, 4, avoid);

  // Region 2 — Pinewood: pines, the crampons chest, the true clue stone.
  scatter(rng, tiles, region(2), T.TREE, 9, avoid);
  const cramponsAt = pickFloor(rng, tiles, region(2), avoid);
  tiles[idx(cramponsAt.x, cramponsAt.y)] = T.CHEST;
  features[`${cramponsAt.x},${cramponsAt.y}`] = { kind: 'chest', gear: 'crampons' };
  const stoneAt = pickFloor(rng, tiles, region(2), avoid);
  tiles[idx(stoneAt.x, stoneAt.y)] = T.STONE;
  features[`${stoneAt.x},${stoneAt.y}`] = { kind: 'stone', clue: true };

  // Region 3 — Riverford: a river band with one plank bridge, the rope chest,
  // and a torn, half-burnt map that points the wrong way.
  const riverCol = rng.range(62, 68);
  for (let y = region(3).y0; y <= region(3).y1; y += 1) tiles[idx(riverCol, y)] = T.RIVER;
  const bridgeRow = rng.range(2, 4);
  tiles[idx(riverCol, bridgeRow)] = T.PASS;
  const ropeAt = pickFloor(rng, tiles, region(3), avoid);
  tiles[idx(ropeAt.x, ropeAt.y)] = T.CHEST;
  features[`${ropeAt.x},${ropeAt.y}`] = { kind: 'chest', gear: 'rope' };
  const decoyAt = pickFloor(rng, tiles, region(3), avoid);
  tiles[idx(decoyAt.x, decoyAt.y)] = T.STONE;
  features[`${decoyAt.x},${decoyAt.y}`] = { kind: 'stone', clue: false };
  scatter(rng, tiles, region(3), T.TREE, 5, avoid);

  // Region 4 — Icefield: slick ice patches and snow; a tonic chest.
  scatter(rng, tiles, region(4), T.ICE, 14, avoid);
  scatter(rng, tiles, region(4), T.SNOW, 10, avoid);
  const tonic4 = pickFloor(rng, tiles, region(4), avoid);
  tiles[idx(tonic4.x, tonic4.y)] = T.CHEST;
  features[`${tonic4.x},${tonic4.y}`] = { kind: 'chest', consumable: 'tonic' };

  // Region 5 — The Chasm: a chasm band with one rope crossing; the lantern
  // chest sits on the near side, so you can light the cave beyond.
  for (let x = region(5).x0; x <= region(5).x1; x += 1) {
    tiles[idx(x, 9)] = T.CHASM;
    tiles[idx(x, 10)] = T.CHASM;
  }
  const crossCol = rng.range(34, 46);
  tiles[idx(crossCol, 9)] = T.PASS;
  tiles[idx(crossCol, 10)] = T.PASS;
  const lanternAt = { x: crossCol + (rng.chance(0.5) ? 2 : -2), y: 8 };
  if (tiles[idx(lanternAt.x, lanternAt.y)] !== T.FLOOR) lanternAt.x = crossCol + 3;
  tiles[idx(lanternAt.x, lanternAt.y)] = T.CHEST;
  features[`${lanternAt.x},${lanternAt.y}`] = { kind: 'chest', gear: 'lantern' };
  scatter(rng, tiles, region(5), T.RUBBLE, 6, avoid);

  // Region 6 — Dark Hollow: the cave floor is dark; the cloak chest is inside.
  for (let y = region(6).y0; y <= region(6).y1; y += 1) {
    for (let x = region(6).x0; x <= region(6).x1; x += 1) {
      if (tiles[idx(x, y)] === T.FLOOR) tiles[idx(x, y)] = T.DARK;
    }
  }
  // The cloak chest sits inside the cave, past the dark mouth.
  const cloakSpot = { x: rng.range(60, 74), y: rng.range(8, 11) };
  tiles[idx(cloakSpot.x, cloakSpot.y)] = T.CHEST;
  features[`${cloakSpot.x},${cloakSpot.y}`] = { kind: 'chest', gear: 'cloak' };

  // Region 7 — Old Shrine: the bell at its heart, the relic in the far corner.
  const bellAt = { x: 13, y: 16 };
  tiles[idx(bellAt.x, bellAt.y)] = T.BELL;
  features[`${bellAt.x},${bellAt.y}`] = { kind: 'bell' };
  const relicAt = { x: 22, y: 15 };
  tiles[idx(relicAt.x, relicAt.y)] = T.RELIC;
  features[`${relicAt.x},${relicAt.y}`] = { kind: 'relic' };
  scatter(rng, tiles, region(7), T.RIDGE, 4, avoid);
  const tonic7 = pickFloor(rng, tiles, region(7), avoid);
  tiles[idx(tonic7.x, tonic7.y)] = T.CHEST;
  features[`${tonic7.x},${tonic7.y}`] = { kind: 'chest', consumable: 'tonic' };

  // Region 8 — Beast Den: the lair, and the Beast itself.
  scatter(rng, tiles, region(8), T.LAIR, 6, avoid);
  scatter(rng, tiles, region(8), T.RUBBLE, 4, avoid);

  // Region 9 — Storm Pass: ridges to fight from, snow, a tonic and a flare.
  scatter(rng, tiles, region(9), T.RIDGE, 8, avoid);
  scatter(rng, tiles, region(9), T.SNOW, 10, avoid);
  const tonic9 = pickFloor(rng, tiles, region(9), avoid);
  tiles[idx(tonic9.x, tonic9.y)] = T.CHEST;
  features[`${tonic9.x},${tonic9.y}`] = { kind: 'chest', consumable: 'tonic' };
  const flare9 = pickFloor(rng, tiles, region(9), avoid);
  tiles[idx(flare9.x, flare9.y)] = T.CHEST;
  features[`${flare9.x},${flare9.y}`] = { kind: 'chest', consumable: 'flare' };

  // Foes, seeded per region. The Beast always waits in its den.
  const enemies = [];
  let foeId = 0;
  function spawn(typeId, regionId, count) {
    for (let n = 0; n < count; n += 1) {
      const spot = pickFloor(rng, tiles, region(regionId), avoid);
      const type = ENEMY_TYPES[typeId];
      enemies.push({
        id: foeId, typeId, type, x: spot.x, y: spot.y,
        hp: type.hp, maxHp: type.hp, intent: 'attack',
        staggered: false, staggerUsed: false, guarding: false, alive: true,
      });
      foeId += 1;
    }
  }
  spawn('wolf', 2, 2);
  spawn('wolf', 3, 1);
  spawn('wraith', 4, 2);
  spawn('brigand', 5, 1);
  spawn('bat', 6, 2);
  spawn('brigand', 8, 1);
  spawn('wolf', 9, 1);
  const beastSpot = { x: 40, y: 16 };
  enemies.push({
    id: foeId, typeId: 'beast', type: ENEMY_TYPES.beast, x: beastSpot.x, y: beastSpot.y,
    hp: ENEMY_TYPES.beast.hp, maxHp: ENEMY_TYPES.beast.hp, intent: 'attack',
    staggered: false, staggerUsed: false, guarding: false, alive: true,
  });

  // The one true clue, and the decoy that lies. The clue names the real
  // objective region; the decoy names a different one.
  const objectiveRegion = questType === 'beast' ? 8 : 7;
  const decoyRegion = questType === 'beast' ? 7 : 8;
  const clueText = questType === 'relic'
    ? 'TRUE CLUE — carved stone: "The Sunstone Relic sleeps in the Old Shrine vault, Region 7. Trust the stone, not the map."'
    : questType === 'curse'
      ? 'TRUE CLUE — carved stone: "Ring the Shrine Bell in the Old Shrine, Region 7, and the curse breaks. Trust the stone, not the map."'
      : 'TRUE CLUE — carved stone: "The Mountain Beast dens in Region 8. Bring a flare, or bring courage. Trust the stone, not the map."';
  const decoyText = `TORN MAP — half-burnt, maybe a lie: "The prize is in Region ${decoyRegion}. Hurry, before the storm."`;

  return {
    seed, questType, tiles, features, passes, enemies,
    playerStart: { x: camp.x, y: camp.y + 1 },
    camp, bellAt, relicAt, beastSpot, objectiveRegion, clueText, decoyText,
  };
}
