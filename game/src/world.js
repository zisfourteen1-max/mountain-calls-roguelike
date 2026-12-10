// The game's rules and state, with no drawing and no browser in it: the
// seeded pass, one keyboard turn at a time, gear-gated terrain, the quest,
// tactical combat with shown intents and odds, the storm-changed return,
// and death ending the run. Every action goes through act(); the caller
// reads state and the log to show what happened.

import { MAP_COLS, MAP_ROWS, PLAYER, QUEST_GOAL, QUEST_TITLE, REGIONS, T } from './config.js';
import { generatePass, regionAt } from './mapgen.js';
import { createRng } from './rng.js';
import { GEAR, CONSUMABLES } from './items.js';
import { ENEMY_TYPES, chooseIntent } from './enemies.js';

const BLOCKED_TILES = new Set([T.WALL, T.TREE, T.RIVER, T.RUBBLE]);
const FOE_BLOCKED = new Set([T.WALL, T.TREE, T.RIVER, T.CHASM, T.RUBBLE]);

function tileAt(state, x, y) { return state.tiles[y * MAP_COLS + x]; }
function setTile(state, x, y, code) { state.tiles[y * MAP_COLS + x] = code; }
function key(x, y) { return `${x},${y}`; }
function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

function inBounds(x, y) { return x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS; }

/** True when the foe and the player stand in the same region (or the same
 * stretch of open pass between regions). */
function sameRegion(foe, p) {
  const a = regionAt(foe.x, foe.y);
  const b = regionAt(p.x, p.y);
  if (a && b) return a.id === b.id;
  return a === b;
}

/** Why a tile will not take the player, or null when it will. Gear gates danger. */
export function blockReason(state, x, y) {
  if (!inBounds(x, y)) return 'The mountain ends there.';
  const tile = tileAt(state, x, y);
  if (BLOCKED_TILES.has(tile)) {
    if (tile === T.WALL) return 'Solid rock.';
    if (tile === T.TREE) return 'A pine blocks the way.';
    if (tile === T.RIVER) return 'The river is too deep here — use the bridge.';
    return 'Avalanche rubble blocks the pass.';
  }
  if (tile === T.ICE && !state.gear.crampons) return GEAR.crampons.blocks;
  if (tile === T.CHASM && !state.gear.rope) return GEAR.rope.blocks;
  if (tile === T.DARK && !state.gear.lantern) return GEAR.lantern.blocks;
  const region = regionAt(x, y);
  if (region && region.id === 9 && !state.gear.cloak) return GEAR.cloak.blocks;
  return null;
}

export function canEnter(state, x, y) { return blockReason(state, x, y) === null; }

/** Breadth-first path over tiles the player can enter. With `avoidFoes`,
 * tiles holding a living foe are not stepped on (except the goal itself).
 * Returns steps or null. */
export function findPath(state, from, to, opts = {}) {
  if (!canEnter(state, to.x, to.y) && !(to.x === from.x && to.y === from.y)) {
    // The goal itself may be a chest/stone tile, which is enterable; only
    // truly blocked goals fail here.
    if (blockReason(state, to.x, to.y) !== null) return null;
  }
  const prev = new Map();
  const queue = [{ x: from.x, y: from.y }];
  prev.set(key(from.x, from.y), null);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const steps = [];
      let node = cur;
      while (prev.get(key(node.x, node.y)) !== null) {
        steps.unshift(node);
        node = prev.get(key(node.x, node.y));
      }
      return steps;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny) || prev.has(key(nx, ny))) continue;
      if (!canEnter(state, nx, ny)) continue;
      if (opts.avoidFoes && foeAt(state, nx, ny) && !(nx === to.x && ny === to.y)) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function foeAt(state, x, y) {
  for (const foe of state.enemies) {
    if (foe.alive && foe.x === x && foe.y === y) return foe;
  }
  return null;
}

/** The living foe orthogonally adjacent to the player, if any — the encounter. */
export function foeInReach(state) {
  const p = state.player;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const foe = foeAt(state, p.x + dx, p.y + dy);
    if (foe) return foe;
  }
  return null;
}

