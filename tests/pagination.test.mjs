import test from 'node:test';
import assert from 'node:assert/strict';
import { setupPanelPagination } from '../src/panel-pagination.js';
import { lamplighterPages } from '../src/occupation-pages.js';

class Element extends EventTarget {
  constructor(tag) { super(); this.tagName = tag; this.children = []; this.attributes = {}; this.style = {}; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(key, value) { this.attributes[key] = value; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
}
const descendants = node => node.children.flatMap(child => [child, ...descendants(child)]);

test('three pages retain content, photos, safe links and synchronized accessible navigation', () => {
  const original = globalThis.MutationObserver;
  const originalResize = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  let changed;
  globalThis.MutationObserver = class {
    constructor(callback) { changed = callback; }
    observe() {}
    disconnect() {}
  };
  try {
    const panel = new Element('aside');
    const content = new Element('div');
    const navigation = new Element('nav');
    panel.ownerDocument = { createElement: tag => new Element(tag) };
    panel.querySelector = selector => selector === '.exhibit-pages' ? content : navigation;
    setupPanelPagination(panel, lamplighterPages, '/archive.png');
    const [previous, ...rest] = navigation.children;
    const [dot1, dot2, dot3, next] = rest;
    assert.equal(navigation.children.length, 5);
    const check = index => {
      assert.deepEqual(content.children.map(node => node.hidden), [0, 1, 2].map(i => i !== index));
      assert.deepEqual(content.children.map(node => node.inert), [0, 1, 2].map(i => i !== index));
      assert.equal(previous.disabled, index === 0);
      assert.equal(next.disabled, index === 2);
      assert.deepEqual([dot1, dot2, dot3].map(dot => dot.attributes['aria-current']), [0, 1, 2].map(i => i === index ? 'page' : 'false'));

    };
    check(0);
    previous.click(); check(0);
    next.click(); check(1);

    next.click(); check(2);
    next.click(); check(2);
    previous.click(); check(1);
    dot3.click(); check(2);
    dot1.click(); check(0);
    dot2.click(); check(1);
    // Closing begins while visible: do not replace content during the fade.
    panel.style.visibility = 'inherit'; changed(); check(1);
    panel.style.visibility = 'hidden'; changed(); check(0);
    panel.style.visibility = 'inherit'; changed(); check(0);
    content.children.forEach((section, index) => {
      const all = descendants(section);
      assert.equal(all.filter(node => node.tagName === 'img').length, index < 2 ? 1 : 0);
      if (index < 2) assert.ok(all.some(node => node.textContent === lamplighterPages[index].paragraph));
      assert.equal(all.filter(node => node.tagName === 'h3').length, 1);
      assert.equal(all.find(node => node.className === 'section-number').textContent, String(index + 1).padStart(2, '0'));
      assert.equal(all.filter(node => ['figcaption', 'ul', 'li'].includes(node.tagName)).length, 0);
      assert.equal(all.filter(node => node.className === 'encounter-label').length, 0);
      for (const image of all.filter(node => node.tagName === 'img')) assert.doesNotMatch(image.alt, /Robert/);
      const links = all.filter(node => node.tagName === 'a');
      assert.equal(links.length, index === 0 ? 2 : 1);
      for (const link of links) {
        assert.equal(link.target, '_blank');
        assert.equal(link.rel, 'noopener noreferrer');
        assert.match(link.href, /^https:\/\//);
      }
    });
    const reality = descendants(content.children[2]);
    assert.ok(reality.some(node => node.textContent === '2:30 AM'));
    for (const group of lamplighterPages[2].groups) assert.ok(reality.some(node => node.textContent === group.paragraph));
    assert.deepEqual(lamplighterPages.map(page => page.heading), ['The Occupation', 'The Person Behind It', 'The Reality']);
    assert.equal(lamplighterPages[0].sources[1].label, 'City of Wroclaw');
    assert.equal(lamplighterPages[1].sources[0].label, 'City of Wroclaw \u2014 January 2025 Interview');
    assert.match(lamplighterPages[1].paragraph, /Wroclaw, Poland/);
  } finally { globalThis.MutationObserver = original; globalThis.ResizeObserver = originalResize; }
});
