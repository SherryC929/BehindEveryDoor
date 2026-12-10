import test from 'node:test';
import assert from 'node:assert/strict';
import { createSurfaceDrag } from '../src/surface-drag.js';
import { audioManager } from '../src/audio-manager.js';

class Element extends EventTarget {
  style = {}; captured = null;
  setPointerCapture(id) { this.captured = id; }
  hasPointerCapture(id) { return this.captured === id; }
  releasePointerCapture() { this.captured = null; }
  remove() { this.removed = true; }
}
test('pointer capture, single commit, invalid drop, Escape, interruption and mode guards', () => {
  const previousWindow = globalThis.window, previousDocument = globalThis.document;
  const previousPlay = audioManager.play, sounds = []; audioManager.play = name => sounds.push(name);
  const win = new EventTarget(), doc = new EventTarget(), ghosts = [], classes = new Set();
  doc.createElement = () => { const node = new Element(); ghosts.push(node); return node; };
  doc.body = { append() {}, classList: { add: name => classes.add(name), remove: name => classes.delete(name) } };
  globalThis.window = win; globalThis.document = doc;
  let enabled = true, commits = 0, discards = 0, previews = 0, hint;
  const history = { makePreview() { previews++; return {}; }, position(mesh, point) { mesh.point = point; }, commit(mesh) { assert.equal(mesh.point.x, 50); commits++; return { id: String(commits) }; }, discard() { discards++; } };
  const surface = { pick: x => x === 50 ? { x: 50, y: 2 } : null };
  const source = new Element();
  const pointer = (target, type, x = 0, id = 1) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: id, button: 0, clientX: x, clientY: 20 }));
  let drag;
  try {
    drag = createSurfaceDrag({ surface, history, canStart: () => enabled, onHint: text => { hint = text; } });
    drag.bind(source, { texture: {}, url: '/1.png' });
    pointer(source, 'pointerdown'); assert.equal(source.captured, 1);
    pointer(source, 'pointerdown', 0, 2); assert.equal(previews, 1);
    pointer(win, 'pointermove', 50); assert.equal(ghosts.at(-1).hidden, true); assert.match(hint, /Release/);
    pointer(win, 'pointerup', 50); pointer(win, 'pointerup', 50); assert.equal(commits, 1);
    assert.equal(source.captured, null); assert.ok(ghosts.at(-1).removed); assert.equal(classes.size, 0);
    pointer(source, 'pointerdown'); pointer(win, 'pointerup'); assert.equal(discards, 1);
    pointer(source, 'pointerdown'); win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' })); assert.equal(discards, 2);
    pointer(source, 'pointerdown'); pointer(win, 'pointercancel'); assert.equal(discards, 3);
    pointer(source, 'pointerdown'); win.dispatchEvent(new Event('blur')); assert.equal(discards, 4);
    pointer(source, 'pointerdown'); drag.cancel(); assert.equal(discards, 5);
    pointer(source, 'pointerdown'); enabled = false; pointer(win, 'pointerup', 50); assert.equal(discards, 6); assert.equal(commits, 1);
    const count = previews; pointer(source, 'pointerdown'); assert.equal(previews, count);
    assert.ok(ghosts.every(ghost => ghost.removed));
    assert.deepEqual(sounds, ['placement']);
    enabled = true; drag.bind(new Element(), { type: 'note', texture: {}, url: '/note.png' });
    const note = new Element(); drag.bind(note, { type: 'note', texture: {}, url: '/note.png' });
    pointer(note, 'pointerdown'); pointer(win, 'pointerup', 50);
    assert.deepEqual(sounds, ['placement', 'placement']);
  } finally { drag?.destroy(); audioManager.play = previousPlay; globalThis.window = previousWindow; globalThis.document = previousDocument; }
});
