import * as THREE from 'three';
import { sceneResources, preloadOccupation, prepareScene, installSceneCleanup } from './scene-resources.js';
import gsap from 'gsap';
import { occupations } from './data/occupations.js';
import { interactions } from './services/interaction-service.js';
import { stickerAssets } from './data/sticker-assets.js';
import { setupScrapbook } from './scrapbook.js';
import { galleryDoors, galleryCamera, overviewDistance, clampGalleryView, anchoredZoom, minimumCameraZ, safeCameraMove } from './gallery-config.js';
import { enterOccupation, gallerySnapshot } from './explore-navigation.js';

const host = document.querySelector('#scene'); host.setAttribute('aria-label', 'Floating door gallery');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(galleryCamera.fov, innerWidth / innerHeight, .1, 150);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.outputColorSpace = THREE.SRGBColorSpace;
host.append(renderer.domElement);
const view = clampGalleryView(history.state?.exploreView, camera.aspect);
const ui = document.createElement('div'); ui.className = 'gallery-ui';
const invitation = document.createElement('p'); invitation.textContent = 'Follow your curiosity.';
const hint = document.createElement('p'); hint.className = 'gallery-hint'; hint.textContent = 'Drag to explore · Scroll to get closer';
const overview = document.createElement('button'); overview.textContent = 'Overview'; overview.type = 'button'; ui.append(invitation, hint, overview); document.body.append(ui);
const label = document.createElement('div'); label.className = 'gallery-label'; label.hidden = true; document.body.append(label);
const keys = document.createElement('nav'); keys.className = 'gallery-keyboard'; keys.setAttribute('aria-label', 'Explore occupations'); document.body.append(keys);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let selected = null, press = null, navigating = false, elapsed = 0, previousTime = performance.now(), focused = false;
let preloadTimer;
let focusZ = Number.isFinite(history.state?.exploreView?.focusZ) ? history.state.exploreView.focusZ : 0;
const meshes = [], ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
await interactions.init();
const scrapbook = setupScrapbook({ service: interactions, occupations, assets: stickerAssets, suspend() {
  if (press && renderer.domElement.hasPointerCapture(press.id)) renderer.domElement.releasePointerCapture(press.id);
  press = null; highlight(null); const tween = gsap.getTweensOf(view)[0]; tween?.pause();
  return () => tween?.resume();
} });
function animateView(next) { gsap.to(view, { ...safeCameraMove(view, clampGalleryView(next, camera.aspect)), duration: reduced.matches ? 0 : .55, ease: 'power2.out', overwrite: true }); }
overview.addEventListener('click', () => { if (!scrapbook.active) { focusZ = 0; animateView({ x: 0, y: 0, z: overviewDistance(camera.aspect) }); } });
function highlight(mesh) {
  if (mesh === selected) return;
  clearTimeout(preloadTimer);
  if (selected) gsap.to(selected.scale, { x: 1, y: 1, z: 1, duration: reduced.matches ? 0 : .2, overwrite: true });
  selected = mesh; label.hidden = !mesh;
  if (mesh) {
    const occupation = occupations[mesh.userData.instance.occupationId];
    if (occupation.enabled) preloadTimer = setTimeout(() => { preloadOccupation(occupation).catch(() => {}); }, 300);
    label.textContent = occupation.title + (occupation.enabled ? '' : ' · Coming soon');
    gsap.to(mesh.scale, { x: 1.035, y: 1.035, z: 1.035, duration: reduced.matches ? 0 : .2, overwrite: true });
  }
  renderer.domElement.style.cursor = mesh ? 'pointer' : 'grab';
}
function enter(mesh) {
  if (!mesh || scrapbook.active || navigating) return;
  const id = mesh.userData.instance.occupationId;
  if (!occupations[id].enabled) return;
  navigating = true;
  gsap.killTweensOf(view);
  // Navigation is not contingent on a visual tween completing.
  enterOccupation(id, { ...gallerySnapshot(view), focusZ });
}
function hit(event) {
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
  ray.setFromCamera(pointer, camera);
  return ray.intersectObjects(meshes).find(hit => hit.object.userData.alphaAt(hit.uv) > .1)?.object || null;
}
const doorLoads = [];
for (const [id, occupation] of Object.entries(occupations)) {
  doorLoads.push(sceneResources.texture(occupation.doorImage).then(texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const image = texture.image, canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    const alphaAt = uv => pixels[(Math.min(image.height - 1, Math.max(0, Math.floor((1 - uv.y) * image.height))) * image.width + Math.min(image.width - 1, Math.max(0, Math.floor(uv.x * image.width)))) * 4 + 3] / 255;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .05, depthWrite: true, side: THREE.DoubleSide, toneMapped: false });
    for (const instance of galleryDoors.filter(item => item.occupationId === id)) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(instance.height * image.width / image.height, instance.height), material);
      mesh.position.fromArray(instance.position); mesh.rotation.y = instance.yaw; mesh.userData = { instance, alphaAt };
      meshes.push(mesh); scene.add(mesh);
      const button = document.createElement('button'); button.type = 'button'; button.textContent = occupation.title + (occupation.enabled ? '' : ' · Coming soon');
      button.setAttribute('aria-label', `${button.textContent}, door ${galleryDoors.indexOf(instance) + 1}`);
      if (!occupation.enabled) button.setAttribute('aria-disabled', 'true');
      button.dataset.order = String(galleryDoors.indexOf(instance));
      button.addEventListener('focus', () => {
        focused = true; highlight(mesh);
        const projected = mesh.position.clone().project(camera);
        if (Math.abs(projected.x) > .8 || Math.abs(projected.y) > .65) animateView({ x: 0, y: 0, z: overviewDistance(camera.aspect) });
      });
      button.addEventListener('blur', () => { focused = false; highlight(null); });
      button.addEventListener('click', () => enter(mesh)); keys.append(button);
      [...keys.children].sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order)).forEach(node => keys.append(node));
    }
  }));
}
renderer.domElement.addEventListener('pointerdown', event => {
  if (event.button !== 0 || scrapbook.active || navigating) return;
  gsap.killTweensOf(view); renderer.domElement.setPointerCapture(event.pointerId);
  const mesh = hit(event); if (mesh) focusZ = mesh.position.z;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, view: gallerySnapshot(view), mesh, moved: false };
});
renderer.domElement.addEventListener('pointermove', event => {
  if (scrapbook.active || navigating) return;
  if (press && press.id === event.pointerId) {
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    press.moved ||= Math.hypot(dx, dy) > 6;
    if (press.moved) {
      const units = 2 * Math.max(galleryCamera.closeDistance, press.view.z - focusZ) * Math.tan(camera.fov * Math.PI / 360) / renderer.domElement.clientHeight;
      const next = clampGalleryView({ x: press.view.x - dx * units, y: press.view.y + dy * units, z: press.view.z }, camera.aspect);
      // Keep pan at the current depth. A foreground door is a boundary, not an
      // excuse to snap the camera backwards while dragging past it.
      if (minimumCameraZ(next.x, next.y) <= view.z) Object.assign(view, safeCameraMove(view, next));
      highlight(null); renderer.domElement.style.cursor = 'grabbing';
    }
  } else if (!focused) highlight(hit(event));
});
renderer.domElement.addEventListener('pointerup', event => {
  if (!press || press.id !== event.pointerId) return;
  const down = press; press = null;
  if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
  if (!down.moved && hit(event) === down.mesh) enter(down.mesh);
});
for (const type of ['pointercancel', 'lostpointercapture']) renderer.domElement.addEventListener(type, () => { press = null; });
renderer.domElement.addEventListener('pointerleave', () => { if (!focused) highlight(null); });
renderer.domElement.addEventListener('wheel', event => {
  if (scrapbook.active || navigating) return;
  event.preventDefault();
  const mesh = hit(event); if (mesh) focusZ = mesh.position.z;
  const rect = renderer.domElement.getBoundingClientRect();
  const tangent = Math.tan(camera.fov * Math.PI / 360), depth = Math.max(.1, view.z - focusZ);
  const anchor = { x: view.x + ((event.clientX - rect.left) / rect.width * 2 - 1) * depth * tangent * camera.aspect, y: view.y + (1 - (event.clientY - rect.top) / rect.height * 2) * depth * tangent, z: focusZ };
  highlight(null);
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  const tween = gsap.getTweensOf(view)[0];
  const destination = tween ? { x: tween.vars.x, y: tween.vars.y, z: tween.vars.z } : view;
  animateView(anchoredZoom(destination, anchor, Math.exp(Math.max(-.35, Math.min(.35, delta * .0015))), camera.aspect));
}, { passive: false });
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); Object.assign(view, clampGalleryView(view, camera.aspect));
}
window.addEventListener('resize', resize); resize();
window.addEventListener('pagehide', () => { if (!navigating) history.replaceState({ ...history.state, exploreView: { ...gallerySnapshot(view), focusZ } }, ''); });
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  navigating = false; press = null; gsap.killTweensOf(host); host.style.opacity = '1';
  Object.assign(view, clampGalleryView(history.state?.exploreView, camera.aspect));
  focusZ = Number.isFinite(history.state?.exploreView?.focusZ) ? history.state.exploreView.focusZ : 0;
});
renderer.setAnimationLoop(time => {
  const delta = Math.min(.05, (time - previousTime) / 1000); previousTime = time;
  if (!scrapbook.active) {
    elapsed += delta;
    for (const mesh of meshes) { const item = mesh.userData.instance; mesh.position.y = item.position[1] + (reduced.matches ? 0 : Math.sin(elapsed * item.speed + item.phase) * galleryCamera.floatAmplitude); }
    camera.position.set(view.x, view.y, view.z); camera.lookAt(view.x, view.y, view.z - 1); camera.updateMatrixWorld(); scene.updateMatrixWorld();
    if (selected) {
      const point = selected.position.clone().add(new THREE.Vector3(0, -selected.userData.instance.height / 2, 0)).project(camera);
      label.style.left = `${Math.max(110, Math.min(innerWidth - 110, (point.x + 1) * innerWidth / 2))}px`;
      label.style.top = `${Math.max(75, Math.min(innerHeight - 115, (1 - point.y) * innerHeight / 2 + 10))}px`;
    }
  }
  renderer.render(scene, camera);
});

export const sceneReady = prepareScene(doorLoads, () => {
  camera.position.set(view.x, view.y, view.z); camera.lookAt(view.x, view.y, view.z - 1);
  scene.updateMatrixWorld(true); camera.updateMatrixWorld();
}, () => renderer.compileAsync(scene, camera), () => renderer.render(scene, camera));
installSceneCleanup(renderer, scene);
