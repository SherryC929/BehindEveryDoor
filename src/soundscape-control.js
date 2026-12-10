const headphones = 'M4 14v-3a8 8 0 0 1 16 0v3 M4 12H3v8h4v-8Z M20 12h1v8h-4v-8Z';
const stop = 'M6 6h12v12H6Z';

// Independent of data-mode and Reflection camera/panel transitions.
export function setupSoundscapeControl({ button, manager, occupation, canUse }) {
  const label = button.querySelector('span'), icon = button.querySelector('path');
  const unsubscribe = manager.subscribeSoundscape(state => {
    const playing = state === 'playing';
    button.disabled = state === 'loading' || state === 'stopping';
    button.setAttribute('aria-busy', String(state === 'loading'));
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Stop occupation soundscape' : 'Play occupation soundscape');
    label.textContent = playing ? 'Stop' : 'Soundscape';
    icon.setAttribute('d', playing ? stop : headphones);
  });
  const click = () => {
    if (!canUse()) return;
    if (manager.soundscapeState === 'playing') manager.stopSoundscape();
    else if (manager.soundscapeState === 'idle') void manager.playSoundscape(occupation);
  };
  button.addEventListener('click', click);
  return () => { unsubscribe(); button.removeEventListener('click', click); };
}
