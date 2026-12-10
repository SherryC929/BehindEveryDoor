// Vite resolves these URLs under the configured Pages base; source PNGs stay intact.
const artwork = {
  journey: { url: new URL('../assets/buttons/journey.png', import.meta.url).href, bounds: [419, 362, 1579, 1637], label: 'Continue my journey', extent: 80 },
  scrapbook: { url: new URL('../assets/buttons/scrapbook.png', import.meta.url).href, bounds: [201, 155, 1793, 1721], label: 'Take a break with our scrapbook', extent: 100 },
};
export function decorateStoryButton(button, kind) {
  const config = artwork[kind], [left, top, right, bottom] = config.bounds;
  button.classList.add('story-navigation', `story-${kind}`);
  button.setAttribute('aria-label', config.label);
  const art = document.createElement('span'); art.className = 'story-art'; art.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img'); image.src = config.url; image.alt = ''; image.draggable = false;
  // Normalize visible alpha bounds, not the transparent 2000px source canvas.
  const scale = config.extent / Math.max(right - left + 1, bottom - top + 1);
  image.style.width = `${2000 * scale / 80 * 100}%`;
  image.style.left = `${(40 - (left + right) / 2 * scale) / 80 * 100}%`;
  image.style.top = `${(40 - (top + bottom) / 2 * scale) / 80 * 100}%`;
  art.append(image);
  const label = document.createElement('span'); label.className = 'story-label'; label.textContent = config.label;
  button.replaceChildren(art, label);
  // Actual mouse events work even when the browser reports a coarse device.
  button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') button.classList.add('is-pointer-hover'); });
  button.addEventListener('pointerleave', () => button.classList.remove('is-pointer-hover'));
  button.addEventListener('pointercancel', () => button.classList.remove('is-pointer-hover'));
}
