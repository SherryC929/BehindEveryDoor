import test from 'node:test';
import assert from 'node:assert/strict';
import { setupPanelEffects } from '../src/panel-effects.js';

test('actual mouse activates tilt despite coarse media queries; touch, pen and reduced motion stay static', () => {
  const callbacks = new Map(); let next = 0; let time = 0;
  const queries = [];
  const reduced = Object.assign(new EventTarget(), { matches: false });
  const win = Object.assign(new EventTarget(), {
    matchMedia: query => {
      queries.push(query);
      if (query.includes('reduced')) return reduced;
      return Object.assign(new EventTarget(), { matches: query === '(hover: none)' || query === '(pointer: coarse)' });
    },
    requestAnimationFrame: fn => { callbacks.set(++next, fn); return next; },
    cancelAnimationFrame: id => callbacks.delete(id),
  });
  const originals = [globalThis.window, globalThis.MutationObserver, globalThis.ResizeObserver];
  let mutation; let resized;
  globalThis.window = win;
  globalThis.MutationObserver = class { constructor(fn) { mutation = fn; } observe() {} disconnect() {} };
  globalThis.ResizeObserver = class { constructor(fn) { resized = fn; } observe() {} disconnect() {} };
  const styles = new Map(); let reads = 0; let hidden = false;
  const surface = Object.assign(new EventTarget(), {
    scrollTop: 0,
    style: { setProperty: (key, value) => styles.set(key, value) },
    querySelector: () => ({ offsetTop: 22, offsetHeight: 600 }),
  });
  const panel = Object.assign(new EventTarget(), {
    style: { transform: 'translateX(10px)', opacity: '.5' },
    querySelector: () => surface,
    getAttribute: () => hidden ? 'true' : 'false',
    getBoundingClientRect: () => { reads++; return { left: 100, top: 100, width: 400, height: 600 }; },
  });
  const pointer = (type, x, y, extra = {}) => panel.dispatchEvent(Object.assign(new Event(type), {
    pointerType: 'mouse', clientX: x, clientY: y, buttons: 0, ...extra,
  }));
  function step() { const pending = [...callbacks.values()]; callbacks.clear(); time += 16; pending.forEach(fn => fn(time)); }
  function settle() { for (let i = 0; i < 160 && callbacks.size; i++) step(); assert.equal(callbacks.size, 0); }
  const number = key => parseFloat(styles.get(key));
  let dispose;
  try {
    dispose = setupPanelEffects(panel);
    assert.deepEqual(queries, ['(prefers-reduced-motion: reduce)']);
    pointer('pointerenter', 100, 100);
    step();
    assert.ok(number('--tilt-x') > 0 && number('--tilt-x') < 5);
    settle();
    assert.equal(number('--pointer-x'), 0); assert.equal(number('--pointer-y'), 0);
    assert.equal(number('--tilt-x'), 5); assert.equal(number('--tilt-y'), -5);
    const priorReads = reads;
    for (let i = 0; i < 100; i++) pointer('pointermove', 500, 700);
    assert.equal(reads, priorReads, 'Pointer movement must not read layout');
    assert.equal(callbacks.size, 1, 'Coalesce pointer updates');
    settle();
    assert.equal(number('--pointer-x'), 100); assert.equal(number('--tilt-x'), -5);
    assert.equal(number('--tilt-y'), 5);
    pointer('pointermove', 100, 100, { buttons: 1 }); settle();
    assert.equal(number('--tilt-y'), 5, 'Pressing a control does not rotate the card');
    panel.dispatchEvent(new Event('click')); settle();
    assert.equal(number('--tilt-y'), 5);
    surface.scrollTop = 100; surface.dispatchEvent(new Event('scroll')); settle();
    assert.equal(number('--light-y'), 700);
    pointer('pointerleave', 500, 700); settle();
    assert.equal(number('--tilt-x'), 0); assert.equal(number('--light-opacity'), 0);
    pointer('pointerenter', 500, 100); settle();
    hidden = true; mutation(); settle();
    assert.equal(number('--tilt-y'), 0);
    pointer('pointermove', 500, 100); settle(); assert.equal(number('--light-opacity'), 0);
    hidden = false; mutation(); assert.equal(number('--tilt-y'), 0);
    pointer('pointerenter', 500, 100, { pointerType: 'touch' }); settle();
    assert.equal(number('--tilt-y'), 0);
    pointer('pointermove', 500, 100, { pointerType: 'touch' }); settle();
    assert.equal(number('--light-opacity'), 0);
    pointer('pointerenter', 500, 100, { pointerType: 'pen' }); settle();
    assert.equal(number('--tilt-y'), 0);
    pointer('pointermove', 500, 100); settle();
    assert.equal(number('--tilt-y'), 5, 'Mouse movement alone can activate effects');
    pointer('pointermove', 500, 100, { pointerType: 'pen' }); settle();
    assert.equal(number('--tilt-y'), 0);
    assert.equal(number('--light-opacity'), 0);
    pointer('pointerenter', 500, 100); settle();
    reduced.matches = true; reduced.dispatchEvent(new Event('change'));
    assert.equal(number('--tilt-y'), 0, 'Preference change immediately resets active tilt');
    pointer('pointerenter', 500, 100); settle(); assert.equal(number('--tilt-y'), 0);
    pointer('pointermove', 500, 100); settle(); assert.equal(number('--light-opacity'), 0);
    reduced.matches = false; reduced.dispatchEvent(new Event('change'));
    pointer('pointerenter', 500, 100); settle(); assert.equal(number('--tilt-y'), 5);
    resized();
    assert.deepEqual(panel.style, { transform: 'translateX(10px)', opacity: '.5' });
    assert.ok([...styles.keys()].every(key => key.startsWith('--')));
  } finally {
    dispose?.();
    [globalThis.window, globalThis.MutationObserver, globalThis.ResizeObserver] = originals;
  }
});
