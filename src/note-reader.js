import * as THREE from 'three';
import gsap from 'gsap';

// Decorations share a plane: use the same placement order as the renderer,
// including opaque pixels of stickers above a note.
export function topDecoration(hits) {
  return hits.filter(hit => hit.object.visible && (!hit.object.userData.alphaAt || hit.object.userData.alphaAt(hit.uv) >= .005))
    .sort((a, b) => b.object.userData.record.order - a.object.userData.record.order)[0]?.object.userData.record;
}

export function setupNoteReader({ camera, canvas, surface, history, canRead, lock }) {
  let active = null, press = null, timeline = null, closing = false, restore = [];
  const ray = new THREE.Raycaster();
  const overlay = document.createElement('div'); overlay.className = 'note-reading-overlay'; overlay.hidden = true;
  const paper = document.createElement('article'); paper.className = 'note-reading-paper'; paper.setAttribute('role', 'dialog'); paper.setAttribute('aria-modal', 'true'); paper.setAttribute('aria-label', 'Read note'); paper.setAttribute('aria-describedby', 'reading-note-text');
  const closeButton = document.createElement('button'); closeButton.type = 'button'; closeButton.textContent = '\u00d7'; closeButton.setAttribute('aria-label', 'Close note');
  const copy = document.createElement('p'); copy.id = 'reading-note-text'; paper.append(closeButton, copy); overlay.append(paper); document.body.append(overlay);
  let previousFocus;
  let previousOverflow;
  function origin(record) {
    record.mesh.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    const rect = canvas.getBoundingClientRect();
    const project = (x, y) => {
      const point = record.mesh.localToWorld(new THREE.Vector3(x, y, 0)).project(camera);
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
    };
    const corners = [-1, 1].flatMap(x => [-1, 1].map(y => project(x * record.width / 2, y * record.height / 2)));
    const center = project(0, 0), a = project(-record.width / 2, record.height / 2), b = project(record.width / 2, record.height / 2);
    return { x: center.x - innerWidth / 2, y: center.y - innerHeight / 2,
      scaleX: (Math.max(...corners.map(p => p.x)) - Math.min(...corners.map(p => p.x))) / paper.offsetWidth,
      scaleY: (Math.max(...corners.map(p => p.y)) - Math.min(...corners.map(p => p.y))) / paper.offsetHeight,
      rotation: THREE.MathUtils.radToDeg(Math.atan2(b.y - a.y, b.x - a.x)) };
  }
  function fit() {
    copy.style.fontSize = '22px';
    for (let size = 21; size >= 12 && paper.scrollHeight > paper.clientHeight; size--) copy.style.fontSize = `${size}px`;
  }
  function open(record) {
    if (active || record.type !== 'note') return;
    active = record; closing = false; lock(true);
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    restore = [...document.body.children].filter(element => element !== overlay && element.tagName !== 'SCRIPT').map(element => [element, element.inert]);
    restore.forEach(([element]) => { element.inert = true; });
    paper.style.setProperty('--paper', record.color); copy.textContent = record.text; overlay.hidden = false;
    fit(); const start = origin(record); record.mesh.visible = false;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : .45;
    timeline = gsap.timeline().fromTo(overlay, { backgroundColor: 'rgba(54,49,65,0)' }, { backgroundColor: 'rgba(54,49,65,.22)', duration }, 0)
      .fromTo(paper, { ...start, opacity: .6 }, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1, duration, ease: 'power2.inOut' }, 0);
    closeButton.focus();
  }
  function close(immediate = false) {
    if (!active || closing && !immediate) return;
    closing = true; timeline?.kill();
    const duration = immediate || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : .35;
    const destination = origin(active);
    timeline = gsap.timeline({ onComplete() {
      active.mesh.visible = true; active = null; closing = false; overlay.hidden = true;
      document.body.style.overflow = previousOverflow;
      restore.forEach(([element, value]) => { element.inert = value; }); restore = []; lock(false); previousFocus?.focus?.({ preventScroll: true });
    } }).to(paper, { ...destination, opacity: .6, duration, ease: 'power2.inOut' }, 0)
      .to(overlay, { backgroundColor: 'rgba(54,49,65,0)', duration }, 0);
  }
  canvas.addEventListener('pointerdown', event => {
    press = event.button === 0 && canRead() && !active ? { x: event.clientX, y: event.clientY, id: event.pointerId } : null;
  });
  canvas.addEventListener('pointerup', event => {
    const down = press; press = null;
    if (!down || down.id !== event.pointerId || !canRead() || active || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) return;
    if (!surface.pick(event.clientX, event.clientY, { width: 0, height: 0 })) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2), camera);
    const record = topDecoration(ray.intersectObjects(history.records.map(record => record.mesh)));
    if (record?.type === 'note') { event.preventDefault(); open(record); }
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  closeButton.addEventListener('click', () => close());
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  window.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'Tab') { event.preventDefault(); closeButton.focus(); }
  });
  window.addEventListener('resize', () => { if (active) close(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && active) close(true); });
  return { get active() { return Boolean(active); }, closeImmediately() { close(true); timeline?.totalProgress(1, false); } };
}
