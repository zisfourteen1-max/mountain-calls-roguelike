// Boot and the one loop: input is read every frame, one keypress is one
// turn, and the renderer paints what is there. The game moves between six
// screens: title, play, quest, help, paused and game over.
//
// ?seed=N fixes the pass. ?shot=start|encounter|quest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createWorld, findPath, foeAt } from './world.js';
import { createInput } from './input.js';
import {
  createRenderer, SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_QUEST, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(seed);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  window.__shotNotes = scene.notes;
  console.log(`shot ${name}: ${scene.notes.join(' | ')}`);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    toLogical: (x, y) => renderer.toLogical(x, y),
    optionHit: (x, y) => renderer.optionHit(x, y),
    mapTileAt: (x, y) => renderer.mapTileAt(x, y),
  });
  let screen = SCREEN_TITLE;
  // A read-only handle for automated checks (and the curious): the live
  // state and screen, nothing that plays the game for you.
  window.__mountain = {
    state: () => world.state,
    screen: () => screen,
  };

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and the latest line of the log.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    screen = SCREEN_PLAY;
    announce('Playing. The mountain waits.');
  }

  function restart(sameSeed) {
    if (sameSeed) {
      world.reset();
    } else {
      world = createWorld(Math.floor(Math.random() * 4294967296));
    }
    screen = SCREEN_PLAY;
    announce('A new run begins.');
  }

  function handleActions() {
    for (const action of input.takeActions()) {
      if (action.kind === 'confirm') {
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_OVER) restart(true);
        continue;
      }
      if (action.kind === 'restart') {
        if (screen !== SCREEN_TITLE) restart(true);
        continue;
      }
      if (action.kind === 'newseed') {
        if (screen !== SCREEN_TITLE) restart(false);
        continue;
      }
      if (action.kind === 'pause') {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        } else if (screen === SCREEN_PAUSED) {
          screen = SCREEN_PLAY;
          announce('Playing.');
        } else if (screen === SCREEN_QUEST || screen === SCREEN_HELP) {
          screen = SCREEN_PLAY;
        }
        continue;
      }
      if (action.kind === 'quest') {
        if (screen === SCREEN_PLAY) screen = SCREEN_QUEST;
        else if (screen === SCREEN_QUEST) screen = SCREEN_PLAY;
        continue;
      }
      if (action.kind === 'help') {
        if (screen === SCREEN_PLAY) screen = SCREEN_HELP;
        else if (screen === SCREEN_HELP) screen = SCREEN_PLAY;
        continue;
      }
      if (screen !== SCREEN_PLAY || world.state.over) continue;
      if (action.kind === 'move' || action.kind === 'combat') {
        if (action.kind === 'combat' && action.enabled === false) continue;
        world.act(action);
      } else if (action.kind === 'click') {
        const state = world.state;
        const dx = action.x - state.player.x;
        const dy = action.y - state.player.y;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
          world.act({ kind: 'move', dx, dy });
        } else if (foeAt(state, action.x, action.y)) {
          const path = findPath(state, state.player, action.x, action.y);
          if (path && path.length > 0) {
            const step = path[0];
            world.act({ kind: 'move', dx: step.x - state.player.x, dy: step.y - state.player.y });
          }
        } else {
          const path = findPath(state, state.player, action);
          if (path && path.length > 0) {
            const step = path[0];
            world.act({ kind: 'move', dx: step.x - state.player.x, dy: step.y - state.player.y });
          }
        }
      }
      if (world.state.over) {
        screen = SCREEN_OVER;
        announce(world.state.over.kind === 'won' ? 'You made it home. The mountain lets you go.' : `You died. ${world.state.over.cause}`);
      } else if (world.state.log.length > 0) {
        announce(world.state.log[world.state.log.length - 1]);
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses a running game rather than letting foes close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
