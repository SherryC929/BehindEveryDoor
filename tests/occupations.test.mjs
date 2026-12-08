import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import gsap from 'gsap';
import { occupationConfig, resolveOccupation } from '../src/data/occupation-config.js';
import { createDoorGeometry, createCharacterEncounter } from '../src/occupation-geometry.js';
import { fitsSurface } from '../src/door-placement.js';
import { characterHome, characterStanding, entrancePath } from '../src/encounter-path.js';

test('query routing, exact-case assets, page and dialogue configuration', () => {
  for (const id of ['lamplighter', 'foley-artist', 'perfumer']) {
    assert.equal(resolveOccupation(`?occupation=${id}`), id);
    const config = occupationConfig[id];
    for (const file of ['character', 'profile', 'door', 'archive1', 'archive2']) assert.ok(fs.existsSync(`assets/${config.folder}/${file}.png`));
    assert.equal(config.pages.length, 3); assert.equal(config.dialogue.questions.length, 6);
    if (id !== 'lamplighter') {
      assert.ok(config.pages.every(page => page.paragraph.includes('Temporary')));
      assert.ok(config.dialogue.questions.every(item => item.answer.includes('temporary')));
    }
  }
  for (const id of ['aquarist', 'beekeeper', 'piano-tuner', 'unknown', '__proto__', '']) assert.equal(resolveOccupation(`?occupation=${id}`), 'lamplighter');
});
test('door heights and mapped pixel proportions match; Lambert path remains identical', () => {
  for (const id of ['lamplighter', 'foley-artist', 'perfumer']) {
    const config = occupationConfig[id], door = createDoorGeometry(config.door);
    const geo = new THREE.ShapeGeometry(door.outerShape, 64); geo.computeBoundingBox();
    assert.ok(Math.abs(geo.boundingBox.max.y - geo.boundingBox.min.y - 4.295) < 1e-5);
    const boundary = door.panelShape.getPoints(128);
    assert.ok(fitsSurface(boundary, { x: 0, y: 2 }, .4, .4));
    assert.equal(fitsSurface(boundary, { x: 0, y: 4.25 }, .4, .4), false);
    geo.dispose();
  }
  const encounter = createCharacterEncounter(occupationConfig.lamplighter.character);
  assert.ok(encounter.characterHome.equals(characterHome)); assert.ok(encounter.characterStanding.equals(characterStanding));
  for (let i = 0; i <= 100; i++) assert.ok(encounter.path.getPointAt(i / 100).distanceTo(entrancePath.getPointAt(i / 100)) < 1e-10);
});
test('new full-alpha rectangles clear the frame and moving panel on opening and retreat', () => {
  const bounds = { 'foley-artist': [665, 1525], perfumer: [626, 1509] };
  for (const [id, [pixelsWide, pixelsHigh]] of Object.entries(bounds)) {
    const config = occupationConfig[id], door = createDoorGeometry(config.door), encounter = createCharacterEncounter(config.character);
    const half = config.character.height * pixelsWide / pixelsHigh / 2;
    const boundary = door.panelShape.getPoints(128);
    for (const closing of [false, true]) for (let t = 0; t <= 2.2; t += .005) {
      const p = closing ? 1 - gsap.parseEase('sine.inOut')(Math.min(1, t / 1.6)) : gsap.parseEase('sine.inOut')(Math.max(0, Math.min(1, (t - .6) / 1.6)));
      const doorProgress = closing ? 1 - gsap.parseEase('power2.inOut')(Math.max(0, Math.min(1, (t - .6) / 1.6))) : gsap.parseEase('power2.inOut')(Math.min(1, t / 1.3));
      const rotation = -100 * Math.PI / 180 * doorProgress, center = encounter.path.getPointAt(p);
      if (center.z >= -.1 && center.z <= .041) assert.ok(fitsSurface(boundary, { x: center.x, y: center.y + config.character.height / 2 }, half * 2, config.character.height), `${id}: frame at ${t}, x=${center.x}`);
      for (let x = -half; x <= half; x += .015) {
        const local = new THREE.Vector3(x + center.x - door.hingeX, 1, center.z - .04).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -rotation);
        assert.ok(!(local.x >= 0 && local.x <= door.width && local.z >= -.065 && local.z <= .001), `${id}: moving panel at ${t} closing=${closing} center=${center.toArray()} local=${local.toArray()}`);
      }
    }
  }
});
