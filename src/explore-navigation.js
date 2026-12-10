// Navigation state belongs to this browser history entry, not interaction storage.
import { coverScene, showSceneError } from './scene-transition.js';
import { decorateStoryButton } from './story-navigation.js';
export function occupationURL(href, id) {
  const url = new URL(href); url.searchParams.set('occupation', id); return url;
}
export function exploreURL(href) {
  const url = new URL(href); url.searchParams.delete('occupation'); return url;
}
// GSAP adds a _gsap cache containing functions to tweened objects. History's
// structured clone rejects that cache; copy only navigation's numeric fields.
export function gallerySnapshot(view) {
  return Object.fromEntries(['x', 'y', 'z', 'focusZ'].filter(key => Number.isFinite(view?.[key])).map(key => [key, view[key]]));
}
export async function enterOccupation(id, view) {
  if (!await coverScene()) return;
  try {
  const snapshot = gallerySnapshot(view);
  history.replaceState({ ...history.state, exploreView: snapshot }, '');
  history.pushState({ exploreView: snapshot }, '', occupationURL(location.href, id));
  location.reload();
  } catch (error) { showSceneError(error); }
}
export function setupExploreBack() {
  const back = document.createElement('button'); back.type = 'button'; back.className = 'explore-back'; back.textContent = 'Back to Explore';
  decorateStoryButton(back, 'journey');
  back.addEventListener('click', async () => {
    if (!await coverScene()) return;
    try {
    history.replaceState({ exploreView: history.state?.exploreView }, '', exploreURL(location.href)); location.reload();
    } catch (error) { showSceneError(error); }
  }); document.body.append(back);
}
