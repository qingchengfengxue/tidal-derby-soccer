// Keyboard and mouse input, turned into one plain intent object per frame.
export const ACTION_PASS = 1;
export const ACTION_SHOOT = 2;
export const ACTION_SWITCH = 4;
export const ACTION_PAUSE = 8;
export const ACTION_CONFIRM = 16;

export function createInput(canvas) {
  const held = new Set();
  const queued = [];

  function code(event) {
    return event.code || event.key;
  }

  window.addEventListener('keydown', (event) => {
    const c = code(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) event.preventDefault();
    held.add(c);
    if (!event.repeat) {
      if (c === 'KeyJ' || c === 'Space') queued.push(ACTION_PASS);
      if (c === 'KeyK' || c === 'Enter') queued.push(ACTION_SHOOT);
      if (c === 'KeyQ') queued.push(ACTION_SWITCH);
      if (c === 'KeyP' || c === 'Escape') queued.push(ACTION_PAUSE);
      if (c === 'Space') queued.push(ACTION_CONFIRM);
    }
  });
  window.addEventListener('keyup', (event) => held.delete(code(event)));
  canvas.addEventListener('pointerdown', () => queued.push(ACTION_CONFIRM));

  function direction() {
    const mx = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
    const my = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
    const length = Math.sqrt(mx * mx + my * my) || 1;
    return { mx: mx / length, my: my / length, sprint: held.has('ShiftLeft') || held.has('ShiftRight') };
  }

  function takeActions() {
    let flags = 0;
    for (const action of queued) flags |= action;
    queued.length = 0;
    return flags;
  }

  return { direction, takeActions };
}
