import { createSurfaceDrag } from './surface-drag.js';
import { createNoteAsset, isNoteValid } from './note-texture.js';

export function setupNotes({ surface, history, canInteract, onChange, makeAsset = createNoteAsset, draft = null, saveDraft = () => {} }) {
  const root = document.querySelector('.notes-view');
  const text = root.querySelector('#note-text'), ready = root.querySelector('#note-ready');
  const count = root.querySelector('#note-count'), hint = root.querySelector('#note-hint');
  const finish = root.querySelector('#finish-note'), edit = root.querySelector('#edit-note'), undo = root.querySelector('#undo-note');
  const colors = [...root.querySelectorAll('[data-paper]')];
  let color = '#f2e9c9', asset = null;
  if (draft) {
    text.value = draft.text; color = draft.color;
    root.querySelector('.note-paper').style.setProperty('--paper', color);
    colors.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.paper === color)));
  }
  let draftTimer;
  const flushDraft = () => { clearTimeout(draftTimer); saveDraft(text.value ? { text: text.value, color } : null); };
  const scheduleDraft = () => { clearTimeout(draftTimer); draftTimer = setTimeout(flushDraft, 250); };
  window.addEventListener('pagehide', flushDraft);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushDraft(); });
  function refresh() {
    const prepared = Boolean(asset);
    text.hidden = count.hidden = prepared; ready.hidden = !prepared;
    root.querySelector('.paper-colors').hidden = prepared;
    finish.hidden = prepared; edit.hidden = !prepared;
    finish.disabled = !isNoteValid(text.value);
    count.textContent = `${text.value.length} / 160`;
    undo.disabled = !canInteract() || !history.records.some(record => record.type === 'note');
    hint.textContent = prepared ? 'Drag your note onto the door.' : 'Leave a little piece of your thoughts here.';
  }
  const drag = createSurfaceDrag({ surface, history, canStart: () => canInteract() && Boolean(asset), noun: 'note',
    isBlocked: (x, y) => Boolean(document.elementFromPoint(x, y)?.closest('#introduction, #reflection-tools, footer, header')),
    onHint: value => { hint.textContent = value; },
    onChange: () => { refresh(); onChange(); },
    onCommit: () => { clearTimeout(draftTimer); asset = null; text.value = ''; ready.textContent = ''; saveDraft(null); }, // Texture ownership transfers to history.
  });
  drag.bind(ready, () => asset);
  text.addEventListener('input', () => { refresh(); scheduleDraft(); });
  colors.forEach(button => button.addEventListener('click', () => {
    if (asset || !canInteract()) return;
    color = button.dataset.paper;
    root.querySelector('.note-paper').style.setProperty('--paper', color);
    colors.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    flushDraft();
  }));
  finish.addEventListener('click', () => {
    if (!canInteract() || asset || !isNoteValid(text.value)) return;
    asset = makeAsset(text.value, color);
    flushDraft();
    ready.textContent = text.value; refresh();
  });
  edit.addEventListener('click', () => {
    if (!canInteract()) return;
    drag.cancel(); asset?.texture.dispose(); asset = null; refresh(); text.focus();
  });
  undo.addEventListener('click', async () => {
    if (!canInteract()) return;
    drag.cancel(); await history.undo('note'); refresh(); onChange();
  });
  refresh();
  return { drag, cancel: drag.cancel, refresh };
}
