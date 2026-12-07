import test from 'node:test';
import assert from 'node:assert/strict';
import { scrapbookChapters, chapterBlocks, paginateBlocks, splitTextBlock, paperAngle } from '../src/scrapbook-layout.js';
import { createInteractionService } from '../src/services/interaction-service.js';
import { conversations } from '../src/conversation-data.js';
import { suspendScrapbookScene } from '../src/scrapbook-session.js';

const occupations = { lamplighter: { title: 'The Lamplighter', profileImage: 'profile.png' }, weaver: { title: 'The Weaver', profileImage: 'weaver.png' } };
const assets = [{ id: 'sticker-01', url: 'one.png' }];
async function fixture() {
  let data;
  const adapter = { async load() { return data ? structuredClone(data) : null; }, async save(value) { data = structuredClone(value); } };
  const service = createInteractionService(adapter); await service.init(); return { service, adapter };
}
const placement = (id, type, order) => ({ id, type, order, assetId: 'sticker-01', text: 'My thoughts\n\u4f60\u597d <script>plain text</script>', color: '#e3dcf0', position: [.7, 2, -.066], rotation: [0, Math.PI, 0], width: .4, height: .4 });

test('opening/closing preserves existing scene permissions and paused state without resetting playheads', () => {
  for (const enabled of [true, false]) for (const initiallyPaused of [true, false]) {
    const controls = { enabled }; let paused = initiallyPaused, cancelled = 0;
    const timeline = { progress: .47, paused(value) { if (value === undefined) return paused; paused = value; }, pause() { paused = true; } };
    const resume = suspendScrapbookScene(controls, timeline, () => cancelled++);
    assert.equal(controls.enabled, false); assert.equal(paused, true);
    resume(); resume();
    assert.equal(controls.enabled, enabled); assert.equal(paused, initiallyPaused);
    assert.equal(timeline.progress, .47); assert.equal(cancelled, 1);
  }
});

test('empty, favorite-only and visited-only chapters contain no invented interactions or drafts', async () => {
  const { service } = await fixture();
  assert.deepEqual(scrapbookChapters(service, occupations, assets), []);
  await service.setFavorite('lamplighter', true);
  assert.deepEqual(scrapbookChapters(service, occupations, assets), []);
  await service.visit('lamplighter'); await service.saveDraft('lamplighter', { text: 'Private draft', color: '#e3dcf0' });
  const chapter = scrapbookChapters(service, occupations, assets)[0];
  assert.equal(chapter.profile, 'profile.png'); assert.equal(chapter.favorite, true);
  assert.deepEqual(chapterBlocks(chapter).right, []); assert.equal(chapterBlocks(chapter).left.length, 1);
  assert.equal(JSON.stringify(chapter).includes('Private draft'), false);
  await service.setFavorite('lamplighter', false);
  assert.equal(scrapbookChapters(service, occupations, assets)[0].favorite, false);
});
test('all six exact answers, repeated sticker instances, Undo, reload and occupation isolation', async () => {
  const { service, adapter } = await fixture(); await service.visit('lamplighter'); await service.visit('weaver');
  for (const question of conversations.lamplighter.questions) await service.ask('lamplighter', question);
  await service.ask('lamplighter', conversations.lamplighter.questions[0]);
  await service.savePlacement('lamplighter', placement('s1', 'sticker', 1));
  await service.savePlacement('lamplighter', placement('s2', 'sticker', 2));
  await service.savePlacement('lamplighter', placement('n1', 'note', 3));
  const before = JSON.stringify(service.exportData());
  const chapters = scrapbookChapters(service, occupations, assets);
  assert.equal(JSON.stringify(service.exportData()), before); // Rendering never creates a visit/write.
  assert.equal(chapters[0].conversations.length, 6); assert.equal(chapters[0].stickers.length, 2);
  conversations.lamplighter.questions.forEach((question, index) => assert.equal(chapters[0].conversations[index].answer, question.answer));
  assert.deepEqual(chapters[1].notes, []); assert.equal(chapters[0].notes[0].text, placement('n1', 'note', 3).text);
  await service.removeInteraction('lamplighter', 's2'); await service.removeInteraction('lamplighter', 'n1');
  const reload = createInteractionService(adapter); await reload.init();
  const restored = scrapbookChapters(reload, occupations, assets);
  assert.equal(restored[0].stickers.length, 1); assert.equal(restored[0].notes.length, 0);
  assert.equal(restored[0].conversations.length, 6);
});
test('large collections paginate with stable order, whole groups and deterministic collage angles', () => {
  const chapter = { id: 'test', stickers: Array.from({ length: 90 }, (_, i) => ({ id: `s${i}`, url: 'one.png' })), conversations: [], notes: Array.from({ length: 50 }, (_, i) => ({ id: `n${i}`, text: 'Complete note', color: '#e3dcf0' })) };
  const { left, right } = chapterBlocks(chapter);
  const fits = blocks => blocks.length <= 4;
  const leftPages = paginateBlocks(left, fits, () => null), rightPages = paginateBlocks(right, fits, () => null);
  assert.deepEqual(leftPages.flat(), left); assert.deepEqual(rightPages.flat(), right);
  assert.ok(leftPages.length > 1 && rightPages.length > 1);
  assert.ok([...leftPages, ...rightPages].every(page => page.length <= 4));
  assert.equal(left.filter(block => block.kind === 'stickers').flatMap(block => block.items).length, 90);
  assert.equal(paperAngle('same-id'), paperAngle('same-id')); assert.ok(Math.abs(paperAngle('same-id')) <= 4);
});
test('oversize multilingual text splits without losing newlines, glyphs or complete answers', () => {
  const text = '\u4f60\u597d\n\n' + 'a'.repeat(160) + '\n\ud83d\udc69\u200d\ud83c\udfa8';
  const block = { kind: 'note', id: 'n', color: '#e3dcf0', parts: [{ kind: 'note-text', text }] };
  const fits = blocks => blocks.reduce((sum, item) => sum + item.parts.reduce((n, part) => n + [...part.text].length, 0), 0) <= 35;
  const pages = paginateBlocks([block], fits, item => splitTextBlock(item, fits));
  assert.ok(pages.length > 1); assert.ok(pages.every(fits));
  assert.equal(pages.flat().flatMap(item => item.parts.map(part => part.text)).join(''), text);
  const qa = { kind: 'conversation', id: 'q', parts: [{ kind: 'question', text: 'A complete question?' }, { kind: 'answer', text: 'A complete long answer '.repeat(20) }] };
  const qaPages = paginateBlocks([qa], fits, item => splitTextBlock(item, fits));
  for (const kind of ['question', 'answer']) assert.equal(qaPages.flat().flatMap(item => item.parts).filter(part => part.kind === kind).map(part => part.text).join(''), qa.parts.find(part => part.kind === kind).text);
});
