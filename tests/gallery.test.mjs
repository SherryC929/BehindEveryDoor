import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { galleryDoors, galleryCamera, overviewDistance, clampGalleryView, anchoredZoom, minimumCameraZ, safeCameraMove } from '../src/gallery-config.js';
import { occupationURL, exploreURL, gallerySnapshot, enterOccupation } from '../src/explore-navigation.js';
import { revealScene } from '../src/scene-transition.js';
import { occupationConfig } from '../src/data/occupation-config.js';

test('12 distinct visual instances reference six existing occupations twice each', () => {
  assert.equal(galleryDoors.length, 12); assert.equal(new Set(galleryDoors.map(item => item.id)).size, 12);
  for (const id of Object.keys(occupationConfig)) assert.equal(galleryDoors.filter(item => item.occupationId === id).length, 2);
  assert.equal(new Set(galleryDoors.map(item => item.position[2])).size > 3, true);
  assert.equal(galleryDoors.filter(item => occupationConfig[item.occupationId].enabled).length, 12);
});
test('overview contains every full PNG plane on desktop and narrow aspect ratios', () => {
  for (const aspect of [16 / 9, 4 / 3, 390 / 844]) {
    const camera = new THREE.PerspectiveCamera(galleryCamera.fov, aspect, .1, 150);
    camera.position.z = overviewDistance(aspect); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    for (const item of galleryDoors) for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const point = new THREE.Vector3(x * item.height * 1080 / 1920 / 2, y * (item.height / 2 + galleryCamera.floatAmplitude), 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, item.yaw).add(new THREE.Vector3(...item.position)).project(camera);
      assert.ok(Math.abs(point.x) < .95 && Math.abs(point.y) < .85, `${item.id} outside overview`);
    }
  }
});
test('camera clamps invalid restored values and keeps zoom in front of all doors', () => {
  const view = clampGalleryView({ x: 999, y: -999, z: -999 }, 1.5);
  assert.equal(view.x, galleryCamera.panX); assert.equal(view.y, -galleryCamera.panY);
  assert.equal(view.z, galleryCamera.minDistance);
  for (const item of galleryDoors) assert.ok(clampGalleryView({ x: item.position[0], y: item.position[1], z: -999 }, 1.5).z >= item.position[2] + galleryCamera.closeDistance);
  assert.deepEqual(clampGalleryView(null, 1.5), { x: 0, y: 0, z: overviewDistance(1.5) / galleryCamera.initialMagnification });
  assert.deepEqual(clampGalleryView(view, 1.5), view);
});

test('GSAP cache reproduces DataCloneError; actual navigation saves only numbers and reloads current tab', async () => {
  const view = { x: 4, y: -2, z: 12, focusZ: -3, _gsap: { get() {}, target: null } }; view._gsap.target = view;
  assert.throws(() => structuredClone({ exploreView: { ...view } }), { name: 'DataCloneError' });
  assert.deepEqual(structuredClone(gallerySnapshot(view)), { x: 4, y: -2, z: 12, focusZ: -3 });
  const oldHistory = globalThis.history, oldLocation = globalThis.location, oldDocument = globalThis.document;
  globalThis.document = { querySelector: () => null, documentElement: { classList: { remove() {} } } };
  let state = {}, url = 'https://sherryc929.github.io/BehindEveryDoor/', reloads = 0;
  globalThis.history = { get state() { return state; }, replaceState(value) { state = structuredClone(value); }, pushState(value, _, next) { state = structuredClone(value); url = String(next); } };
  globalThis.location = { get href() { return url; }, reload() { reloads++; } };
  try {
    for (const id of Object.keys(occupationConfig)) {
      await enterOccupation(id, view); await revealScene(); assert.equal(new URL(url).searchParams.get('occupation'), id);
      assert.deepEqual(state.exploreView, gallerySnapshot(view));
    }
    assert.equal(reloads, 6);
  } finally { globalThis.history = oldHistory; globalThis.location = oldLocation; globalThis.document = oldDocument; }
});

test('mouse anchor stays projected in place, all edge doors have close-up and overview range', () => {
  const aspect = 16 / 9, tangent = Math.tan(galleryCamera.fov * Math.PI / 360);
  const from = { x: 0, y: 0, z: overviewDistance(aspect) }, anchor = { x: 3, y: 1, z: 1 };
  const next = anchoredZoom(from, anchor, .8, aspect);
  assert.ok(Math.abs((anchor.x - from.x) / (from.z - anchor.z) - (anchor.x - next.x) / (next.z - anchor.z)) < 1e-10);
  for (const item of galleryDoors) {
    const target = { x: item.position[0], y: item.position[1], z: item.position[2] };
    const overview = { ...target, z: overviewDistance(aspect) };
    const close = anchoredZoom(overview, target, .001, aspect);
    const fraction = item.height * .9 / (2 * (close.z - target.z) * tangent);
    assert.ok(fraction >= .70 && fraction <= .9, `${item.id}: ${fraction}`);
    assert.equal(close.x, target.x); assert.equal(close.y, target.y);
    assert.ok(close.z >= minimumCameraZ(close.x, close.y));
    const safe = safeCameraMove(overview, close); assert.ok(Math.abs(safe.z - close.z) < 1e-9);
  }
});
test('occupation and return navigation preserve the GitHub Pages base and other query values', () => {
  const start = 'https://sherryc929.github.io/BehindEveryDoor/?demo=1';
  for (const id of Object.keys(occupationConfig)) {
    const url = occupationURL(start, id);
    assert.equal(url.pathname, '/BehindEveryDoor/'); assert.equal(url.searchParams.get('occupation'), id);
    assert.equal(exploreURL(url.href).href, start);
  }
});

test('first arrival is closer while explicit overview and historical views stay distinct', () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    const first = clampGalleryView(null, aspect), overview = { x: 0, y: 0, z: overviewDistance(aspect) };
    assert.ok(Math.abs(overview.z / first.z - 1.7) < 1e-10);
    assert.deepEqual(clampGalleryView(overview, aspect), overview);
    const saved = { x: 4, y: -2, z: first.z + 2 };
    assert.deepEqual(clampGalleryView(saved, aspect), saved);
  }
});
