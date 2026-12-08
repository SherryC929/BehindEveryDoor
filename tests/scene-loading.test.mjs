import test from 'node:test';
import assert from 'node:assert/strict';
import { createResourceCache, prepareScene } from '../src/scene-resources.js';
import { coverScene, revealScene } from '../src/scene-transition.js';

const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

test('barrier waits for both assets, geometry, shaders and a rendered frame regardless of load order', async () => {
  for (const order of [[0, 1], [1, 0]]) {
    const assets = [deferred(), deferred()], shader = deferred(), events = [];
    let frame;
    const ready = prepareScene(assets.map(a => a.promise), () => events.push('geometry'), () => shader.promise, () => events.push('render'), callback => { frame = callback; });
    assets[order[0]].resolve(); await Promise.resolve();
    assert.deepEqual(events, []);
    assets[order[1]].resolve(); await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(events, ['geometry']); assert.equal(frame, undefined);
    shader.resolve(); await Promise.resolve();
    assert.deepEqual(events, ['geometry']);
    frame(); await ready; assert.deepEqual(events, ['geometry', 'render']);
  }
});

test('failed core resource or GPU preparation rejects readiness instead of revealing an incomplete scene', async () => {
  let rendered = false;
  await assert.rejects(prepareScene([Promise.reject(new Error('door failed'))], () => {}, () => {}, () => { rendered = true; }, f => f()), /door failed/);
  await assert.rejects(prepareScene([], () => {}, () => Promise.reject(new Error('compile failed')), () => { rendered = true; }, f => f()), /compile failed/);
  assert.equal(rendered, false);
});

test('shared image and texture requests decode once; failed resources can retry', async () => {
  const images = []; let decodes = 0;
  const cache = createResourceCache(() => { const image = { decode: async () => { decodes++; } }; images.push(image); return image; });
  const image = cache.image('door'), texture = cache.texture('door');
  assert.equal(cache.image('door'), image); assert.equal(cache.texture('door'), texture);
  assert.equal(images.length, 1);
  await images[0].onload(); assert.equal((await texture).image, await image); assert.equal(decodes, 1);
  const failure = cache.texture('missing'); images[1].onerror(); await assert.rejects(failure);
  const retry = cache.texture('missing'); assert.equal(images.length, 3); await images[2].onload(); await retry;
  cache.dispose();
});

test('transition rejects rapid repeated navigation until reveal finishes', async () => {
  const previous = globalThis.document;
  globalThis.document = { querySelector: () => null, documentElement: { classList: { remove() {} } } };
  try {
    assert.equal(await coverScene(), true);
    assert.equal(await coverScene(), false);
    await revealScene(); assert.equal(await coverScene(), true); await revealScene();
  } finally { globalThis.document = previous; }
});
