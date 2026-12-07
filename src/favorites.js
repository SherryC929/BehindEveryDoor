// Compatibility facade: favorites belong to the unified interaction service.
import { interactions } from './services/interaction-service.js';
export const getSavedOccupations = () => interactions.getFavoriteOccupations().map(item => item.occupationId);
export const isOccupationSaved = id => interactions.getOccupationInteractions(id).isFavorite;
export async function toggleSavedOccupation(id) {
  const saved = !isOccupationSaved(id);
  const persisted = await interactions.setFavorite(id, saved);
  return { saved, persisted, ids: getSavedOccupations() };
}
