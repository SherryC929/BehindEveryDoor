import { LocalStorageAdapter } from './local-storage-adapter.js';
export const newId = () => globalThis.crypto?.randomUUID?.() || `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
const clone = value => JSON.parse(JSON.stringify(value));
const now = () => new Date().toISOString();
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
const vector = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const validId = id => typeof id === 'string' && id.length > 0 && !['__proto__', 'constructor', 'prototype'].includes(id);
const emptyOccupation = occupationId => ({ occupationId, firstVisitedAt: null, lastVisitedAt: null, conversations: [], stickers: [], notes: [], noteDraft: null });
export function createInteractionService(adapter = new LocalStorageAdapter()) {
  let state = { schemaVersion: 1, visitorId: newId(), createdAt: now(), updatedAt: now(), occupations: {}, migrations: {} };
  let queue = Promise.resolve(), error = null, initialization;
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => { try { fn({ error }); } catch (e) { console.error(e); } });
  const occupation = id => { if (!validId(id)) throw Error('Invalid occupation ID'); return state.occupations[id] ||= emptyOccupation(id); };
  function persist() {
    state.updatedAt = now();
    queue = queue.then(async () => {
      try { await adapter.save(clone(state)); error = null; notify(); return true; }
      catch (e) { error = e.message; notify(); return false; }
    });
    notify(); return queue;
  }
  async function init() {
    try {
      const loaded = await adapter.load();
      if (loaded) {
        state.visitorId = validId(loaded.visitorId) ? loaded.visitorId : state.visitorId;
        state.createdAt = date(loaded.createdAt) || state.createdAt;
        state.updatedAt = date(loaded.updatedAt) || state.updatedAt;
        state.migrations = loaded.migrations && typeof loaded.migrations === 'object' ? clone(loaded.migrations) : {};
        const seen = new Set();
        for (const [id, source] of Object.entries(loaded.occupations)) {
          if (!validId(id) || !source || typeof source !== 'object') continue;
          const dest = occupation(id);
          for (const key of ['firstVisitedAt', 'lastVisitedAt']) dest[key] = date(source[key]);
          // Retain retired fields verbatim for compatibility, without interpreting
          // them as state or exposing a favorite API. No migration or cleanup.
          for (const key of ['isFavorite', 'favoritedAt']) if (Object.hasOwn(source, key)) dest[key] = clone(source[key]);
          const questions = new Set();
          for (const item of Array.isArray(source.conversations) ? source.conversations : []) {
            if (!item || !validId(item.id) || seen.has(item.id) || !validId(item.questionId) || questions.has(item.questionId) || typeof item.question !== 'string' || typeof item.answer !== 'string') continue;
            seen.add(item.id); questions.add(item.questionId);
            dest.conversations.push({ id: item.id, occupationId: id, questionId: item.questionId, question: item.question, answer: item.answer, firstAskedAt: date(item.firstAskedAt) || now(), lastAskedAt: date(item.lastAskedAt) || now(), timesAsked: Number.isInteger(item.timesAsked) && item.timesAsked > 0 ? item.timesAsked : 1 });
          }
          for (const type of ['sticker', 'note']) for (const item of Array.isArray(source[`${type}s`]) ? source[`${type}s`] : []) {
            if (!item || !validId(item.id) || seen.has(item.id) || !vector(item.position) || !vector(item.rotation) || !(Number.isFinite(item.width) && item.width > 0 && Number.isFinite(item.height) && item.height > 0) || !Number.isInteger(item.order) || item.order < 1) continue;
            if (type === 'note' ? typeof item.text !== 'string' || !/^#[0-9a-f]{6}$/i.test(item.color) : !validId(item.assetId)) continue;
            seen.add(item.id);
            dest[`${type}s`].push({ id: item.id, occupationId: id, type, ...(type === 'note' ? { text: item.text, color: item.color } : { assetId: item.assetId }), position: [...item.position], rotation: [...item.rotation], width: item.width, height: item.height, order: item.order, createdAt: date(item.createdAt) || now() });
          }
          const draft = source.noteDraft;
          if (draft && typeof draft.text === 'string' && /^#[0-9a-f]{6}$/i.test(draft.color)) dest.noteDraft = { text: draft.text.slice(0, 160), color: draft.color, updatedAt: date(draft.updatedAt) || now() };
        }
      }
      if (!loaded) await persist(); // Initialize a new local record, never migrate existing data.
    } catch (e) { error = e.message; notify(); }
    return api;
  }
  const api = {
    init: () => initialization ||= init(), subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get error() { return error; }, flush: () => queue, exportData: () => clone(state),
    getOccupationInteractions: id => clone(state.occupations[id] || emptyOccupation(id)),
    getVisitedOccupations: () => clone(Object.values(state.occupations).filter(item => item.firstVisitedAt)),
    getConversationHistory: id => clone(state.occupations[id]?.conversations || []),
    getPlacedStickers: id => clone(state.occupations[id]?.stickers || []),
    getPlacedNotes: id => clone(state.occupations[id]?.notes || []),
    visit(id) { const entry = occupation(id); entry.firstVisitedAt ||= now(); entry.lastVisitedAt = now(); return persist(); },
    ask(id, entry) { const list = occupation(id).conversations; const existing = list.find(item => item.questionId === entry.id); if (existing) { existing.lastAskedAt = now(); existing.timesAsked++; } else list.push({ id: newId(), occupationId: id, questionId: entry.id, question: entry.question, answer: entry.answer, firstAskedAt: now(), lastAskedAt: now(), timesAsked: 1 }); return persist(); },
    savePlacement(id, record) {
      const type = record.type, list = occupation(id)[`${type}s`];
      if (list.some(item => item.id === record.id)) return queue;
      list.push({ id: record.id, occupationId: id, type, ...(type === 'note' ? { text: record.text, color: record.color } : { assetId: record.assetId }), position: [...record.position], rotation: [...record.rotation], width: record.width, height: record.height, order: record.order, createdAt: record.createdAt || now() });
      if (type === 'note') occupation(id).noteDraft = null;
      return persist();
    },
    async removeInteraction(id, interactionId) {
      // Serialize deletion after earlier writes. Keep the visible object until
      // deletion is durable, so a failed Undo cannot silently resurrect on reload.
      let success = false;
      queue = queue.then(async () => {
        const next = clone(state), entry = next.occupations[id];
        if (!entry) return false;
        for (const key of ['stickers', 'notes', 'conversations']) entry[key] = entry[key].filter(item => item.id !== interactionId);
        next.updatedAt = now();
        try {
          await adapter.save(next);
          // Preserve unrelated edits made while an async adapter was writing.
          for (const key of ['stickers', 'notes', 'conversations']) state.occupations[id][key] = state.occupations[id][key].filter(item => item.id !== interactionId);
          state.updatedAt = next.updatedAt;
          error = null; success = true;
        } catch (e) { error = e.message; }
        notify(); return success;
      });
      await queue; return success;
    },
    saveDraft(id, draft) { occupation(id).noteDraft = draft ? { text: draft.text, color: draft.color, updatedAt: now() } : null; return persist(); },
  };
  return api;
}
export const interactions = createInteractionService();
