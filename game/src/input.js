// Keyboard and pointer input. One keypress is one turn: movement keys and
// combat keys are queued as actions and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Clicking an
// adjacent map tile moves (or strikes); clicking a combat option uses it.

export const ACTION_CONFIRM = 1;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const COMBAT_KEYS = {
  Digit1: 'strike', Digit2: 'guard', Digit3: 'feint',
  Digit4: 'tonic', Digit5: 'stepback', KeyF: 'flare',
};
const CONFIRM = new Set(['Space', 'Enter']);

export function createInput(canvas, handlers) {
  const queue = [];

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (MOVES[event.code]) {
      queue.push({ kind: 'move', dx: MOVES[event.code][0], dy: MOVES[event.code][1] });
      event.preventDefault();
    } else if (COMBAT_KEYS[event.code]) {
      queue.push({ kind: 'combat', option: COMBAT_KEYS[event.code] });
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      queue.push({ kind: 'confirm' });
      event.preventDefault();
    } else if (event.code === 'KeyQ') queue.push({ kind: 'quest' });
    else if (event.code === 'KeyH') queue.push({ kind: 'help' });
    else if (event.code === 'KeyP' || event.code === 'Escape') queue.push({ kind: 'pause' });
    else if (event.code === 'KeyR') queue.push({ kind: 'restart' });
    else if (event.code === 'KeyN') queue.push({ kind: 'newseed' });
    else return;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = handlers.toLogical(event.clientX, event.clientY);
    const option = handlers.optionHit(pos.x, pos.y);
    if (option) {
      queue.push({ kind: 'combat', option: option.id, enabled: option.enabled });
      return;
    }
    const tile = handlers.mapTileAt(pos.x, pos.y);
    if (tile) queue.push({ kind: 'click', x: tile.x, y: tile.y });
    else queue.push({ kind: 'confirm' });
  });

  return {
    /** The queued actions since the last call, in order. */
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}
