import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDoorSurface, createPlacementHistory, fitsSurface, stickerSize, BACK_Z } from '../src/door-placement.js';

function shape() {
  const p = new THREE.Shape();
  p.moveTo(0, .025); p.lineTo(1.44, .025); p.lineTo(1.44, 3.375);
  p.bezierCurveTo(1.44, 3.830634, 1.117645, 4.2, .72, 4.2);
  p.bezierCurveTo(.322355, 4.2, 0, 3.830634, 0, 3.375); p.closePath(); return p;
}
test('full footprint fits the arch; rejects corners, top, and edges; size preserves ratio', () => {
  const boundary = shape().getPoints(128);
  const size = stickerSize(200, 100);
  assert.ok(Math.abs(size.width - .4032) < 1e-10);
  assert.ok(Math.abs(size.height - .2016) < 1e-10);
  assert.equal(size.width / size.height, 2);
  assert.ok(fitsSurface(boundary, { x: .72, y: 2 }, size.width, size.height));
  assert.ok(fitsSurface(boundary, { x: .18, y: 2 }, .288, .144));
  assert.equal(fitsSurface(boundary, { x: .18, y: 2 }, size.width, size.height), false);
  for (const point of [{ x: .02, y: 2 }, { x: 1.42, y: 2 }, { x: .72, y: 4.15 }, { x: 1.3, y: 4 }]) {
    assert.equal(fitsSurface(boundary, point, size.width, size.width), false);
  }
});

test('raycasting accounts for shifted canvas, rotated hinge, blockers, transparency and front side', () => {
  const scene = new THREE.Scene(), hinge = new THREE.Group();
  hinge.position.set(-.715, 0, .04); hinge.rotation.y = -100 * Math.PI / 180; scene.add(hinge);
  const camera = new THREE.PerspectiveCamera(36, 1.6, .1, 50);
  const target = hinge.localToWorld(new THREE.Vector3(.72, 2, BACK_Z));
  const normal = new THREE.Vector3(0, 0, -1).transformDirection(hinge.matrixWorld);
  camera.position.copy(target).addScaledVector(normal, 8); camera.lookAt(target); camera.updateMatrixWorld();
  const rect = { left: -180, top: 35, width: 1000, height: 625, right: 820, bottom: 660 };
  const surface = createDoorSurface({ shape: shape(), hinge, scene, camera, canvas: { getBoundingClientRect: () => rect }, hingeX: 0 });
  const size = stickerSize(100, 100);
  const pick = () => surface.pick(320, 347.5, size);
  assert.ok(pick().distanceTo(new THREE.Vector3(.72, 2, BACK_Z)) < 1e-6);
  const blocker = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  blocker.position.copy(target).addScaledVector(normal, 1); blocker.lookAt(camera.position); scene.add(blocker);
  assert.equal(pick(), null);
  blocker.userData.alphaAt = () => 0; assert.ok(pick());
  blocker.userData.alphaAt = () => 1; blocker.userData.doorDecoration = true; assert.ok(pick());
  blocker.removeFromParent();
  camera.position.copy(target).addScaledVector(normal, -8); camera.lookAt(target); camera.updateMatrixWorld();
  assert.equal(pick(), null);
  surface.dispose(); blocker.geometry.dispose(); blocker.material.dispose();
});

test('session history attaches, keeps preview pose, overlaps deterministically, undoes LIFO and retains shared textures', () => {
  const hinge = new THREE.Group(), history = createPlacementHistory(hinge);
  const texture = new THREE.Texture(); let textureDisposals = 0;
  texture.addEventListener('dispose', () => textureDisposals++);
  const asset = { id: '1', type: 'sticker', texture, ...stickerSize(200, 100) };
  const first = history.makePreview(asset); history.position(first, { x: .5, y: 2 });
  const previewPose = first.position.clone(); history.commit(first, asset);
  assert.ok(first.position.equals(previewPose)); assert.equal(first.material.opacity, 1);
  const second = history.makePreview(asset); history.position(second, { x: .5, y: 2 }); history.commit(second, asset);
  assert.ok(second.renderOrder > first.renderOrder);
  hinge.rotation.y = -1; hinge.updateMatrixWorld();
  assert.ok(first.position.equals(previewPose)); assert.equal(first.parent, hinge);
  let disposed = 0; second.geometry.addEventListener('dispose', () => disposed++); second.material.addEventListener('dispose', () => disposed++);
  assert.equal(history.undo().mesh, second); assert.equal(disposed, 2);
  assert.equal(history.undo().mesh, first); assert.equal(history.undo(), undefined);
  assert.equal(history.records.length, 0); assert.equal(textureDisposals, 0);
  const canceled = history.makePreview(asset); history.discard(canceled);
  assert.equal(history.records.length, 0); texture.dispose();
});
