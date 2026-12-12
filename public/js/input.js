const MAP = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyJ: 'light', KeyK: 'heavy', KeyL: 'weapon', KeyI: 'skill',
  KeyU: 'block', Space: 'block',
};

export function createInput() {
  const held = {
    left: false, right: false, up: false, down: false,
    light: false, heavy: false, weapon: false, skill: false, block: false,
  };
  let stick = null;

  addEventListener('keydown', (e) => {
    if (e.target && e.target.matches && e.target.matches('input, textarea')) return;
    const k = MAP[e.code];
    if (!k) return;
    e.preventDefault();
    held[k] = true;
  });
  addEventListener('keyup', (e) => {
    const k = MAP[e.code];
    if (!k) return;
    held[k] = false;
  });
  addEventListener('blur', () => {
    for (const k of Object.keys(held)) held[k] = false;
    stick = null;
  });

  function bindTouch(root) {
    const stickEl = root.querySelector('#stick');
    const knob = root.querySelector('#knob');
    let pointer = null;
    const buttons = new Map();

    stickEl.addEventListener('pointerdown', (e) => {
      pointer = e.pointerId;
      stickEl.setPointerCapture(e.pointerId);
      move(e);
    });
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === pointer) move(e); });
    const end = (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      stick = null;
      knob.style.transform = 'translate(-50%, -50%)';
    };
    stickEl.addEventListener('pointerup', end);
    stickEl.addEventListener('pointercancel', end);

    function move(e) {
      const r = stickEl.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = (r.top + r.height / 2) - e.clientY;
      const max = r.width * 0.38;
      const cx = Math.max(-max, Math.min(max, dx));
      const cy = Math.max(-max, Math.min(max, dy));
      knob.style.transform = `translate(calc(-50% + ${cx}px), calc(-50% + ${-cy}px))`;
      stick = { x: cx / max, y: cy / max };
    }

    root.querySelectorAll('[data-act]').forEach((btn) => {
      const act = btn.dataset.act;
      const down = (e) => {
        e.preventDefault();
        buttons.set(e.pointerId, act);
        held[act] = true;
        btn.classList.add('on');
      };
      const up = (e) => {
        if (buttons.get(e.pointerId) !== act) return;
        buttons.delete(e.pointerId);
        held[act] = [...buttons.values()].includes(act);
        if (!held[act]) btn.classList.remove('on');
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    });
  }

  function mask() {
    let left = held.left;
    let right = held.right;
    let up = held.up;
    let down = held.down;
    if (stick) {
      left = stick.x < -0.28;
      right = stick.x > 0.28;
      up = held.up || stick.y > 0.45;
      down = stick.y < -0.42;
    }
    let m = 0;
    if (left) m |= 1;
    if (right) m |= 2;
    if (up) m |= 4;
    if (down) m |= 8;
    if (held.light) m |= 16;
    if (held.heavy) m |= 32;
    if (held.weapon) m |= 64;
    if (held.skill) m |= 128;
    if (held.block) m |= 256;
    return m;
  }

  return { mask, bindTouch, held };
}
