// Shared pointer lifecycle for stickers and future note artwork.
import { audioManager } from './audio-manager.js';
export function createSurfaceDrag({ surface, history, canStart, isBlocked = () => false, onChange = () => {}, onHint = () => {}, onCommit = () => {}, noun = 'sticker' }) {
  let drag = null;
  let endedAt = -Infinity;
  function finish(commit = false) {
    if (!drag) return;
    const current = drag; drag = null;
    let record;
    if (commit && current.point && canStart()) record = history.commit(current.mesh, current.asset);
    else history.discard(current.mesh);
    current.ghost.remove();
    if (current.source.hasPointerCapture(current.id)) current.source.releasePointerCapture(current.id);
    document.body.classList.remove('surface-dragging');
    endedAt = performance.now();
    onHint(`Drag ${noun === 'note' ? 'your note' : 'a sticker'} onto the door.`);
    if (record) { audioManager.play('placement'); onCommit(record); }
    onChange();
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!canStart()) { finish(); return; }
    event.preventDefault();
    drag.ghost.style.left = `${event.clientX}px`; drag.ghost.style.top = `${event.clientY}px`;
    drag.point = isBlocked(event.clientX, event.clientY) ? null : surface.pick(event.clientX, event.clientY, drag.asset);
    drag.ghost.hidden = Boolean(drag.point);
    drag.mesh.visible = Boolean(drag.point);
    if (drag.point) history.position(drag.mesh, drag.point);
    onHint(drag.point ? `Release to place your ${noun}.` : 'Drag onto the back of the door.');
  }
  const up = event => { if (drag && event.pointerId === drag.id) { move(event); finish(true); } };
  const cancelPointer = event => { if (drag && event.pointerId === drag.id) finish(); };
  const key = event => { if (event.key === 'Escape') finish(); };
  const cancel = () => finish();
  const visibility = () => { if (document.hidden) cancel(); };
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancelPointer);
  window.addEventListener('keydown', key);
  window.addEventListener('blur', cancel);
  window.addEventListener('resize', cancel);
  document.addEventListener('visibilitychange', visibility);
  return {
    get active() { return Boolean(drag); },
    get endedAt() { return endedAt; },
    cancel,
    bind(source, getAsset) {
      source.addEventListener('dragstart', event => event.preventDefault());
      source.addEventListener('lostpointercapture', cancelPointer);
      source.addEventListener('pointerdown', event => {
        const asset = typeof getAsset === 'function' ? getAsset() : getAsset;
        if (event.button !== 0 || drag || !canStart() || !asset?.texture) return;
        event.preventDefault(); event.stopPropagation();
        const ghost = document.createElement('img');
        ghost.src = asset.url; ghost.alt = ''; ghost.className = 'surface-drag-ghost'; ghost.draggable = false;
        document.body.append(ghost);
        drag = { id: event.pointerId, source, asset, ghost, mesh: history.makePreview(asset), point: null };
        document.body.classList.add('surface-dragging');
        try { source.setPointerCapture(event.pointerId); } catch { finish(); return; }
        move(event);
      });
    },
    destroy() {
      cancel(); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancelPointer); window.removeEventListener('keydown', key);
      window.removeEventListener('blur', cancel); window.removeEventListener('resize', cancel);
      document.removeEventListener('visibilitychange', visibility);
    },
  };
}
