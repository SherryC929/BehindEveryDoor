import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { layoutNote, wrapNote, isNoteValid, NOTE_SIZE_FRACTION } from '../src/note-texture.js';
import { createPlacementHistory } from '../src/door-placement.js';
import { topDecoration } from '../src/note-reader.js';
import { setupNotes } from '../src/notes.js';

test('note layout preserves Unicode, whitespace, explicit newlines and long words without truncation', () => {
  const measure = (text, size) => [...text].length * size;
  for (const text of ['Hello world\nAnother line', '你好世界'.repeat(40), 'a'.repeat(160), '👩‍🎨 café 🌿', '\n'.repeat(159) + 'x']) {
    const layout = layoutNote(text, measure, 850, 850);
    assert.ok(layout.lines.length * layout.lineHeight <= 850);
    assert.ok(layout.lines.every(line => measure(line, layout.size) <= 850));
    assert.equal(layout.lines.join('').replace(/\n/g, ''), text.replace(/\n/g, ''));
  }
  assert.deepEqual(wrapNote('a\n\nb', text => text.length, 10), ['a', '', 'b']);
  assert.equal(isNoteValid(' \n\t'), false); assert.equal(isNoteValid('你好'), true);
  assert.ok(NOTE_SIZE_FRACTION >= .3 && NOTE_SIZE_FRACTION <= .35);
});

test('typed Undo preserves interleaved records and disposes only note-owned textures', () => {
  const history = createPlacementHistory(new THREE.Group());
  const stickerTexture = new THREE.Texture(); let sharedDisposed = 0;
  stickerTexture.addEventListener('dispose', () => sharedDisposed++);
  const add = (type, texture, text) => {
    const asset = { id: type, type, texture, text, color: '#f2e9c9', ownsTexture: type === 'note', width: .4, height: .4 };
    const mesh = history.makePreview(asset); history.position(mesh, { x: .7, y: 2 }); return history.commit(mesh, asset);
  };
  const first = add('note', new THREE.Texture(), '<b>你好</b>\nOriginal text');
  let disposed = 0; first.mesh.material.map.addEventListener('dispose', () => disposed++);
  const sticker = add('sticker', stickerTexture);
  const last = add('note', new THREE.Texture(), 'Last');
  assert.equal(first.mesh.userData.record.text, '<b>你好</b>\nOriginal text');
  assert.equal(history.undo('sticker'), sticker);
  assert.equal(sharedDisposed, 0);
  assert.equal(history.undo('note'), last); assert.equal(history.undo('note'), first);
  assert.equal(disposed, 1); assert.equal(history.undo('note'), undefined);
});

test('reading picks the visible top decoration, never a note under an opaque sticker', () => {
  const hit = (type, order, alpha = 1) => ({ object: { visible: true, userData: { record: { type, order }, alphaAt: () => alpha } } });
  assert.equal(topDecoration([hit('note', 1), hit('note', 3), hit('note', 2)]).order, 3);
  assert.equal(topDecoration([hit('note', 1), hit('sticker', 2)]).type, 'sticker');
  assert.equal(topDecoration([hit('note', 1), hit('sticker', 2, 0)]).type, 'note');
});

class Element extends EventTarget {
  value = ''; style = { setProperty() {} }; children = []; attributes = {}; dataset = {}; captured = null;
  setAttribute(key, value) { this.attributes[key] = value; }
  querySelector(key) { return this.map[key]; }
  querySelectorAll() { return this.children; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  focus() {}
  setPointerCapture(id) { this.captured = id; }
  hasPointerCapture(id) { return this.captured === id; }
  releasePointerCapture() { this.captured = null; }
  remove() {}
}
test('editing, preparing, cancelling, editing again and successful drop preserve or reset the correct draft', () => {
  const originalDoc = globalThis.document, originalWin = globalThis.window;
  const root = new Element(); root.map = Object.fromEntries(['#note-text', '#note-ready', '#note-count', '#note-hint', '#finish-note', '#edit-note', '#undo-note', '.paper-colors', '.note-paper'].map(key => [key, new Element()]));
  const color = new Element(); color.dataset.paper = '#e3dcf0'; root.children = [color];
  const doc = new EventTarget(); doc.querySelector = () => root; doc.elementFromPoint = () => null;
  doc.createElement = () => new Element(); doc.body = { append() {}, classList: { add() {}, remove() {} } };
  globalThis.document = doc; globalThis.window = new EventTarget();
  let controller, textureDisposals = 0;
  const history = createPlacementHistory(new THREE.Group());
  const pointer = (target, type, x = 0) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { button: 0, pointerId: 1, clientX: x, clientY: 0 }));
  try {
    controller = setupNotes({ history, surface: { pick: x => x === 1 ? { x: .7, y: 2 } : null }, canInteract: () => true, onChange() {}, makeAsset(text, color) {
      const texture = new THREE.Texture(); texture.addEventListener('dispose', () => textureDisposals++);
      return { type: 'note', text, color, texture, ownsTexture: true, width: .4, height: .4, url: 'test' };
    } });
    const text = root.map['#note-text'], ready = root.map['#note-ready'], finish = root.map['#finish-note'];
    assert.equal(finish.disabled, true);
    text.value = '  '; text.dispatchEvent(new Event('input')); assert.equal(finish.disabled, true);
    text.value = '你好\nMy day'; text.dispatchEvent(new Event('input')); color.click(); finish.click();
    assert.equal(text.hidden, true); assert.equal(ready.textContent, text.value); assert.equal(history.records.length, 0);
    pointer(ready, 'pointerdown'); pointer(window, 'pointerup');
    assert.equal(text.value, '你好\nMy day'); assert.equal(ready.hidden, false); assert.equal(textureDisposals, 0);
    root.map['#edit-note'].click(); assert.equal(text.hidden, false); assert.equal(textureDisposals, 1);
    finish.click(); pointer(ready, 'pointerdown'); pointer(window, 'pointerup', 1);
    assert.equal(text.value, ''); assert.equal(ready.hidden, true); assert.equal(history.records.length, 1);
    assert.equal(history.records[0].text, '你好\nMy day'); assert.equal(history.records[0].color, '#e3dcf0');
    root.map['#undo-note'].click(); assert.equal(history.records.length, 0); assert.equal(textureDisposals, 2);
  } finally { controller?.drag.destroy(); globalThis.document = originalDoc; globalThis.window = originalWin; }
});
