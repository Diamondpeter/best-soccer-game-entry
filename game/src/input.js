// Coal City Derby — keyboard and mouse, read fresh every frame.
// WASD or arrows move, Shift sprints, X passes, Space or Z shoots,
// left click passes toward the click (or sets a run target when the
// ball is loose), right click shoots, P pauses, M mutes, R restarts.
export const ACTION_PASS = 'pass';
export const ACTION_SHOOT = 'shoot';
export const ACTION_PAUSE = 'pause';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEY_ACTIONS = {
  KeyX: ACTION_PASS,
  Space: ACTION_SHOOT,
  KeyZ: ACTION_SHOOT,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
};

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, inside: false };
  let click = null; // {x, y, button} waiting to be consumed
  let wheel = 0;

  function scaleEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) {
      down.add(e.code);
      pressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => {
    down.clear();
    pressed.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = scaleEvent(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const p = scaleEvent(e);
    click = { x: p.x, y: p.y, button: e.button };
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    wheel += e.deltaY;
  }, { passive: true });

  return {
    mouse,
    /** -1/0/1 on each axis from the held movement keys. */
    moveAxis() {
      let x = 0;
      let y = 0;
      for (const [code, [dx, dy]] of Object.entries(MOVE_KEYS)) {
        if (down.has(code)) {
          x += dx;
          y += dy;
        }
      }
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    sprinting() {
      return down.has('ShiftLeft') || down.has('ShiftRight');
    },
    /** True once for the frame the key went down. */
    actionPressed(action) {
      for (const code of pressed) {
        if (KEY_ACTIONS[code] === action) return true;
      }
      return false;
    },
    /** The waiting mouse click, if any, in pitch coordinates. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    takeWheel() {
      const w = wheel;
      wheel = 0;
      return w;
    },
    /** Clear the just-pressed set; call once per frame after the update. */
    endFrame() {
      pressed.clear();
    },
  };
}
