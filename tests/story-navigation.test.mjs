import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decorateStoryButton } from '../src/story-navigation.js';

test('story navigation uses original PNGs, accessible labels and equal-scale image axes without replacing handlers', () => {
  const previous = globalThis.document;
  const node = () => ({ style: {}, attrs: {}, children: [], events: {}, classList: { values: new Set(), add(...names) { names.forEach(name => this.values.add(name)); }, remove(name) { this.values.delete(name); } }, addEventListener(name, fn) { this.events[name] = fn; }, setAttribute(key, value) { this.attrs[key] = value; }, append(...nodes) { this.children.push(...nodes); }, replaceChildren(...nodes) { this.children = nodes; } });
  globalThis.document = { createElement: node };
  try {
    for (const [kind, label] of [['journey', 'Continue my journey'], ['scrapbook', 'Take a break with our scrapbook']]) {
      const button = node(), handler = () => {}; button.onclick = handler;
      decorateStoryButton(button, kind);
      const [art, caption] = button.children, image = art.children[0];
      assert.equal(button.onclick, handler);
      assert.equal(button.attrs['aria-label'], label); assert.equal(caption.textContent, label);
      assert.ok(fs.existsSync(new URL(image.src)));
      assert.equal(image.draggable, false); assert.equal(image.alt, '');
      assert.ok(parseFloat(image.style.width) > 60); assert.equal(image.style.height, undefined);
      button.events.pointerenter({ pointerType: 'touch' }); assert.equal(button.classList.values.has('is-pointer-hover'), false);
      button.events.pointerenter({ pointerType: 'mouse' }); assert.equal(button.classList.values.has('is-pointer-hover'), true);
      button.events.pointerleave(); assert.equal(button.classList.values.has('is-pointer-hover'), false);
    }
  } finally { globalThis.document = previous; }
});
