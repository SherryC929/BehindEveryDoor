import * as THREE from 'three';
import { createDoorSurface, createPlacementHistory, stickerSize } from './door-placement.js';
import { createSurfaceDrag } from './surface-drag.js';
import { stickerAssets } from './data/sticker-assets.js';

export function setupStickers(options) {
  const grid = document.querySelector('.sticker-grid');
  const hint = document.querySelector('#sticker-hint');
  const undo = document.querySelector('#undo-sticker');
  const surface = createDoorSurface(options);
  const history = createPlacementHistory(options.hinge, options.persistence);
  const assets = new Map(), loads = [];
  const starters = []; let started = false, resolveReady;
  const ready = new Promise(resolve => { resolveReady = resolve; });
  function load() {
    if (started) return ready;
    started = true; starters.forEach(start => start());
    Promise.all(loads).then(resolveReady); return ready;
  }
  const refresh = () => { undo.disabled = !history.records.some(record => record.type === 'sticker') || !options.canStart(); options.onChange?.(); };
  const drag = createSurfaceDrag({ surface, history, canStart: options.canStart,
    isBlocked: (x, y) => Boolean(document.elementFromPoint(x, y)?.closest('#introduction, #reflection-tools, footer, header')),
    onChange: refresh, onHint: text => { hint.textContent = text; },
  });
  for (let i = 1; i <= 12; i++) {
    const asset = { ...stickerAssets[i - 1], type: 'sticker' };
    assets.set(asset.id, asset);
    const button = document.createElement('button'); button.type = 'button'; button.className = 'sticker-choice'; button.disabled = true;
    button.setAttribute('aria-label', `Drag sticker ${i} onto the door`);
    const image = document.createElement('img'); image.alt = `Sticker ${i}`; image.draggable = false;
    button.append(image); grid.append(button); drag.bind(button, asset);
    starters.push(() => { image.src = asset.url; loads.push(new Promise(resolve => new THREE.TextureLoader().load(asset.url, texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const canvas = document.createElement('canvas'); canvas.width = texture.image.width; canvas.height = texture.image.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(texture.image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      asset.alphaAt = uv => {
        if (!uv) return 1;
        const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(uv.x * canvas.width)));
        const y = Math.max(0, Math.min(canvas.height - 1, Math.floor((1 - uv.y) * canvas.height)));
        return pixels[(y * canvas.width + x) * 4 + 3] / 255;
      };
      Object.assign(asset, stickerSize(texture.image.width, texture.image.height, options.doorWidth), { texture });
      button.disabled = false;
      resolve();
    }, undefined, () => { button.title = 'Sticker could not load. Refresh to retry.'; resolve(); }))); });
  }
  undo.addEventListener('click', async () => { if (!options.canStart()) return; drag.cancel(); await history.undo('sticker'); refresh(); });
  refresh();
  if (!options.deferLoading) load();
  return { cancel: drag.cancel, refresh, history, surface, drag, assets, ready, load };
}
