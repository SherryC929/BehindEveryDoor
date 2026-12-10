import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import gsap from 'gsap';
import { characterHome, characterStanding, characterYaw, entrancePath, sampleEncounter } from '../src/encounter-path.js';
import { cameraViews } from '../src/camera-views.js';

const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const toggleSource = source.slice(source.indexOf('function toggleDoor()'), source.indexOf("button.addEventListener('click'"));
const makeEncounter = new Function('THREE', 'gsap', 'sampleEncounter', 'characterHome', 'characterStanding', `
  let panel = {}, character = new THREE.Group(), assetError = false, animating = false, isOpen = false, encounterTimeline;
  const hinge = new THREE.Group(), button = {}, introduction = { autoAlpha: 0, x: 0, setAttribute() {} };
  const portalMaterial = { uniforms: { strength: { value: .65 } } };
  const entrance = { progress: 0 }, characterMaterial = { opacity: .42 };
  const reflection = { active: false, setReady() {} };
  const interactions = { visit() {} }, occupationId = 'lamplighter';
  const sounds = [], occupation = {}, DOOR_CLOSE_SOUND_DELAY = .5;
  const audioManager = { openEncounter() { sounds.push('doorOpen'); }, beginClosing() {}, closeDoorSound() { sounds.push('doorClose'); } };
  function updateEncounter() { characterMaterial.opacity = sampleEncounter(entrance.progress, character.position); }
  updateEncounter();
  ${toggleSource}
  return { toggleDoor, character, hinge, introduction, characterMaterial, sounds,
    get timeline() { return encounterTimeline; }, get busy() { return animating; } };
`);

// Conservative rectangle enclosing EVERY visible pixel (alpha > 8) in the PNG.
const silhouette = { left: -306 * 4 / 1382, right: 321 * 4 / 1382 };
const center = new THREE.Vector3();
const pixel = new THREE.Vector3();
const panelLocal = new THREE.Vector3();
const hingeOrigin = new THREE.Vector3(-.715, 0, .04);

test('full silhouette crosses through arch without entering the frame or open panel', () => {
  let crossings = 0;
  for (let i = 0; i <= 1200; i++) {
    entrancePath.getPointAt(i / 1200, center);
    for (let x = silhouette.left; x <= silhouette.right; x += .025) for (let y = 0; y <= 4; y += .05) {
      pixel.set(x, y, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, characterYaw).add(center);
      if (pixel.z >= -.101 && pixel.z <= .041) {
        crossings++;
        const ceiling = 3.375 + .825 * Math.sqrt(Math.max(0, 1 - ((pixel.x - .005) / .72) ** 2));
        assert.ok(pixel.x > -.715 && pixel.x < .725 && pixel.y < ceiling && pixel.y > .025, `Frame collision: ${pixel.toArray()}`);
      }
      panelLocal.copy(pixel).sub(hingeOrigin).applyAxisAngle(THREE.Object3D.DEFAULT_UP, THREE.MathUtils.degToRad(100));
      assert.ok(!(panelLocal.x >= 0 && panelLocal.x <= 1.44 && panelLocal.y >= .025 && panelLocal.y <= 4.2 && panelLocal.z >= -.065 && panelLocal.z <= .001), 'Open panel collision');
    }
  }
  assert.ok(crossings > 1000);
  for (const x of [silhouette.left, silhouette.right]) {
    pixel.set(x, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, characterYaw);
    assert.ok(characterHome.z + pixel.z < -.101);
    assert.ok(characterStanding.z + pixel.z > .041);
  }
  assert.ok(source.includes('colorWrite: false, depthWrite: true, depthTest: true'));
  assert.ok(source.includes('depthTest: true, depthWrite: false'));
});

test('opacity follows depth from .42 to 1 before arrival', () => {
  let previous = 0;
  for (let i = 0; i <= 100; i++) {
    const opacity = sampleEncounter(i / 100, center);
    assert.ok(opacity >= previous && opacity >= .42 && opacity <= 1);
    assert.ok(Math.abs(center.y - .035) < 1e-8);
    previous = opacity;
  }
  assert.equal(sampleEncounter(0, center), .42);
  assert.equal(sampleEncounter(.9, center), 1);
});

