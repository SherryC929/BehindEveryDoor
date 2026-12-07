import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cameraRoute, cameraViews, facingYaw } from '../src/camera-views.js';
import { characterStanding } from '../src/encounter-path.js';

test('orbit starts at actual pose and reaches identical Reflection preset from allowed angles and zoom distances', () => {
  for (const theta of [-.42, 0, .55]) for (const radius of [6.8, 9, 11]) {
    const camera = new THREE.PerspectiveCamera(36, 1.6, .1, 50);
    const controls = { target: new THREE.Vector3(...cameraViews.encounter.target) };
    camera.position.setFromSpherical(new THREE.Spherical(radius, 1.5, theta)).add(controls.target);
    const start = camera.position.clone();
    const route = cameraRoute(camera, controls, cameraViews.reflection);
    route(0, 0);
    assert.ok(camera.position.distanceTo(start) < 1e-10);
    for (let i = 0; i <= 100; i++) {
      route(i / 100, Math.max(0, (i / 100 - .07) / .93));
      assert.ok(camera.position.distanceTo(controls.target) >= 6.79);
      assert.ok(camera.position.z > 0, 'Camera remains in front of interior wall');
    }
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.reflection.position)) < 1e-9);
    const back = cameraRoute(camera, controls, cameraViews.encounter);
    back(1);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.encounter.position)) < 1e-9);
    assert.ok(controls.target.distanceTo(new THREE.Vector3(...cameraViews.encounter.target)) < 1e-9);
  }
});

test('Reflection camera sees the door back and the character local front', () => {
  const camera = new THREE.Vector3(...cameraViews.reflection.position);
  const backNormal = new THREE.Vector3(0, 0, -1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -100 * Math.PI / 180);
  assert.ok(backNormal.dot(camera.clone().sub(new THREE.Vector3(-.84, 2, .75)).normalize()) > .8);
  const yaw = facingYaw(characterStanding, camera);
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const direction = camera.clone().sub(characterStanding); direction.y = 0; direction.normalize();
  assert.ok(forward.dot(direction) > .999, 'Not mirrored back of the sprite');
});

test('full Reflection silhouette stays within desktop camera view and clear of standard panel position', () => {
  for (const [width, height] of [[1440, 900], [1920, 1080], [1280, 800]]) {
    const camera = new THREE.PerspectiveCamera(36, width / height, .1, 50);
    camera.position.fromArray(cameraViews.reflection.position);
    camera.lookAt(new THREE.Vector3(...cameraViews.reflection.target)); camera.updateMatrixWorld();
    for (const x of [-306 * 4 / 1382, 321 * 4 / 1382]) for (const y of [0, 4]) {
      const point = new THREE.Vector3(x, y, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, facingYaw(characterStanding, camera.position)).add(characterStanding).project(camera);
      const screenX = (point.x + 1) * width / 2 - .18 * width;
      assert.ok(point.y > -1 && point.y < 1);
      assert.ok(screenX > 104 && screenX < width * .55 - 20);
    }
  }
});
