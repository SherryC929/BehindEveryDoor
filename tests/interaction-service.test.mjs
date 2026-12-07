import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createInteractionService } from '../src/services/interaction-service.js';
import { LocalStorageAdapter, STORAGE_KEY, LEGACY_KEY } from '../src/services/local-storage-adapter.js';
import { createPlacementHistory } from '../src/door-placement.js';
import { topDecoration } from '../src/note-reader.js';

function disk() {
  const values = new Map();
  return { values, fail: false, getItem: key => values.get(key) ?? null, setItem(key, value) { if (this.fail) throw Error('Quota exceeded'); values.set(key, value); } };
}
async function service(storage) { const store = createInteractionService(new LocalStorageAdapter(() => storage)); await store.init(); return store; }
const question = { id: 'rewards', question: 'What do you love?', answer: 'The quiet streets.' };
const decoration = (id, type = 'sticker', order = 1) => ({ id, type, assetId: 'sticker-03', text: 'Hello\n\u4f60\u597d <b>plain text</b>', color: '#f2e9c9', position: [.7, 2, -.066], rotation: [0, Math.PI, 0], width: .4, height: .4, order });

test('visits, favorite migration, cancellation and occupation isolation survive refresh', async () => {
  const storage = disk(); storage.values.set(LEGACY_KEY, '["lamplighter","lamplighter"]');
  const store = await service(storage);
  assert.equal(store.getVisitedOccupations().length, 0);
  assert.equal(store.getFavoriteOccupations().length, 1);
  await store.visit('lamplighter'); const first = store.getOccupationInteractions('lamplighter').firstVisitedAt;
  await store.visit('lamplighter'); await store.visit('weaver');
  await store.setFavorite('lamplighter', false);
  const reload = await service(storage); await reload.init();
  assert.equal(reload.getOccupationInteractions('lamplighter').firstVisitedAt, first);
  assert.equal(reload.getVisitedOccupations().length, 2);
  assert.equal(reload.getFavoriteOccupations().length, 0);
  assert.ok(storage.getItem(LEGACY_KEY));
  assert.equal(reload.exportData().visitorId, store.exportData().visitorId);
});
test('only selected questions saved; repeats preserve original text, first time, ID and order', async () => {
  const storage = disk(), store = await service(storage);
  await store.ask('lamplighter', question);
  const first = store.getConversationHistory('lamplighter')[0];
  await store.ask('lamplighter', { ...question, answer: 'Edited future copy' });
  await store.ask('lamplighter', { ...question, id: 'hours' });
  const saved = (await service(storage)).getConversationHistory('lamplighter');
  assert.equal(saved.length, 2); assert.equal(saved[0].timesAsked, 2);
  assert.equal(saved[0].answer, question.answer); assert.equal(saved[0].id, first.id);
  assert.equal(saved[0].firstAskedAt, first.firstAskedAt);
  assert.deepEqual(store.getConversationHistory('weaver'), []);
});
test('placements serialize no runtime objects, restore once, preserve reading and typed Undo', async () => {
  const storage = disk(), store = await service(storage);
  await store.savePlacement('lamplighter', decoration('a'));
  await store.savePlacement('lamplighter', decoration('b', 'sticker', 2));
  await store.savePlacement('lamplighter', decoration('c', 'note', 3));
  await store.savePlacement('weaver', decoration('d'));
  const reload = await service(storage), hinge = new THREE.Group();
  const history = createPlacementHistory(hinge, { save: record => reload.savePlacement('lamplighter', record), remove: id => reload.removeInteraction('lamplighter', id) });
  const saved = [...reload.getPlacedStickers('lamplighter'), ...reload.getPlacedNotes('lamplighter')];
  const asset = { texture: new THREE.Texture(), ownsTexture: false };
  for (const record of saved) { history.restore(record, asset); history.restore(record, asset); }
  assert.equal(history.records.length, 3); assert.equal(hinge.children.length, 3);
  assert.deepEqual(history.records[2].mesh.position.toArray(), saved[2].position);
  assert.deepEqual(history.records[2].mesh.rotation.toArray().slice(0, 3), saved[2].rotation);
  assert.equal(topDecoration([{ object: history.records[2].mesh }]).text, decoration('c', 'note').text);
  assert.equal(history.records[2].mesh.geometry.parameters.width, saved[2].width);
  assert.ok(history.records[2].mesh.renderOrder > history.records[1].mesh.renderOrder);
  assert.equal((await history.undo('sticker')).id, 'b');
  assert.equal((await history.undo('note')).id, 'c');
  const again = await service(storage);
  assert.deepEqual(again.getPlacedStickers('lamplighter').map(item => item.id), ['a']);
  assert.equal(again.getPlacedStickers('weaver').length, 1);
  assert.equal(again.getPlacedNotes('lamplighter').length, 0);
  assert.equal(storage.getItem(STORAGE_KEY).includes('mesh'), false);
});
test('drafts restore exact text and clear only on successful note commit', async () => {
  const storage = disk(), store = await service(storage);
  const draft = { text: '\u4f60\u597d\nDraft', color: '#e3dcf0' };
  await store.saveDraft('lamplighter', draft);
  assert.equal((await service(storage)).getOccupationInteractions('lamplighter').noteDraft.text, draft.text);
  await store.savePlacement('lamplighter', decoration('n', 'note'));
  assert.equal((await service(storage)).getOccupationInteractions('lamplighter').noteDraft, null);
  await store.saveDraft('lamplighter', draft); await store.saveDraft('lamplighter', null);
  assert.equal(store.getOccupationInteractions('lamplighter').noteDraft, null);
});
test('failed Undo retains both visible and stored object, then retries safely', async () => {
  const storage = disk(), store = await service(storage);
  const history = createPlacementHistory(new THREE.Group(), { save: r => store.savePlacement('lamplighter', r), remove: id => store.removeInteraction('lamplighter', id) });
  const asset = { id: 'sticker-01', texture: new THREE.Texture(), width: .4, height: .4 };
  const preview = history.makePreview(asset); history.position(preview, { x: .7, y: 2 });
  const record = history.commit(preview, asset); await store.flush(); storage.fail = true;
  assert.equal(await history.undo('sticker'), undefined);
  assert.equal(history.records.length, 1); assert.equal(store.getPlacedStickers('lamplighter')[0].id, record.id);
  assert.ok(store.error); storage.fail = false;
  await history.undo('sticker'); assert.equal(history.records.length, 0); assert.equal(store.error, null);
});
test('damaged/future JSON is never overwritten, valid siblings survive malformed records', async () => {
  for (const raw of ['broken JSON', '{"schemaVersion":99,"occupations":{}}']) {
    const storage = disk(); storage.values.set(STORAGE_KEY, raw); const store = await service(storage);
    await store.visit('lamplighter'); assert.ok(store.error); assert.equal(storage.getItem(STORAGE_KEY), raw);
  }
  const storage = disk(), store = await service(storage);
  await store.savePlacement('lamplighter', decoration('good'));
  const data = store.exportData(); data.occupations.lamplighter.stickers.push(null, { id: 'bad' });
  storage.values.set(STORAGE_KEY, JSON.stringify(data));
  assert.equal((await service(storage)).getPlacedStickers('lamplighter').length, 1);
});
test('asynchronous writes, notifications and concurrent edit during deletion do not resurrect records', async () => {
  let saved, release, block = false;
  const adapter = { async load() { return null; }, async save(value) { if (block) { block = false; await new Promise(resolve => { release = resolve; }); } saved = structuredClone(value); } };
  const store = createInteractionService(adapter); await store.init();
  let notifications = 0; store.subscribe(() => notifications++);
  await store.savePlacement('lamplighter', decoration('a'));
  block = true; const removing = store.removeInteraction('lamplighter', 'a');
  await Promise.resolve();
  const draft = store.saveDraft('lamplighter', { text: 'Concurrent edit', color: '#f2e9c9' });
  release(); await removing; await draft;
  assert.equal(saved.occupations.lamplighter.stickers.length, 0);
  assert.equal(saved.occupations.lamplighter.noteDraft.text, 'Concurrent edit'); assert.ok(notifications);
});

test('disabled storage remains usable in memory without claiming persistence', async () => {
  const store = createInteractionService(new LocalStorageAdapter(() => { throw Error('Storage disabled'); }));
  await store.init();
  assert.equal(await store.visit('lamplighter'), false);
  assert.equal(await store.setFavorite('lamplighter', true), false);
  assert.equal(store.getFavoriteOccupations().length, 1);
  assert.equal(store.getVisitedOccupations().length, 1);
  assert.ok(store.error);
});
