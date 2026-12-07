import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import gsap from 'gsap';
import { setupReflectionMode } from '../src/reflection-mode.js';
import { cameraViews } from '../src/camera-views.js';
import { characterStanding, characterYaw } from '../src/encounter-path.js';

class Element extends EventTarget {
  constructor() { super(); this.dataset = {}; this.attributes = {}; this.children = []; this.opacity = 1; this.autoAlpha = 0; this.style = { setProperty() {} }; }
  setAttribute(key, value) { this.attributes[key] = value; }
  getAttribute(key) { return this.attributes[key]; }
  append(child) { this.children.push(child); }
  focus() {}
  querySelector(selector) { return this.map?.[selector]; }
  querySelectorAll() { return this.children; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
}

test('mode guards, camera locking, direct panel switching and Back preserve encounter content', () => {
  const original = globalThis.document;
  const nav = new Element(), encounter = new Element(), stickers = new Element(), notes = new Element();
  const buttons = ['stickers', 'notes', 'questions', 'encounter'].map(mode => { const node = new Element(); node.dataset.mode = mode; return node; });
  nav.children = buttons; nav.map = { '[data-mode="encounter"]': buttons[3] };
  const grid = new Element(), textarea = new Element(); textarea.value = '';
  stickers.map = { '.sticker-grid': grid, h2: new Element() };
  notes.map = Object.fromEntries(['#note-question', '#another-question', '#note-count', '.note-paper', 'h2'].map(key => [key, new Element()]));
  notes.map.textarea = textarea;
  const paper = new Element(); paper.dataset.paper = '#e3dcf0'; notes.children = [paper];
  const panel = new Element(); panel.map = { '.encounter-view': encounter, '.stickers-view': stickers, '.notes-view': notes, '.panel-surface': new Element() };
  const questions = new Element(); questions.map = { button: new Element() };
  encounter.page = 2; // Content is retained, never remounted or reset by modes.
  const footer = new Element(); footer.map = { p: new Element() };
  const elements = { '#reflection-tools': nav, footer, '#toggle': new Element(), '#reflection-hint': new Element(), '#questions-view': questions };
  globalThis.document = { querySelector: key => elements[key], createElement: () => new Element(), body: { classList: { toggle() {}, remove() {} } } };
  try {
    const camera = new THREE.PerspectiveCamera(36, 1.6, .1, 50);
    camera.position.set(-2, 2.9, 8);
    const controls = { target: new THREE.Vector3(...cameraViews.encounter.target), enabled: true, enableDamping: true, minAzimuthAngle: -.42, maxAzimuthAngle: .55, update() { camera.position.x += .01; } };
    const character = new THREE.Group(); character.position.copy(characterStanding); character.rotation.y = characterYaw;
    const controller = setupReflectionMode({ camera, controls, panel, getCharacter: () => character, canEnter: () => true });
    assert.equal(buttons[0].disabled, true);
    controller.setReady(true);
    const start = camera.position.clone();
    buttons[0].click();
    const timeline = gsap.globalTimeline.getChildren(false, false, true).at(-1).pause();
    assert.ok(camera.position.distanceTo(start) < 1e-8, 'No jump from damping drain');
    assert.equal(controller.controlsMayUpdate, false);
    buttons[1].click(); assert.equal(buttons[0].getAttribute('aria-pressed'), 'true');
    timeline.totalProgress(1, false);
    assert.equal(controls.enabled, false);
    assert.equal(stickers.inert, false);
    assert.equal(controller.active, true);
    const resting = camera.position.clone(), yaw = character.rotation.y;
    buttons[1].click();
    gsap.globalTimeline.getChildren(false, false, true).at(-1).pause().totalProgress(1, false);
    assert.ok(camera.position.equals(resting)); assert.equal(character.rotation.y, yaw);
    assert.equal(notes.inert, false);
    assert.equal(controller.canWrite, true);
    controller.setLocked(true);
    assert.equal(controller.canRead, false);
    assert.equal(controller.canWrite, false);
    buttons[3].click(); assert.equal(controller.active, true);
    controller.setLocked(false);
    // Questions has its own preset, locks placement/reading, and does not reset content.
    buttons[2].click();
    gsap.globalTimeline.getChildren(false, false, true).at(-1).pause().totalProgress(1, false);
    assert.equal(controller.canAsk, true); assert.equal(controller.canRead, false);
    assert.equal(controller.canWrite, false); assert.equal(panel.inert, true);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.conversation.position)) < 1e-6);
    buttons[0].click();
    gsap.globalTimeline.getChildren(false, false, true).at(-1).pause().totalProgress(1, false);
    assert.equal(controller.canPlace, true); assert.equal(panel.inert, false);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.reflection.position)) < 1e-6);
    buttons[3].click();
    gsap.globalTimeline.getChildren(false, false, true).at(-1).pause().totalProgress(1, false);
    assert.equal(controller.active, false); assert.equal(controls.enabled, true);
    assert.equal(encounter.page, 2); assert.equal(encounter.inert, false);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.encounter.position)) < 1e-6);
    assert.ok(Math.abs(character.rotation.y - characterYaw) < 1e-6);
    controller.setReady(false); assert.equal(nav.inert, true);
  } finally { gsap.globalTimeline.clear(); gsap.ticker.sleep(); globalThis.document = original; }
});
