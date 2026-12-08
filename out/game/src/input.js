// Keyboard and pointer input. Discrete presses are queued as bit flags.

export const ACTION_PASS = 1;
export const ACTION_SHOOT = 2;
export const ACTION_SWITCH = 4;
export const ACTION_PAUSE = 8;
export const ACTION_CONFIRM = 16;

const HANDLED_CODES = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
]);

export function createInput(canvas) {
  const heldKeys = new Set();
  let queuedActions = 0;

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
      case 'KeyP':
      case 'Escape':
        queuedActions |= ACTION_PAUSE;
        break;
      case 'Enter':
        queuedActions |= ACTION_CONFIRM;
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function onPointerDown() {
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
      - (isDown('KeyW') || isDown('ArrowUp') ? 1 : 0);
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

  return { direction, takeActions, isDown, destroy };
}