test('shared labels synchronize character and panel through repeated open/close cycles', () => {
  const s = makeEncounter(THREE, gsap, sampleEncounter, characterHome, characterStanding);
  function checkSharedTweens(timeline, startLabel, endLabel) {
    const tweens = timeline.getChildren(false, true, false);
    const characterTween = tweens.find(t => 'progress' in t.vars);
    const panelTween = tweens.find(t => 'autoAlpha' in t.vars);
    for (const tween of [characterTween, panelTween]) {
      assert.ok(Math.abs(tween.startTime() - timeline.labels[startLabel]) < 1e-8);
      assert.ok(Math.abs(tween.endTime() - timeline.labels[endLabel]) < 1e-8);
    }
  }
  function checkMovingDoor(timeline) {
    // Sample the actual GSAP easing and door angle every 2ms. A horizontal
    // slice of the full sprite rectangle is conservative for the panel volume.
    for (let time = 0; time <= timeline.duration(); time += .002) {
      timeline.seek(time, false);
      for (let x = silhouette.left; x <= silhouette.right; x += .01) {
        pixel.set(x, 1, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, characterYaw).add(s.character.position);
        panelLocal.copy(pixel).sub(hingeOrigin).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -s.hinge.rotation.y);
        assert.ok(!(panelLocal.x >= 0 && panelLocal.x <= 1.44 && panelLocal.z >= -.065 && panelLocal.z <= .001), 'Moving panel collision at ' + time);
      }
    }
  }
  for (let cycle = 0; cycle < 3; cycle++) {
    s.toggleDoor(); const opening = s.timeline.pause();
    s.toggleDoor(); assert.equal(s.timeline, opening);
    assert.equal(opening.labels.openingStart, 0);
    checkSharedTweens(opening, 'encounterStart', 'encounterEnd');
    opening.seek(.59, false);
    assert.ok(s.character.position.distanceTo(characterHome) < 1e-6);
    assert.equal(s.introduction.autoAlpha, 0);
    opening.seek(.9, false);
    assert.ok(s.character.position.distanceTo(characterHome) > 0);
    assert.ok(s.introduction.autoAlpha > 0 && s.introduction.autoAlpha < 1);
    checkMovingDoor(opening);
    opening.seek(opening.duration(), false);
    assert.ok(s.character.position.distanceTo(characterStanding) < 1e-6);
    assert.equal(s.characterMaterial.opacity, 1);
    assert.equal(s.introduction.autoAlpha, 1);
    assert.equal(s.introduction.x, 0);
    assert.equal(s.busy, false);
    s.toggleDoor(); const closing = s.timeline.pause();
    s.toggleDoor(); assert.equal(s.timeline, closing);
    checkSharedTweens(closing, 'retreatStart', 'retreatEnd');
    closing.seek(.3, false);
    assert.ok(s.character.position.distanceTo(characterStanding) > 0);
    assert.ok(s.introduction.autoAlpha > 0 && s.introduction.autoAlpha < 1);
    checkMovingDoor(closing);
    closing.seek(closing.labels.retreatEnd, false);
    assert.ok(s.character.position.distanceTo(characterHome) < 1e-6);
    assert.equal(s.introduction.autoAlpha, 0);
    assert.notEqual(s.hinge.rotation.y, 0);
    closing.seek(closing.labels.doorClosed, false);
    assert.equal(s.characterMaterial.opacity, .42);
    assert.equal(s.introduction.x, 10);
    assert.equal(s.hinge.rotation.y, 0);
    assert.equal(s.busy, false);
  }
  gsap.ticker.sleep();
});

test('opening sound follows hinge start and closing sound is delayed 500ms without changing animation', () => {
  const s = makeEncounter(THREE, gsap, sampleEncounter, characterHome, characterStanding);
  s.toggleDoor(); const opening = s.timeline.pause(); s.toggleDoor();
  opening.seek(.1, false); assert.deepEqual(s.sounds, ['doorOpen']);
  opening.seek(2.2, false); s.toggleDoor(); const closing = s.timeline.pause(); s.toggleDoor();
  closing.seek(.59, false); assert.deepEqual(s.sounds, ['doorOpen']);
  closing.seek(1.09, false); assert.deepEqual(s.sounds, ['doorOpen']);
  closing.seek(1.11, false); assert.deepEqual(s.sounds, ['doorOpen', 'doorClose']);
  closing.seek(2.2, false); gsap.ticker.sleep();
});

test('single Bezier connects exported endpoints directly without a corrected landing', () => {
  assert.ok(entrancePath instanceof THREE.CubicBezierCurve3);
  assert.ok(entrancePath.getPointAt(0).distanceTo(characterHome) < 1e-10);
  assert.ok(entrancePath.getPointAt(1).distanceTo(characterStanding) < 1e-10);
  for (let t = 0; t <= 1; t += .001) {
    const tangent = entrancePath.getTangent(t);
    assert.ok(tangent.x > 0 && tangent.z > 0);
  }
});

test('actual camera sees continuous screen-right travel and complete final figure', () => {
  for (const [width, height] of [[1440, 900], [1920, 1080], [1280, 800], [390, 844], [768, 1024]]) {
    const desktop = width > 1100;
    const sceneHeight = desktop ? height : Math.min(.76 * height, .9 * width);
    const camera = new THREE.PerspectiveCamera(36, width / sceneHeight, .1, 50);
    const cameraCoordinates = cameraViews.encounter.position;
    camera.position.set(...cameraCoordinates); camera.lookAt(0, 2.16, 0); camera.updateMatrixWorld();
    let previous = -Infinity;
    for (let i = 0; i <= 200; i++) {
      entrancePath.getPointAt(i / 200, center).project(camera);
      assert.ok(center.x > previous); previous = center.x;
    }
    let rightEdge = 0;
    for (const x of [silhouette.left, silhouette.right]) for (const y of [0, 4]) {
      pixel.set(x, y, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, characterYaw).add(characterStanding).project(camera);
      const screenX = (pixel.x + 1) * width / 2 - (desktop ? .18 : .1) * width;
      assert.ok(screenX > 0 && screenX < width);
      assert.ok(pixel.y > -1 && pixel.y < 1);
      rightEdge = Math.max(rightEdge, screenX);
    }
    if (desktop) assert.ok(Math.max(width * .55, rightEdge + 28) - rightEdge >= 28);
  }
});

test('resting silhouette overlaps the right frame in screen space while remaining in front', () => {
  const camera = new THREE.PerspectiveCamera(36, 1.6, .1, 50);
  camera.position.set(...cameraViews.encounter.position);
  camera.lookAt(0, 2.16, 0); camera.updateMatrixWorld();
  const coat = new THREE.Vector3(silhouette.left, .85, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, characterYaw).add(characterStanding);
  assert.ok(coat.z > .041);
  const jamb = new THREE.Vector3(.8075, coat.y, .041).project(camera);
  coat.project(camera);
  assert.ok(coat.x < jamb.x, 'Left silhouette should cross the projected right jamb');
});
