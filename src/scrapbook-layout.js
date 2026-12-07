// Pure read model: no storage writes, drafts or runtime scene objects.
export function scrapbookChapters(service, occupations, assets) {
  const images = new Map(assets.map(asset => [asset.id, asset.url]));
  return service.getVisitedOccupations().filter(entry => occupations[entry.occupationId])
    .sort((a, b) => Date.parse(a.firstVisitedAt) - Date.parse(b.firstVisitedAt) || a.occupationId.localeCompare(b.occupationId))
    .map(entry => ({
      id: entry.occupationId, title: occupations[entry.occupationId].title,
      profile: occupations[entry.occupationId].profileImage, date: entry.firstVisitedAt, favorite: entry.isFavorite,
      conversations: service.getConversationHistory(entry.occupationId).sort((a, b) => Date.parse(a.firstAskedAt) - Date.parse(b.firstAskedAt)).map(({ id, question, answer }) => ({ id, question, answer })),
      stickers: service.getPlacedStickers(entry.occupationId).sort((a, b) => a.order - b.order).map(({ id, assetId }) => ({ id, url: images.get(assetId) })).filter(item => item.url),
      notes: service.getPlacedNotes(entry.occupationId).sort((a, b) => a.order - b.order).map(({ id, text, color }) => ({ id, text, color })),
    }));
}
export function paperAngle(id) {
  let hash = 0; for (const char of id) hash = (Math.imul(hash, 31) + char.codePointAt(0)) | 0;
  return ((hash >>> 0) % 9) - 4;
}
export function chapterBlocks(chapter) {
  const left = [{ kind: 'portrait', id: `${chapter.id}-portrait`, chapter }];
  for (let index = 0; index < chapter.stickers.length; index += 3) left.push({ kind: 'stickers', id: chapter.stickers[index].id, heading: index === 0 ? 'Little gifts I left behind' : '', items: chapter.stickers.slice(index, index + 3) });
  const right = chapter.conversations.map((record, index) => ({ kind: 'conversation', id: record.id, heading: index === 0 ? 'Our conversations' : '', parts: [{ kind: 'question', text: record.question }, { kind: 'answer', text: record.answer }] }));
  right.push(...chapter.notes.map((record, index) => ({ kind: 'note', id: record.id, heading: index === 0 ? 'Thoughts I left behind' : '', color: record.color, parts: [{ kind: 'note-text', text: record.text }] })));
  return { left, right };
}
// Prefer intact items. Only an item taller than an empty sheet is split, using
// measured glyph-safe fragments, never truncation or reduced font sizes.
export function paginateBlocks(blocks, fits, split) {
  const pages = []; let page = [];
  const pending = [...blocks];
  while (pending.length) {
    const block = pending.shift();
    if (fits([...page, block])) { page.push(block); continue; }
    if (page.length) { pages.push(page); page = []; pending.unshift(block); continue; }
    const fragments = split(block);
    if (fragments?.length > 1) pending.unshift(...fragments);
    else pages.push([block]); // Exceptional unsplittable item grows the outer sheet.
  }
  if (page.length) pages.push(page);
  return pages;
}
export function splitTextBlock(block, fits) {
  if (!block.parts) return null;
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const parts = block.parts.map(part => ({ ...part, glyphs: [...segmenter.segment(part.text)].map(item => item.segment) }));
  const total = parts.reduce((sum, part) => sum + part.glyphs.length, 0);
  const slice = (start, end) => {
    let offset = 0;
    return parts.flatMap(part => {
      const text = part.glyphs.slice(Math.max(0, start - offset), Math.max(0, end - offset)).join(''); offset += part.glyphs.length;
      return text ? [{ kind: part.kind, text }] : [];
    });
  };
  let low = 1, high = total - 1, best = 0;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (fits([{ ...block, parts: slice(0, middle) }])) { best = middle; low = middle + 1; } else high = middle - 1;
  }
  if (!best) return null;
  return [{ ...block, parts: slice(0, best) }, { ...block, heading: '', continued: true, parts: slice(best, total) }];
}