/** The combat options for the current encounter, with their odds, for the panel. */
export function combatOptions(state) {
  const foe = foeInReach(state);
  const onRidge = tileAt(state, state.player.x, state.player.y) === T.RIDGE;
  const buff = state.player.guardBuff ? 15 : 0;
  const hit = Math.min(95, PLAYER.strikeHit + buff);
  const dmg = `${PLAYER.strikeMin + (onRidge ? 1 : 0)}-${PLAYER.strikeMax + (onRidge ? 1 : 0)}`;
  return [
    { key: '1', id: 'strike', label: 'Strike', detail: `${hit}% hit, ${dmg} dmg${foe && foe.staggered ? ' — CRIT x2!' : ''}${foe && foe.guarding ? ' — guarded' : ''}`, enabled: !!foe },
    { key: '2', id: 'guard', label: 'Guard', detail: 'halve hit · +15% next', enabled: !!foe },
    { key: '3', id: 'feint', label: 'Feint', detail: `${PLAYER.feintHit}% hit · stagger foe`, enabled: !!foe },
    { key: '4', id: 'tonic', label: 'Drink Tonic', detail: `mend ${CONSUMABLES.tonic.heal} HP (${state.consumables.tonic} left)`, enabled: !!foe && state.consumables.tonic > 0 && state.player.hp < state.player.maxHp },
    { key: '5', id: 'stepback', label: 'Step Back', detail: 'foe swings free (50%)', enabled: !!foe },
    { key: 'F', id: 'flare', label: 'Flare', detail: `foe flinches (${state.consumables.flare} left)`, enabled: !!foe && state.consumables.flare > 0 },
  ];
}

/** One line describing what the foe plans to do, with its odds — shown before you act. */
export function intentLine(foe) {
  const hit = foe.intent === 'lunge' ? Math.max(5, foe.type.hit - 15) : foe.type.hit;
  const dmg = foe.intent === 'lunge' ? foe.type.dmg + 2 : foe.type.dmg;
  if (foe.intent === 'attack') return `Intent: ATTACK — ${hit}% hit, ${dmg} dmg.`;
  if (foe.intent === 'lunge') return `Intent: LUNGE — ${hit}% hit, ${dmg} dmg.`;
  if (foe.intent === 'guard') return 'Intent: GUARD — halves damage, counters.';
  return 'Intent: PROWL — flanks, no strike.';
}

