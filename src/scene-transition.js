import { audioManager } from './audio-manager.js';
let moving = false;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const mask = () => document.querySelector('#scene-transition');
export async function coverScene() {
  if (moving) return false;
  moving = true;
  audioManager.stopEncounter();
  const silence = audioManager.leaveGallery();
  const overlay = mask();
  if (!overlay) { await silence; return true; }
  overlay.hidden = false;
  await Promise.all([silence, overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? 0 : 250, fill: 'forwards', easing: 'ease-in-out' }).finished]);
  document.documentElement.classList.add('scene-loading');
  return true;
}
export async function revealScene() {
  const overlay = mask();
  document.documentElement.classList.remove('scene-loading');
  if (overlay) {
    overlay.getAnimations().forEach(animation => animation.cancel());
    await overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced() ? 0 : 350, fill: 'forwards', easing: 'ease-out' }).finished;
    overlay.hidden = true;
  }
  moving = false;
}
export function showSceneError(error) {
  console.error('Scene initialization failed:', error);
  const overlay = mask(); overlay.hidden = false; overlay.getAnimations().forEach(animation => animation.cancel());
  overlay.style.opacity = '1'; overlay.replaceChildren();
  const message = document.createElement('p'); message.textContent = 'This scene could not load. Please retry or return to Explore.';
  const retry = document.createElement('button'); retry.textContent = 'Retry'; retry.addEventListener('click', () => location.reload());
  const back = document.createElement('a'); const url = new URL(location.href); url.searchParams.delete('occupation'); back.href = url.href; back.textContent = 'Back to Explore';
  overlay.append(message, retry, back); retry.focus();
}
if (typeof window !== 'undefined') window.addEventListener('pageshow', event => {
  if (event.persisted) revealScene();
});
