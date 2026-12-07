import { StorageAdapter } from './storage-adapter.js';
export const STORAGE_KEY = 'behindEveryDoor:interactionData:v1';
export const LEGACY_KEY = 'behindEveryDoor:savedOccupations:v1';
export class LocalStorageAdapter extends StorageAdapter {
  constructor(provider = () => globalThis.localStorage) { super(); this.provider = provider; this.blocked = false; }
  async load() {
    const storage = this.provider(), raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (data?.schemaVersion !== 1 || !data.occupations || typeof data.occupations !== 'object' || Array.isArray(data.occupations)) throw Error('Unsupported or damaged interaction data');
      return data;
    } catch (error) {
      // Never overwrite unreadable or future-version data. Export/recovery can
      // inspect the original key; this session remains usable in memory.
      this.blocked = true;
      throw error;
    }
  }
  async legacyFavorites() {
    try { const ids = JSON.parse(this.provider().getItem(LEGACY_KEY) || '[]'); return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))] : []; }
    catch { return []; }
  }
  async save(data) {
    if (this.blocked) throw Error('Original stored data is protected; changes are session-only');
    this.provider().setItem(STORAGE_KEY, JSON.stringify(data));
  }
}
