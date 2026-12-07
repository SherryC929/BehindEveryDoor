import { scrapbookChapters, chapterBlocks, paginateBlocks, splitTextBlock, paperAngle } from './scrapbook-layout.js';
import './scrapbook.css';

const element = (tag, className, text) => {
  const node = document.createElement(tag); node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
function icon(button, path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(svg.namespaceURI, 'path'); line.setAttribute('d', path); svg.append(line); button.append(svg);
}
export function setupScrapbook({ service, occupations, assets, suspend }) {
  const entry = element('button', 'scrapbook-entry'); entry.type = 'button';
  entry.setAttribute('aria-label', 'Open My Scrapbook');
  icon(entry, 'M12 5C8 2 4 3 2 4v15c3-2 7-1 10 1 3-2 7-3 10-1V4c-2-1-6-2-10 1Zm0 0v15');
  entry.append(element('span', '', 'Scrapbook')); entry.setAttribute('aria-haspopup', 'dialog');
  const overlay = element('div', 'scrapbook-overlay'); overlay.hidden = true;
  const dialog = element('section', 'scrapbook-dialog'); dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-labelledby', 'scrapbook-title');
  const toolbar = element('div', 'scrapbook-toolbar'), title = element('h2', '', 'My Scrapbook'); title.id = 'scrapbook-title';
  const close = element('button', 'scrapbook-close', '\u00d7'); close.type = 'button'; close.setAttribute('aria-label', 'Close Scrapbook'); toolbar.append(title, close);
  const book = element('div', 'scrapbook-book');
  const nav = element('nav', 'scrapbook-navigation'); nav.setAttribute('aria-label', 'Scrapbook pages');
  const previous = element('button', '', 'Previous'), next = element('button', '', 'Next'), status = element('span', 'scrapbook-page-status');
  previous.type = next.type = 'button'; status.setAttribute('aria-live', 'polite'); nav.append(previous, status, next);
  const measure = element('div', 'scrapbook-measure'); measure.setAttribute('aria-hidden', 'true'); measure.inert = true;
  dialog.append(toolbar, book, nav, measure); overlay.append(dialog); document.body.append(entry, overlay);
  let active = false, pages = [], index = 0, single = false, snapshot = '', revision = 0, frame, restore = [], resume, priorFocus, overflow;

  function renderBlock(block) {
    const node = element('section', `scrapbook-item scrapbook-${block.kind}`);
    if (block.heading) node.append(element('h3', 'scrapbook-section-title', block.heading));
    if (block.kind === 'portrait') {
      const chapter = block.chapter, line = element('div', 'scrapbook-name');
      line.append(element('h3', '', chapter.title));
      const heart = element('button', 'scrapbook-heart'); heart.type = 'button'; heart.dataset.favorite = chapter.id;
      heart.setAttribute('aria-pressed', String(chapter.favorite)); heart.setAttribute('aria-label', `${chapter.favorite ? 'Remove' : 'Save'} ${chapter.title} ${chapter.favorite ? 'from' : 'to'} My Scrapbook`);
      icon(heart, 'M20.4 4.6a5.4 5.4 0 0 0-7.6 0L12 5.4l-.8-.8a5.4 5.4 0 0 0-7.6 7.6L12 20.6l8.4-8.4a5.4 5.4 0 0 0 0-7.6Z');
      heart.addEventListener('click', () => { service.setFavorite(chapter.id, !service.getOccupationInteractions(chapter.id).isFavorite); }); line.append(heart);
      const date = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(chapter.date));
      node.append(line, element('p', 'scrapbook-date', `We first met on ${date}`));
      const photo = element('figure', 'scrapbook-polaroid'), image = element('img', ''); image.src = chapter.profile; image.alt = `${chapter.title} illustrated portrait`; image.width = image.height = 260;
      photo.append(image, element('figcaption', '', 'Someone I met along the way.')); node.append(photo);
    } else if (block.kind === 'stickers') {
      const row = element('div', 'scrapbook-gifts');
      for (const item of block.items) {
        const image = element('img', ''); image.src = item.url; image.alt = 'A sticker I left behind'; image.width = image.height = 100;
        image.style.setProperty('--scrap-angle', `${paperAngle(item.id)}deg`); row.append(image);
      }
      node.append(row);
    } else {
      const paper = element('div', block.kind === 'note' ? 'scrapbook-note-paper' : 'scrapbook-interview');
      if (block.kind === 'note') { paper.style.backgroundColor = block.color; paper.style.setProperty('--scrap-angle', `${paperAngle(block.id) / 3}deg`); }
      for (const part of block.parts) paper.append(element('p', `scrapbook-${part.kind}`, part.text));
      node.append(paper);
    }
    return node;
  }
  function sheet(blocks, pageNumber) {
    const page = element('article', 'scrapbook-sheet');
    if (pageNumber !== undefined) page.setAttribute('aria-label', `Page ${pageNumber}`);
    const content = element('div', 'scrapbook-sheet-content'); blocks.forEach(block => content.append(renderBlock(block))); page.append(content);
    return page;
  }
  function show(animate = false) {
    const focusId = document.activeElement?.dataset.favorite;
    index = Math.max(0, Math.min(index, pages.length - 1)); if (!single) index -= index % 2;
    book.replaceChildren();
    const count = single ? 1 : 2;
    for (let offset = 0; offset < count; offset++) if (pages[index + offset]) book.append(sheet(pages[index + offset].blocks, index + offset + 1));
    if (!pages.length) {
      const blank = sheet([]); const message = element('p', 'scrapbook-empty', 'Every encounter leaves a little trace.\nOpen a door and begin your story.'); blank.firstChild.append(message); book.append(blank);
      if (!single) book.append(sheet([]));
    }
    previous.disabled = index === 0; next.disabled = index + count >= pages.length;
    status.textContent = pages.length ? `${pages[index].title} · ${index + 1}${!single && pages[index + 1] ? `–${index + 2}` : ''} / ${pages.length}` : 'My Scrapbook';
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) book.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    if (focusId) [...book.querySelectorAll('[data-favorite]')].find(button => button.dataset.favorite === focusId)?.focus({ preventScroll: true });
  }
  async function rebuild(force = false) {
    if (!active) return;
    const chapters = scrapbookChapters(service, occupations, assets), key = JSON.stringify(chapters);
    if (!force && key === snapshot) return;
    snapshot = key; const ticket = ++revision;
    await document.fonts.ready;
    const urls = [...new Set(chapters.flatMap(chapter => [chapter.profile, ...chapter.stickers.map(item => item.url)]))];
    await Promise.all(urls.map(url => { const img = new Image(); img.src = url; return img.decode().catch(() => {}); }));
    if (!active || ticket !== revision) return;
    single = matchMedia('(max-width: 760px)').matches;
    const width = book.clientWidth / (single ? 1 : 2);
    const height = Math.max(640, Math.min(800, innerHeight - 190));
    dialog.style.setProperty('--scrap-page-height', `${height}px`);
    measure.style.width = `${width}px`;
    const probe = sheet([]); measure.replaceChildren(probe);
    const content = probe.firstChild;
    const fits = blocks => {
      content.replaceChildren(...blocks.map(renderBlock));
      return content.scrollHeight <= content.clientHeight + 1;
    };
    const paginate = blocks => paginateBlocks(blocks, fits, block => splitTextBlock(block, fits));
    const result = [];
    for (const chapter of chapters) {
      const blocks = chapterBlocks(chapter), left = paginate(blocks.left), right = paginate(blocks.right);
      const chapterPages = [left.shift() || [], right.shift() || [], ...left, ...right];
      if (chapterPages.length % 2) chapterPages.push([]);
      chapterPages.forEach(blocks => result.push({ occupationId: chapter.id, title: chapter.title, blocks }));
    }
    pages = result; measure.replaceChildren(); show();
  }
  function schedule(force = false) { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => rebuild(force)); }
  function open() {
    if (active) return;
    active = true; priorFocus = document.activeElement; overflow = document.body.style.overflow;
    resume = suspend();
    restore = [...document.body.children].filter(node => node !== overlay && node.tagName !== 'SCRIPT').map(node => [node, node.inert]);
    restore.forEach(([node]) => { node.inert = true; }); document.body.style.overflow = 'hidden';
    overlay.hidden = false; entry.setAttribute('aria-expanded', 'true'); close.focus(); rebuild(true);
  }
  function dismiss() {
    if (!active) return;
    active = false; revision++; cancelAnimationFrame(frame); overlay.hidden = true;
    restore.forEach(([node, value]) => { node.inert = value; }); restore = [];
    document.body.style.overflow = overflow; entry.setAttribute('aria-expanded', 'false'); resume?.(); priorFocus?.focus?.({ preventScroll: true });
  }
  function turn(direction) { index += direction * (single ? 1 : 2); show(true); overlay.scrollTop = 0; }
  entry.setAttribute('aria-expanded', 'false'); entry.addEventListener('click', open); close.addEventListener('click', dismiss);
  previous.addEventListener('click', () => turn(-1)); next.addEventListener('click', () => turn(1));
  window.addEventListener('resize', () => { if (active) schedule(true); });
  service.subscribe(() => { if (active) schedule(); });
  // Capture prevents Escape/arrow handling in the suspended scene and note reader.
  window.addEventListener('keydown', event => {
    if (!active) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    if (event.key === 'ArrowLeft' && !previous.disabled) { event.preventDefault(); turn(-1); }
    if (event.key === 'ArrowRight' && !next.disabled) { event.preventDefault(); turn(1); }
    if (event.key === 'Tab') {
      const focusable = [...dialog.querySelectorAll('button:not(:disabled)')].filter(node => !node.closest('[aria-hidden="true"]'));
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }, true);
  return { get active() { return active; }, open, close: dismiss };
}