export function createWorld(seed) {
  const rng = createRng(seed);
  let pass = generatePass(seed);

  const state = {
    seed, questType: pass.questType,
    tiles: pass.tiles, features: pass.features, passes: pass.passes,
    enemies: pass.enemies, camp: pass.camp,
    objectiveRegion: pass.objectiveRegion,
    clueText: pass.clueText, decoyText: pass.decoyText,
    player: {
      x: pass.playerStart.x, y: pass.playerStart.y,
      hp: PLAYER.hp, maxHp: PLAYER.hp, turns: 0,
      guarding: false, guardBuff: false,
    },
    gear: { crampons: false, rope: false, lantern: false, cloak: false },
    consumables: { tonic: PLAYER.tonics, flare: PLAYER.flares },
    phase: 'out', questDone: false,
    clueFound: false, decoyFound: false,
    visited: new Set([1]),
    log: [],
    storm: null,
    over: null,
    lastHarm: '',
  };

  function log(message) {
    state.log.push(message);
    if (state.log.length > 60) state.log.shift();
  }

  function regionName() {
    const r = regionAt(state.player.x, state.player.y);
    return r ? r.name : 'The Pass';
  }

  /** Fresh intents for every living foe at the start of your turn. */
  function beginTurn() {
    for (const foe of state.enemies) {
      if (!foe.alive) continue;
      foe.intent = chooseIntent(rng, foe, state.player.hp, state.player.maxHp);
    }
  }

  function foeAttack(foe, opts = {}) {
    const p = state.player;
    const hitChance = opts.free ? 50 : (foe.intent === 'lunge' ? Math.max(5, foe.type.hit - 15) : foe.type.hit);
    const roll = rng.int(100);
    let dmg = foe.type.dmg + (foe.intent === 'lunge' ? 2 : 0) + rng.range(-1, 1);
    if (foe.flared) { dmg = Math.max(1, dmg - 2); foe.flared = false; }
    if (roll >= hitChance) {
      log(`${foe.type.name} ${foe.intent === 'lunge' ? 'lunges' : 'strikes'} — MISS (${hitChance}%).`);
      return;
    }
    if (p.guarding) {
      dmg = Math.max(1, Math.floor(dmg / 2));
      log(`${foe.type.name} hits you for ${dmg} — your Guard halves it (${hitChance}%).`);
    } else {
      log(`${foe.type.name} hits you for ${dmg} (${hitChance}%).`);
    }
    p.hp -= dmg;
    state.lastHarm = foe.type.name;
    if (p.hp <= 0) {
      p.hp = 0;
      state.over = { kind: 'dead', cause: `Slain by a ${foe.type.name} in ${regionName()}.` };
      log(`You fall. The mountain keeps you.`);
    }
  }

  function foeStepToward(foe) {
    const p = state.player;
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
      .filter((t) => inBounds(t.x, t.y) && !FOE_BLOCKED.has(tileAt(state, t.x, t.y)) && !foeAt(state, t.x, t.y) && !(t.x === p.x && t.y === p.y));
    if (options.length === 0) return;
    options.sort((a, b) => manhattan(a, p) - manhattan(b, p));
    const best = manhattan(options[0], p);
    const tied = options.filter((t) => manhattan(t, p) === best);
    const step = rng.pick(tied);
    foe.x = step.x;
    foe.y = step.y;
  }

  function foeFlee(foe, steps) {
    const p = state.player;
    for (let n = 0; n < steps; n += 1) {
      const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
        .filter((t) => inBounds(t.x, t.y) && !FOE_BLOCKED.has(tileAt(state, t.x, t.y)) && !foeAt(state, t.x, t.y) && !(t.x === p.x && t.y === p.y));
      if (options.length === 0) return;
      options.sort((a, b) => manhattan(b, p) - manhattan(a, p));
      const step = options[0];
      foe.x = step.x;
      foe.y = step.y;
    }
  }

  /** Every foe takes its turn after yours. */
  function enemyPhase() {
    const p = state.player;
    for (const foe of state.enemies) {
      if (!foe.alive || state.over) continue;
      if (foe.staggered && !foe.staggerUsed) {
        // Staggered: it loses this turn, but the stagger stays until your
        // next strike lands — that is the opening a feint buys you.
        foe.staggerUsed = true;
        log(`${foe.type.name} staggers, and loses its turn.`);
        continue;
      }
      if (foe.staggered && foe.staggerUsed) {
        foe.staggered = false;
        foe.staggerUsed = false;
      }
      const adjacent = manhattan(foe, p) === 1;
      if (adjacent) {
        if (foe.intent === 'guard') {
          foe.guarding = true;
          log(`${foe.type.name} raises its guard.`);
        } else if (foe.intent === 'prowl') {
          foeStepToward(foe);
          log(`${foe.type.name} circles to flank you.`);
        } else {
          foeAttack(foe);
        }
      } else if (manhattan(foe, p) <= 5 && sameRegion(foe, p)) {
        // Foes hunt in their own region; they do not cross the pass to mob you.
        foeStepToward(foe);
      } else if (rng.chance(0.25)) {
        foeStepToward(foe);
      }
    }
    p.guarding = false;
  }

  function endTurn() {
    if (state.over) return;
    state.player.turns += 1;
    enemyPhase();
    if (!state.over) beginTurn();
  }

  function strikeFoe(foe, opts = {}) {
    const p = state.player;
    const onRidge = tileAt(state, p.x, p.y) === T.RIDGE;
    const hitChance = Math.min(95, (opts.feint ? PLAYER.feintHit : PLAYER.strikeHit) + (p.guardBuff ? 15 : 0));
    const roll = rng.int(100);
    const verb = opts.feint ? 'feint' : 'strike';
    if (roll >= hitChance) {
      log(`You ${verb} the ${foe.type.name} — MISS (${hitChance}%).`);
      p.guardBuff = false;
      return;
    }
    let dmg = opts.feint
      ? rng.range(2, 3)
      : rng.range(PLAYER.strikeMin, PLAYER.strikeMax) + (onRidge ? 1 : 0);
    let crit = false;
    if (foe.staggered && !opts.feint) { dmg *= 2; crit = true; }
    if (foe.guarding) {
      dmg = Math.max(1, Math.floor(dmg / 2));
      log(`You ${verb} the ${foe.type.name} for ${dmg} — its Guard halves it (${hitChance}%).`);
      foe.guarding = false;
      // A guarding foe counters.
      if (rng.chance(0.5)) {
        const counter = Math.max(1, Math.floor(foe.type.dmg / 2));
        p.hp -= counter;
        state.lastHarm = foe.type.name;
        log(`${foe.type.name} counters for ${counter}.`);
        if (p.hp <= 0) {
          p.hp = 0;
          state.over = { kind: 'dead', cause: `Slain by a ${foe.type.name}'s counter in ${regionName()}.` };
          return;
        }
      }
    } else {
      log(`You ${verb} the ${foe.type.name} for ${dmg}${crit ? ' — CRITICAL' : ''}${onRidge ? ' (high ground +1)' : ''} (${hitChance}%).`);
    }
    foe.hp -= dmg;
    foe.staggered = false;
    foe.staggerUsed = false;
    if (opts.feint && foe.hp > 0) {
      foe.staggered = true;
      log(`${foe.type.name} is STAGGERED — it loses its next turn.`);
    }
    p.guardBuff = false;
    if (foe.hp <= 0) {
      foe.hp = 0;
      foe.alive = false;
      log(`${foe.type.name} falls.`);
      if (foe.typeId === 'beast') {
        if (state.questType === 'beast' && !state.questDone) completeQuest('The Mountain Beast is slain. The pass breathes again — now get home.');
        else log('The Beast is slain. Something in the mountain eases.');
      }
    }
  }

  function completeQuest(message) {
    state.questDone = true;
    state.phase = 'return';
    log(message);
    triggerStorm();
  }

  /** The pass changes behind you: an avalanche blocks a way home, a crack
   * opens elsewhere, new foes stir, and snow spreads. */
  function triggerStorm() {
    const regionId = state.objectiveRegion;
    // The way home from the objective region: block the pass in the divider
    // above it (row 13) or, for the den, the pass in the divider to its west.
    let blocked = null;
    if (regionId === 7) blocked = state.passes.find((ps) => ps.dir === 'h' && ps.y === 13 && ps.x < 26);
    else blocked = state.passes.find((ps) => ps.dir === 'h' && ps.y === 13 && ps.x >= 27 && ps.x < 53);
    if (!blocked) blocked = state.passes[0];
    setTile(state, blocked.x, blocked.y, T.RUBBLE);
    setTile(state, blocked.x + (blocked.dir === 'h' ? 1 : 0), blocked.y + (blocked.dir === 'v' ? 1 : 0), T.RUBBLE);
    // A crack opens in a nearby wall: a new way through.
    let crack = null;
    const crackRow = blocked.dir === 'h' ? 13 : 6;
    for (let x = 2; x < MAP_COLS - 2 && !crack; x += 1) {
      if (tileAt(state, x, crackRow) === T.WALL && Math.abs(x - blocked.x) > 4) {
        crack = { x, y: crackRow };
      }
    }
    if (crack) setTile(state, crack.x, crack.y, T.CRACK);
    // Fresh foes stir in the storm.
    const fresh = ['wolf', 'wraith', 'wolf'];
    for (const typeId of fresh) {
      const p = state.player;
      const spot = { x: Math.max(1, Math.min(MAP_COLS - 2, p.x + rng.range(-6, 7))), y: Math.max(1, Math.min(MAP_ROWS - 2, p.y + rng.range(-4, 5))) };
      if (canEnter(state, spot.x, spot.y) && !foeAt(state, spot.x, spot.y)) {
        const def = ENEMY_TYPES[typeId];
        state.enemies.push({
          id: state.enemies.length, typeId, type: def, x: spot.x, y: spot.y,
          hp: def.hp, maxHp: def.hp, intent: 'attack', staggered: false, staggerUsed: false, guarding: false, alive: true,
        });
      }
    }
    state.storm = { blockedPass: blocked, crack, atTurn: state.player.turns };
    log('THE PASS HAS CHANGED — a storm rolls in! An avalanche blocks a way home; a crack opens elsewhere.');
    log('Storm foes stir. Get back to Base Camp, Region 1.');
  }

  function onEnterTile() {
    const p = state.player;
    const tile = tileAt(state, p.x, p.y);
    const feat = state.features[key(p.x, p.y)];
    const region = regionAt(p.x, p.y);
    if (region) state.visited.add(region.id);
    if (feat && feat.kind === 'chest') {
      if (feat.gear) {
        state.gear[feat.gear] = true;
        const g = GEAR[feat.gear];
        log(`You open the chest: ${g.name}! ${g.opens}.`);
      } else if (feat.consumable === 'tonic') {
        state.consumables.tonic += 1;
        log('You open the chest: a Tonic (+1).');
      } else if (feat.consumable === 'flare') {
        state.consumables.flare += 1;
        log('You open the chest: a Flare (+1).');
      }
      setTile(state, p.x, p.y, T.FLOOR);
      delete state.features[key(p.x, p.y)];
    }
    if (feat && feat.kind === 'stone') {
      if (feat.clue && !state.clueFound) {
        state.clueFound = true;
        log(state.clueText);
      } else if (!feat.clue && !state.decoyFound) {
        state.decoyFound = true;
        log(state.decoyText);
      }
    }
    if (feat && feat.kind === 'relic' && state.questType === 'relic' && !state.questDone) {
      setTile(state, p.x, p.y, T.FLOOR);
      delete state.features[key(p.x, p.y)];
      completeQuest('You take the Sunstone Relic — it is warm as a coal. Now get home.');
    }
    if (feat && feat.kind === 'bell' && state.questType === 'curse' && !state.questDone) {
      completeQuest('You ring the Shrine Bell — the curse breaks like ice in spring. Now get home.');
    }
    if (tile === T.CAMP && state.phase === 'return' && state.questDone) {
      state.over = { kind: 'won', cause: 'You made it home.' };
      log('You reach Base Camp. The mountain lets you go.');
    }
  }

  function doCombat(option) {
    const foe = foeInReach(state);
    if (!foe) return;
    const p = state.player;
    if (option === 'strike') strikeFoe(foe);
    else if (option === 'feint') strikeFoe(foe, { feint: true });
    else if (option === 'guard') {
      p.guarding = true;
      p.guardBuff = true;
      log('You raise your guard — the next hit is halved, your next Strike +15%.');
    } else if (option === 'tonic') {
      if (state.consumables.tonic <= 0) { log('No tonic left.'); return; }
      if (p.hp >= p.maxHp) { log('You are already hale — save the tonic.'); return; }
      state.consumables.tonic -= 1;
      p.hp = Math.min(p.maxHp, p.hp + CONSUMABLES.tonic.heal);
      log(`You drink a tonic. +${CONSUMABLES.tonic.heal} HP (now ${p.hp}/${p.maxHp}).`);
    } else if (option === 'flare') {
      if (state.consumables.flare <= 0) { log('No flare left.'); return; }
      state.consumables.flare -= 1;
      if (foe.typeId === 'beast') {
        foe.flared = true;
        log('The flare bursts — the Beast flinches, its next blow weakened.');
      } else {
        foeFlee(foe, 2);
        log(`The flare bursts — the ${foe.type.name} flinches away!`);
      }
    } else if (option === 'stepback') {
      const dx = Math.sign(p.x - foe.x);
      const dy = Math.sign(p.y - foe.y);
      const nx = p.x + dx;
      const ny = p.y + dy;
      if (canEnter(state, nx, ny) && !foeAt(state, nx, ny)) {
        p.x = nx;
        p.y = ny;
        log('You give ground.');
        foeAttack(foe, { free: true });
        if (state.over) return;
      } else {
        log('No room to step back!');
        return;
      }
    }
    endTurn();
  }

  function doMove(dx, dy) {
    const p = state.player;
    const nx = p.x + dx;
    const ny = p.y + dy;
    const foe = foeAt(state, nx, ny);
    if (foe) {
      // Walking into a foe is a strike.
      strikeFoe(foe);
      endTurn();
      return;
    }
    const reason = blockReason(state, nx, ny);
    if (reason) {
      log(reason);
      return;
    }
    const inCombat = foeInReach(state);
    if (inCombat) {
      // Leaving a foe's reach costs you: it gets a free swing.
      log(`You slip away from the ${inCombat.type.name} — it swings as you go.`);
      foeAttack(inCombat, { free: true });
      if (state.over) return;
    }
    p.x = nx;
    p.y = ny;
    onEnterTile();
    if (!state.over) endTurn();
  }

  /** One keyboard turn. `action` is { kind: 'move', dx, dy } or
   * { kind: 'combat', option } — combat options only work in an encounter. */
  function act(action) {
    if (state.over) return;
    if (action.kind === 'combat') {
      if (!foeInReach(state)) { log('No foe in reach.'); return; }
      doCombat(action.option);
      return;
    }
    if (action.kind === 'move') doMove(action.dx, action.dy);
  }

  function reset() {
    pass = generatePass(seed);
    const fresh = createWorld(seed);
    Object.keys(state).forEach((k) => { state[k] = fresh.state[k]; });
  }

  log(`Seed ${seed} — ${QUEST_TITLE[pass.questType]}. ${QUEST_GOAL[pass.questType]}`);
  log('Find a carved stone for the true clue. Gear in the pass opens the way.');
  beginTurn();

  return { state, act, reset, log, foeAt, regionName };
}
