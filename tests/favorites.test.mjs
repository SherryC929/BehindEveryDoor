import test from 'node:test';
import assert from 'node:assert/strict';
import { interactions } from '../src/services/interaction-service.js';
import { STORAGE_KEY } from '../src/services/local-storage-adapter.js';
import { setupFavoriteControl } from '../src/favorite-control.js';

test('heart uses unified state, persists across remount, stops propagation and reports write failure', async t => {
  const values = new Map(); let fail = false;
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem(key, value) { if (fail) throw Error('Quota'); values.set(key, value); } };
  await interactions.init();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  function elements() {
    const button = new EventTarget(); button.attributes = {};
    button.setAttribute = (key, value) => { button.attributes[key] = value; };
    const classes = new Set();
    const status = { textContent: '', classList: { add: x => classes.add(x), remove: x => classes.delete(x) } };
    setupFavoriteControl(button, status, 'lamplighter');
    return { button, status, classes };
  }
  const first = elements();
  assert.equal(first.button.attributes['aria-pressed'], 'false');
  const click = new Event('click'); let stopped = false; click.stopPropagation = () => { stopped = true; };
  first.button.dispatchEvent(click);
  await interactions.flush(); await Promise.resolve(); await Promise.resolve();
  assert.ok(stopped); assert.equal(first.button.attributes['aria-pressed'], 'true');
  assert.equal(first.status.textContent, 'Added to My Scrapbook');
  assert.equal(JSON.parse(values.get(STORAGE_KEY)).occupations.lamplighter.isFavorite, true);
  t.mock.timers.tick(3000); assert.equal(first.status.textContent, '');
  const reopened = elements(); assert.equal(reopened.button.attributes['aria-pressed'], 'true');
  reopened.button.dispatchEvent(new Event('click'));
  await interactions.flush(); await Promise.resolve(); await Promise.resolve();
  assert.equal(reopened.button.attributes['aria-pressed'], 'false');
  assert.equal(JSON.parse(values.get(STORAGE_KEY)).occupations.lamplighter.isFavorite, false);
  fail = true; reopened.button.dispatchEvent(new Event('click'));
  await interactions.flush(); await Promise.resolve(); await Promise.resolve();
  assert.match(reopened.status.textContent, /this session only/);
  assert.equal(reopened.button.attributes['aria-pressed'], 'true');
  t.mock.timers.reset(); delete globalThis.localStorage;
});
