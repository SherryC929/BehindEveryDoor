import { isOccupationSaved, toggleSavedOccupation } from './favorites.js';
import { interactions } from './services/interaction-service.js';

export function setupFavoriteControl(button, status, id, title = 'The Lamplighter') {
  let dismiss;
  function sync() {
    const saved = isOccupationSaved(id);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', saved ? `Remove ${title} from My Scrapbook` : `Save ${title} to My Scrapbook`);
  }
  // These controls never dispatch input to the canvas or its OrbitControls.
  button.addEventListener('pointerdown', event => event.stopPropagation());
  button.addEventListener('click', async event => {
    event.stopPropagation();
    const result = await toggleSavedOccupation(id);
    sync();
    clearTimeout(dismiss);
    status.textContent = result.saved ? 'Added to My Scrapbook' : 'Removed from My Scrapbook';
    if (!result.persisted) status.textContent += ' · this session only';
    status.classList.add('is-visible');
    dismiss = setTimeout(() => {
      status.classList.remove('is-visible');
      status.textContent = '';
    }, 3000);
  });
  interactions.subscribe(sync);
  sync();
}
