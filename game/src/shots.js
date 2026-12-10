// The screenshot scenes behind ?shot=start|encounter|quest|end. Each one
// plays the real rules forward from a fresh world, steered by a simple
// autopilot (breadth-first paths to its next goal, strike when a foe is in
// reach, guard and mend when it is hurt), so the frame is what a short game
// really looks like and the same seed always gives the same frame.

import { findPath, foeAt, foeInReach } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_QUEST, SCREEN_TITLE } from './render.js';

/** The tile holding a feature of the given kind, or null. */
function featureTile(state, match) {
  for (const [k, feat] of Object.entries(state.features)) {
    if (match(feat)) {
      const [x, y] = k.split(',').map(Number);
      return { x, y };
    }
  }
  return null;
}

/** The reachable tile next to a foe, closest to the player. */
function adjacentTile(state, foe) {
  let best = null;
  let bestLen = Infinity;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = { x: foe.x + dx, y: foe.y + dy };
    const path = findPath(state, state.player, t);
    if (path && path.length < bestLen) {
      best = t;
      bestLen = path.length;
    }
  }
  return best;
}

/**
 * Walk the world toward a goal, fighting only what blocks the way. A goal is
 * { target(state), done(state) }. The pilot routes around foes where it can,
 * mends when hurt, guards when pressed, and only strikes a foe that stands on
 * its next step or leaves it no path. Returns how the walk ended, and the
 * turns it took, for the build report.
 */
function walkTo(world, goal, opts = {}) {
  const state = world.state;
  const maxTurns = opts.maxTurns ?? 600;
  const startTurns = state.player.turns;
  let guard = 0;
  while (guard < maxTurns) {
    guard += 1;
    if (state.over) return { end: 'over', turns: state.player.turns - startTurns };
    if (goal.done(state)) return { end: 'done', turns: state.player.turns - startTurns };
    const foe = foeInReach(state);
    if (foe) {
      // A foe in reach is a fight, not a walk-past: slipping away costs a
      // free swing every step, and the foe keeps pace. Fight it.
      if (opts.reckless) world.act({ kind: 'combat', option: 'strike' });
      else if (foe.typeId === 'beast' && state.consumables.flare > 0 && !foe.flared) world.act({ kind: 'combat', option: 'flare' });
      else if (state.player.hp <= 10 && state.consumables.tonic > 0) world.act({ kind: 'combat', option: 'tonic' });
      else if (state.player.hp <= 12) world.act({ kind: 'combat', option: 'guard' });
      // Big foes are worth a feint: stagger them, then land a critical strike.
      else if (foe.hp > 8 && state.player.hp > 14 && !foe.staggered) world.act({ kind: 'combat', option: 'feint' });
      else world.act({ kind: 'combat', option: 'strike' });
      continue;
    }
    const target = goal.target(state);
    if (!target) return { end: 'no-target', turns: state.player.turns - startTurns };
    if (state.player.x === target.x && state.player.y === target.y) {
      // On the goal tile without the goal done and no foe in reach: the
      // goal itself is elsewhere now (a foe that moved off). Stop here.
      return { end: 'arrived', turns: state.player.turns - startTurns };
    }
    let path = findPath(state, state.player, target, { avoidFoes: !opts.reckless });
    if (!path) {
      // No way around the foes: walk straight at the goal and fight whatever
      // stands in the gap. A foe in a one-tile pass is a fight, not a wall.
      path = findPath(state, state.player, target);
    }
    if (!path || path.length === 0) {
      return { end: 'no-path', turns: state.player.turns - startTurns };
    }
    const step = path[0];
    world.act({ kind: 'move', dx: step.x - state.player.x, dy: step.y - state.player.y });
  }
  return { end: 'timeout', turns: state.player.turns - startTurns };
}

