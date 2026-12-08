// Keyboard and pointer input. Discrete presses are queued as bit flags.
// v4 adds T (formation), W (weather), R (goal replay) and pointer-aimed penalties.

export const ACTION_PASS = 1;
export const ACTION_SHOOT = 2;
export const ACTION_SWITCH = 4;
export const ACTION_PAUSE = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_FORMATION = 32;
export const ACTION_WEATHER = 64;
export const ACTION_REPLAY = 128;

const HANDLED_CODES = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyW', 'KeyT', 'KeyR',
]);

export function createInput(canvas) {
  const heldKeys = new Set();
  let queuedActions = 0;
  let pointerAim = null;
  let pointerUsed = false;

  function onKeyDown(event) {
    if (HANDLED_CODES.has(event.code)) event.preventDefault();
    if (heldKeys.has(event.code)) return;
    heldKeys.add(event.code);

    switch (event.code) {
      case 'KeyJ':
      case 'Space':
        queuedActions |= ACTION_PASS;
        break;
      case 'KeyK':
        queuedActions |= ACTION_SHOOT;
        break;
      case 'KeyQ':
        queuedActions |= ACTION_SWITCH;
        break;
      case 'KeyT':
        queuedActions |= ACTION_FORMATION;
        break;
      case 'KeyW':
        queuedActions |= ACTION_WEATHER;
        break;
      case 'KeyR':
        queuedActions |= ACTION_REPLAY;
        break;
      case 'KeyP':
      case 'Escape':
        queuedActions |= ACTION_PAUSE;
        break;
      case 'Enter':
        queuedActions |= ACTION_CONFIRM;
        pointerUsed = false;
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function onPointerDown(event) {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.height > 0) {
      const relativeY = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      pointerAim = Math.max(-1, Math.min(1, relativeY));
    }
    pointerUsed = true;
    queuedActions |= ACTION_CONFIRM;
  }

  function onBlur() {
    heldKeys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  function isDown(code) {
    return heldKeys.has(code);
  }

  function direction() {
    let mx = (isDown('KeyD') || isDown('ArrowRight') ? 1 : 0)
      - (isDown('KeyA') || isDown('ArrowLeft') ? 1 : 0);
    let my = (isDown('KeyS') || isDown('ArrowDown') ? 1 : 0)
      - (isDown('ArrowUp') ? 1 : 0);
    const magnitude = Math.hypot(mx, my);
    if (magnitude > 1) {
      mx /= magnitude;
      my /= magnitude;
    }
    return {
      mx,
      my,
      sprint: isDown('ShiftLeft') || isDown('ShiftRight'),
    };
  }

  // Penalty direction comes from the pointer's vertical position; Enter is random.
  function aim() {
    return pointerUsed && pointerAim !== null ? pointerAim : null;
  }

  function takeActions() {
    const drained = queuedActions;
    queuedActions = 0;
    return drained;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointerdown', onPointerDown);
  }

  return { direction, takeActions, isDown, aim, destroy };
}
