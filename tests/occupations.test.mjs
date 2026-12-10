import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import gsap from 'gsap';
import { occupationConfig, resolveOccupation } from '../src/data/occupation-config.js';
import { createDoorGeometry, createCharacterEncounter, traceFrameShape } from '../src/occupation-geometry.js';
import { fitsSurface } from '../src/door-placement.js';
import { characterHome, characterStanding, entrancePath } from '../src/encounter-path.js';

test('query routing, exact-case assets, page and dialogue configuration', () => {
  for (const id of Object.keys(occupationConfig)) {
    assert.equal(resolveOccupation(`?occupation=${id}`), id);
    const config = occupationConfig[id];
    for (const file of ['character', 'profile', 'door', 'archive1', 'archive2']) assert.ok(fs.existsSync(`assets/${config.folder}/${file}.png`));
    assert.equal(config.pages.length, 3); assert.equal(config.dialogue.questions.length, 6);
    if (['foley-artist', 'perfumer'].includes(id)) {
      assert.doesNotMatch(JSON.stringify([config.pages, config.dialogue]), /temporary|test question|test answer/i);
      assert.deepEqual(config.pages.map(page => page.heading), ['The Occupation', 'The Person Behind It', 'The Reality']);
      assert.deepEqual(config.pages.map(page => Boolean(page.photo)), [true, true, false]);
      assert.ok(config.pages.every(page => page.sources.length === 1 && new URL(page.sources[0].href).protocol === 'https:'));
      assert.deepEqual(config.pages[2].groups.map(group => [group.heading, group.tone]), [['The Rewards', 'rewards'], ['The Challenges', 'challenges']]);
      assert.equal(config.pages[2].detail.title, id === 'foley-artist' ? '300–400' : '500');
      assert.equal(new Set(config.dialogue.questions.map(item => item.id)).size, 6);
      assert.ok(config.dialogue.questions.every(item => item.id.startsWith(`${id}-`) && !item.id.startsWith('test-')));
      assert.equal(config.dialogue.disclaimer, occupationConfig.lamplighter.dialogue.disclaimer);
    }
    if (['beekeeper', 'piano-tuner', 'aquarist'].includes(id)) {
      assert.doesNotMatch(JSON.stringify([config.pages, config.dialogue]), /temporary|placeholder|preview|test question|test response/i);
      assert.deepEqual(config.pages.map(page => page.heading), ['The Occupation', 'The Person Behind It', 'The Reality']);
      assert.deepEqual(config.pages.map(page => Boolean(page.photo)), [true, true, false]);
      assert.ok(config.pages.every(page => page.sources.length === 1 && new URL(page.sources[0].href).protocol === 'https:'));
      assert.deepEqual(config.pages[2].groups.map(group => [group.heading, group.tone]), [['The Rewards', 'rewards'], ['The Challenges', 'challenges']]);
      assert.equal(config.pages[2].detail.title, id === 'beekeeper' ? '1/12' : '12,000');
      assert.equal(new Set(config.dialogue.questions.map(item => item.id)).size, 6);
      assert.ok(config.dialogue.questions.every(entry => entry.id.startsWith(`${id}-`) && !entry.id.startsWith(`${id}-preview-`)));
      assert.equal(config.dialogue.disclaimer, occupationConfig.lamplighter.dialogue.disclaimer);
    }
  }
  for (const id of ['unknown', '__proto__', '']) assert.equal(resolveOccupation(`?occupation=${id}`), 'lamplighter');
});
test('door heights and mapped pixel proportions match; Lambert path remains identical', () => {
  for (const id of Object.keys(occupationConfig)) {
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
  const bounds = { 'foley-artist': [665, 1525], perfumer: [626, 1509], beekeeper: [611, 1538], 'piano-tuner': [644, 1679], aquarist: [767, 1568] };
  for (const [id, [pixelsWide, pixelsHigh]] of Object.entries(bounds)) {
    const config = occupationConfig[id], door = createDoorGeometry(config.door), encounter = createCharacterEncounter(config.character);
    const half = config.character.height * pixelsWide / pixelsHigh / 2;
    const boundary = door.panelShape.getPoints(128);
    for (const closing of [false, true]) for (let t = 0; t <= 2.2; t += .005) {
      const p = closing ? 1 - gsap.parseEase('sine.inOut')(Math.min(1, t / 1.6)) : gsap.parseEase('sine.inOut')(Math.max(0, Math.min(1, (t - .6) / 1.6)));
      const doorProgress = closing ? 1 - gsap.parseEase('power2.inOut')(Math.max(0, Math.min(1, (t - .6) / 1.6))) : gsap.parseEase('power2.inOut')(Math.min(1, t / 1.3));
      const rotation = -100 * Math.PI / 180 * doorProgress, center = encounter.path.getPointAt(p);
      for (let x = -half; x <= half; x += .015) {
        const world = new THREE.Vector3(x, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, config.character.yaw).add(center);
        if (world.z >= -.1 && world.z <= .041) assert.ok(fitsSurface(boundary, { x: world.x, y: center.y + config.character.height / 2 }, .001, config.character.height), `${id}: frame at ${t}, x=${world.x}`);
        const local = world.clone().sub(new THREE.Vector3(door.hingeX, 0, .04)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -rotation);
        assert.ok(!(local.x >= 0 && local.x <= door.width && local.z >= -.065 && local.z <= .001), `${id}: moving panel at ${t} closing=${closing} center=${center.toArray()} local=${local.toArray()}`);
      }
    }
  }
});

test('alpha-traced cornice retains narrow columns, inner opening and source UV coordinates', () => {
  const width = 100, height = 160, data = new Uint8Array(width * height * 4);
  for (let y = 10; y <= 150; y++) for (let x = y < 25 ? 5 : 15; x <= (y < 25 ? 95 : 85); x++) data[(y * width + x) * 4 + 3] = 255;
  const config = { kind: 'rectangle', center: 50, bottom: 150, scale: .02, outer: [5,95,10,10,150], inner: [25,75,35,35,145] };
  const shape = traceFrameShape(data, width, height, config), points = shape.getPoints();
  assert.ok(points.some(p => Math.abs(p.x + .9) < 1e-8));
  assert.ok(points.some(p => Math.abs(p.x + .7) < 1e-8 && p.y < 2.5));
  assert.equal(shape.holes.length, 1);
  const geometry = new THREE.ShapeGeometry(shape); createDoorGeometry(config).mapImageUVs(geometry, { width, height });
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    assert.ok(Math.abs(geometry.attributes.uv.getX(i) - (geometry.attributes.position.getX(i) / .02 + 50) / width) < 1e-6);
  }
  geometry.dispose();
});