/** The nearest living foe the player can actually reach, by path length. */
function nearestFoe(state) {
  let best = null;
  let bestLen = Infinity;
  for (const foe of state.enemies) {
    if (!foe.alive) continue;
    const tile = adjacentTile(state, foe);
    if (!tile) continue;
    const path = findPath(state, state.player, tile, { avoidFoes: true });
    if (path && path.length < bestLen) {
      best = foe;
      bestLen = path.length;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene and return the screen to draw over it, plus
 * a short account of what the autopilot did.
 */
export function stageShot(name, world) {
  const state = world.state;
  const notes = [];
  if (name === 'encounter') {
    const foe = nearestFoe(state);
    if (!foe) return { screen: SCREEN_PLAY, notes: ['no foe found'] };
    const result = walkTo(world, {
      target: (s) => adjacentTile(s, foe),
      done: (s) => !!foeInReach(s),
    }, { maxTurns: 200 });
    notes.push(`walked to a ${foe.type.name} in ${result.turns} turns (${result.end})`);
    return { screen: SCREEN_PLAY, notes };
  }
  if (name === 'quest') {
    const legs = [
      {
        name: 'crampons',
        target: (s) => featureTile(s, (f) => f.kind === 'chest' && f.gear === 'crampons'),
        done: (s) => s.gear.crampons,
      },
      {
        name: 'true clue',
        target: (s) => featureTile(s, (f) => f.kind === 'stone' && f.clue),
        done: (s) => s.clueFound,
      },
      {
        name: 'quest objective',
        target: (s) => {
          if (s.questType === 'relic') return featureTile(s, (f) => f.kind === 'relic');
          if (s.questType === 'curse') return featureTile(s, (f) => f.kind === 'bell');
          const beast = s.enemies.find((e) => e.typeId === 'beast' && e.alive);
          return beast ? adjacentTile(s, beast) : null;
        },
        done: (s) => s.questDone,
      },
    ];
    for (const leg of legs) {
      const result = walkTo(world, leg, { maxTurns: 800 });
      notes.push(`${leg.name}: ${result.end} in ${result.turns} turns`);
      if (result.end !== 'done' && result.end !== 'over') break;
      if (state.over) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_QUEST, notes };
  }
  if (name === 'end') {
    // A reckless run: grab crampons, pick a fight with every reachable foe
    // in the pass, then go and pick a fight with the Beast — never guard,
    // never mend. Wounded by the sweep, the Beast finishes the job.
    walkTo(world, {
      target: (s) => featureTile(s, (f) => f.kind === 'chest' && f.gear === 'crampons'),
      done: (s) => s.gear.crampons,
    }, { reckless: true, maxTurns: 400 });
    let guard = 0;
    while (!state.over && guard < 40) {
      guard += 1;
      const foe = nearestFoe(state);
      if (!foe || foe.typeId === 'beast') break;
      const result = walkTo(world, {
        target: (s) => adjacentTile(s, foe),
        done: (s) => s.over !== null || !foe.alive,
      }, { reckless: true, maxTurns: 300 });
      if (result.end === 'timeout' || result.end === 'no-path' || result.end === 'no-target') break;
    }
    const beast = state.enemies.find((e) => e.typeId === 'beast' && e.alive);
    if (beast && !state.over) {
      const result = walkTo(world, {
        target: (s) => adjacentTile(s, beast),
        done: (s) => s.over !== null || !beast.alive,
      }, { reckless: true, maxTurns: 900 });
      notes.push(`the Beast: ${result.end} in ${result.turns} turns`);
    }
    // If the Beast fell too, keep fighting the nearest reachable foe until
    // the run ends.
    guard = 0;
    while (!state.over && guard < 40) {
      guard += 1;
      const foe = nearestFoe(state);
      if (!foe) break;
      const result = walkTo(world, {
        target: (s) => adjacentTile(s, foe),
        done: (s) => s.over !== null || !foe.alive,
      }, { reckless: true, maxTurns: 300 });
      if (result.end === 'timeout' || result.end === 'no-path' || result.end === 'no-target') break;
    }
    notes.push(state.over ? `died after ${state.player.turns} turns: ${state.over.cause}` : 'survived — end scene fell short');
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, notes };
  }
  // start (and anything else): the title over a fresh pass.
  return { screen: SCREEN_TITLE, notes: ['title over a fresh pass'] };
}
