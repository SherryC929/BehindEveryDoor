import * as THREE from 'three';
import { readUiTokens, panelPlacement } from './responsive-ui.js';
import { audioManager, DOOR_CLOSE_SOUND_DELAY } from './audio-manager.js';
import { setupSoundscapeControl } from './soundscape-control.js';
import { sceneResources, prepareScene, installSceneCleanup } from './scene-resources.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import gsap from 'gsap';
import { occupations } from './data/occupations.js';
import { interactions } from './services/interaction-service.js';
import { createNoteAsset } from './note-texture.js';
import { resolveOccupation } from './data/occupation-config.js';
import { createDoorGeometry, createCharacterEncounter, traceFrameShape } from './occupation-geometry.js';
const occupationId = resolveOccupation(location.search);
const occupation = occupations[occupationId];
const cameraViews = occupation.cameras;
const { characterHome, characterStanding, characterYaw, sampleEncounter } = createCharacterEncounter(occupation.character);
const { doorImage: doorUrl, characterImage: lamplighterUrl, profileImage: profileUrl, archiveImage: archiveUrl } = occupations[occupationId];

import './style.css';
import { setupPanelEffects } from './panel-effects.js';
import { setupPanelPagination } from './panel-pagination.js';


import { setupReflectionMode } from './reflection-mode.js';
import { setupStickers } from './stickers.js';
import { setupNotes } from './notes.js';
import { setupNoteReader } from './note-reader.js';
import { setupQuestions } from './questions.js';
import { setupScrapbook } from './scrapbook.js';
import { stickerAssets } from './data/sticker-assets.js';
import { suspendScrapbookScene } from './scrapbook-session.js';

await interactions.init();
const storageStatus = document.createElement('p');
storageStatus.className = 'storage-status'; storageStatus.setAttribute('role', 'status');
document.body.append(storageStatus);
function showStorageStatus() {
  storageStatus.hidden = !interactions.error;
  storageStatus.textContent = interactions.error ? 'Changes could not be saved on this device. Keep this page open; Undo is paused until saving is available.' : '';
}
interactions.subscribe(showStorageStatus); showStorageStatus();
if (import.meta.env.DEV) window.behindEveryDoorData = { export: interactions.exportData, service: interactions, occupations };

const container = document.querySelector('#scene');
const button = document.querySelector('#toggle');
const introduction = document.querySelector('#introduction');
setupPanelEffects(introduction);
document.querySelector('#exhibit-avatar').fetchPriority = 'low';
document.querySelector('#character-title').textContent = occupation.title;
setupPanelPagination(introduction, occupation.pages, archiveUrl);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(cameraViews.encounter.fov, innerWidth / innerHeight, 0.1, 50);
camera.position.fromArray(cameraViews.encounter.position);
camera.zoom = cameraViews.encounter.zoom;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.fromArray(cameraViews.encounter.target);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 6.8;
controls.maxDistance = 11;
controls.minAzimuthAngle = -0.42;
controls.maxAzimuthAngle = 0.55;
controls.minPolarAngle = Math.PI / 2 - 0.22;
controls.maxPolarAngle = Math.PI / 2 + 0.1;
scene.add(new THREE.HemisphereLight(0xffffff, 0x7a9d8a, 2));
const light = new THREE.DirectionalLight(0xfff4dc, 2.2);
light.position.set(-3, 7, 5);
scene.add(light);

const { panelShape, outerShape, hingeX, width: doorWidth, opening, mapImageUVs } = createDoorGeometry(occupation.door);
const edgeMaterial = new THREE.MeshStandardMaterial({ color: occupation.door.color, roughness: 0.65 });

// Local x=0 is the left vertical hinge axis. Translating the geometry, rather
// than centering the pivot, keeps every point on that edge fixed during rotation.
const hinge = new THREE.Group();
hinge.position.set(hingeX, 0, 0.04);
scene.add(hinge);
let panel;
let isOpen = false;
let animating = false;
let hovered = false;
let character;
let assetError = false;
let encounterTimeline;
const entrance = { progress: 0 };
let characterMaterial;
let characterBounds;
function updateEncounter() {
  characterMaterial.opacity = sampleEncounter(entrance.progress, character.position);
}

function updateReadyState() {
  button.disabled = !panel || !character || assetError;
  if (!button.disabled) button.textContent = 'Click the door to open';
}

function showAssetError(message) {
  assetError = true;
  button.disabled = true;
  button.textContent = message;
  console.error(message);
}

const characterReady = sceneResources.texture(lamplighterUrl).then(texture => {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // Inspect alpha, not a guessed background color. Keep the entire illustration;
  // these bounds only measure its size and locate the feet within transparent padding.
  const canvas = document.createElement('canvas');
  canvas.width = texture.image.width;
  canvas.height = texture.image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(texture.image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let transparentPixels = 0;
  let top = canvas.height;
  let bottom = -1;
  let left = canvas.width;
  let right = -1;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 0) transparentPixels++;
    if (data[i] > 8) {
      const y = Math.floor((i - 3) / 4 / canvas.width);
      const x = ((i - 3) / 4) % canvas.width;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  if (!transparentPixels || bottom < top) {
    texture.dispose();
    throw new Error('The character needs a visible figure with a transparent background.');
  }
  const height = occupation.character.height * canvas.height / (bottom - top + 1);
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, side: THREE.DoubleSide,
    depthTest: true, depthWrite: false, alphaTest: 0.005, toneMapped: false, opacity: 0.42,
  });
  characterMaterial = material;
  const figure = new THREE.Mesh(new THREE.PlaneGeometry(height * canvas.width / canvas.height, height), material);
  figure.userData.alphaAt = uv => {
    if (!uv) return 1;
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(uv.x * canvas.width)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor((1 - uv.y) * canvas.height)));
    return data[(y * canvas.width + x) * 4 + 3] / 255;
  };
  figure.position.x = occupation.character.centerAlpha ? (0.5 - (left + right) / 2 / canvas.width) * height * canvas.width / canvas.height : 0;
  figure.position.y = (bottom / canvas.height - 0.5) * height;
  character = new THREE.Group();
  character.add(figure);
  character.rotation.y = characterYaw;
  character.position.copy(characterHome);
  characterBounds = {
    left: (left / canvas.width - 0.5) * height * canvas.width / canvas.height + figure.position.x,
    right: (right / canvas.width - 0.5) * height * canvas.width / canvas.height + figure.position.x,
    height: occupation.character.height,
  };
  scene.add(character);
  updateEncounter();
  updateReadyState();
});

const portalMaterial = new THREE.ShaderMaterial({
  uniforms: { strength: { value: 0.65 } },
  vertexShader: `varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `varying vec2 p; uniform float strength; void main(){ float glow=exp(-length((p-vec2(0.,2.2))*vec2(1.1,.45))); vec3 col=mix(vec3(.70,.86,.83),vec3(1.,.97,.82),glow*strength); gl_FragColor=vec4(col,1.); }`,
  side: THREE.DoubleSide,
});
const portal = new THREE.Mesh(new THREE.ShapeGeometry(panelShape, 64), portalMaterial);
// Move the luminous interior behind the visitor, so it cannot cover the figure.
portal.position.z = -1.2;
portal.scale.set(1.6, 1.6, 1);
scene.add(portal);

// A real depth-only interior wall, with the same arched hole as the frame.
// It writes depth BEFORE the opaque scene, but no color. Unlike an invisible
// collision box, it actually occludes the visitor and backlight outside the hole.
// Its plane sits just behind the frame's back face (-.10), so the frame remains
// visible. Once the figure crosses forward, ordinary depth testing reveals it.
const interiorWall = new THREE.Shape();
interiorWall.moveTo(-20, -20);
interiorWall.lineTo(20, -20);
interiorWall.lineTo(20, 20);
interiorWall.lineTo(-20, 20);
interiorWall.closePath();
interiorWall.holes.push(opening());
const doorwayOccluder = new THREE.Mesh(
  new THREE.ShapeGeometry(interiorWall, 64),
  new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: true, side: THREE.DoubleSide }),
);
doorwayOccluder.position.z = -0.101;
doorwayOccluder.renderOrder = -1;
scene.add(doorwayOccluder);

// A soft ground contact shadow, generated without another asset or dependency.
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 128;
const ctx = shadowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
gradient.addColorStop(0, 'rgba(67,97,79,0.25)');
gradient.addColorStop(1, 'rgba(67,97,79,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 128, 128);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -0.015;
shadow.userData.ignorePlacement = true;
scene.add(shadow);

const doorReady = sceneResources.texture(doorUrl).then(texture => {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const artwork = new THREE.MeshBasicMaterial({ map: texture, ...(occupation.door.traceAlpha ? { transparent: true, alphaTest: .05, depthWrite: true } : {}) });
  let frameShape = outerShape;
  if (occupation.door.traceAlpha) {
    const canvas = document.createElement('canvas'); canvas.width = texture.image.width; canvas.height = texture.image.height;
    const context = canvas.getContext('2d'); context.drawImage(texture.image, 0, 0);
    frameShape = traceFrameShape(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, occupation.door);
  }
  // Extrusions supply mint edges/back; image-mapped caps sit only on the front.
  const frameBody = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.14, bevelEnabled: false, curveSegments: 64 }), edgeMaterial);
  frameBody.position.z = -0.1;
  scene.add(frameBody);
  const frameGeometry = new THREE.ShapeGeometry(frameShape, 64);
  mapImageUVs(frameGeometry, texture.image);
  const frameFace = new THREE.Mesh(frameGeometry, artwork);
  frameFace.position.z = 0.041;
  scene.add(frameFace);

  const bodyGeometry = new THREE.ExtrudeGeometry(panelShape, { depth: 0.065, bevelEnabled: false, curveSegments: 64 });
  bodyGeometry.translate(-hingeX, 0, -0.065);
  const body = new THREE.Mesh(bodyGeometry, edgeMaterial);
  hinge.add(body);
  const faceGeometry = new THREE.ShapeGeometry(panelShape, 64);
  mapImageUVs(faceGeometry, texture.image);
  faceGeometry.translate(-hingeX, 0, 0.001);
  panel = new THREE.Mesh(faceGeometry, artwork);
  hinge.add(panel);
  updateReadyState();
}, undefined, () => {
  button.textContent = 'Artwork could not load — refresh to retry';
});

function toggleDoor() {
  if (!panel || !character || assetError || animating || reflection.active) return;
  animating = true;
  isOpen = !isOpen;
  button.disabled = true;
  button.textContent = isOpen ? 'A visitor is arriving…' : 'Until the next encounter…';
  encounterTimeline = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    onComplete() {
      animating = false;
      button.disabled = false;
      button.textContent = isOpen ? 'Click the door to close' : 'Click the door to open';
      reflection.setReady(isOpen);
      if (isOpen) interactions.visit(occupationId);
    },
  });
  if (isOpen) {
    encounterTimeline
      .addLabel('openingStart', 0)
      .addLabel('encounterStart', 0.6)
      .addLabel('encounterEnd', 2.2)
      .to(hinge.rotation, { y: -THREE.MathUtils.degToRad(100), duration: 1.3, onStart: () => audioManager.openEncounter(occupation) }, 'openingStart')
      .to(portalMaterial.uniforms.strength, { value: 1.3, duration: 1.3 }, 'openingStart')
      // Both tweens share their start, duration and easing. The moving-panel
      // clearance test covers the overlap, not just the fully open door.
      .call(() => introduction.setAttribute('aria-hidden', 'false'), [], 'encounterStart')
      .to(entrance, { progress: 1, duration: 1.6, ease: 'sine.inOut', onUpdate: updateEncounter }, 'encounterStart')
      .fromTo(introduction, { autoAlpha: 0, x: 10 }, { autoAlpha: 1, x: 0, duration: 1.6, ease: 'sine.inOut' }, 'encounterStart');
  } else {
    audioManager.beginClosing();
    reflection.setReady(false);
    introduction.setAttribute('aria-hidden', 'true');
    encounterTimeline
      .addLabel('retreatStart', 0)
      .addLabel('retreatEnd', 1.6)
      .addLabel('doorClosingStart', 0.6)
      .addLabel('doorClosed', 2.2)
      .to(entrance, { progress: 0, duration: 1.6, ease: 'sine.inOut', onUpdate: updateEncounter }, 'retreatStart')
      .to(introduction, { autoAlpha: 0, x: 10, duration: 1.6, ease: 'sine.inOut' }, 'retreatStart')
      .to(hinge.rotation, { y: 0, duration: 1.6 }, 'doorClosingStart')
      .call(() => audioManager.closeDoorSound(), [], `doorClosingStart+=${DOOR_CLOSE_SOUND_DELAY}`)
      .to(portalMaterial.uniforms.strength, { value: 0.65, duration: 1.6 }, 'doorClosingStart');
  }
}
button.addEventListener('click', toggleDoor);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function hitsDoor(event) {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  return panel && raycaster.intersectObjects(hinge.children, false).length > 0;
}
let press;
renderer.domElement.addEventListener('pointerdown', event => {
  if (event.button === 0) press = { x: event.clientX, y: event.clientY, hit: hitsDoor(event) };
});
renderer.domElement.addEventListener('pointerup', event => {
  if (press?.hit && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 5 && hitsDoor(event)) toggleDoor();
  press = null;
});
renderer.domElement.addEventListener('pointercancel', () => { press = null; });
function setHover(next) {
  if (next === hovered) return;
  hovered = next;
  renderer.domElement.style.cursor = next ? 'pointer' : 'grab';
  gsap.to(edgeMaterial.emissive, { r: next ? 0.035 : 0, g: next ? 0.065 : 0, b: next ? 0.045 : 0, duration: 0.25, overwrite: true });
}
renderer.domElement.addEventListener('pointermove', event => setHover(!reflection.active && Boolean(hitsDoor(event))));
renderer.domElement.addEventListener('pointerleave', () => { setHover(false); press = null; });
function resizeScene() {
  // Reserve real layout space for the editorial panel without moving the camera.
  const { width, height } = container.getBoundingClientRect();
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height);
}
window.addEventListener('resize', resizeScene);
resizeScene();
const projectedCorner = new THREE.Vector3();
let previousLayout = '';
function placeIntroduction() {
  if (innerWidth <= 1100) { document.body.classList.remove('panel-below'); previousLayout = ''; return; }
  if (!characterBounds || (reflection.active && previousLayout.startsWith(`${innerWidth},${innerHeight},`))) return;
  const layoutKey = `${innerWidth},${innerHeight},${camera.position.toArray()},${camera.quaternion.toArray()}`;
  if (layoutKey === previousLayout) return;
  previousLayout = layoutKey;
  // Measure the final full silhouette, rather than the PNG's transparent border.
  // Orbit changes may need a little more breathing room; never move the camera.
  camera.updateMatrixWorld();
  const rect = renderer.domElement.getBoundingClientRect();
  let rightEdge = -Infinity;
  for (const x of [characterBounds.left, characterBounds.right]) {
    for (const y of [0, characterBounds.height]) {
      projectedCorner.set(x, y, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, reflection.active ? character.rotation.y : characterYaw).add(reflection.active ? character.position : characterStanding).project(camera);
      rightEdge = Math.max(rightEdge, rect.left + (projectedCorner.x + 1) * rect.width / 2);
    }
  }
  const { left, width, below } = panelPlacement(innerWidth, rightEdge, readUiTokens());
  document.body.classList.toggle('panel-below', below);
  introduction.style.setProperty('--panel-left', `${left}px`);
  introduction.style.setProperty('--panel-width', `${width}px`);
}
let stickers, notes, reader, questions;
setupSoundscapeControl({ button: document.querySelector('#soundscape'), manager: audioManager, occupation,
  canUse: () => isOpen && !animating && !reader?.active });
let decorationsReady = false;
function updateReadHint() {
  document.querySelector('#note-read-hint').hidden = !reflection.canRead || !stickers?.history.records.some(record => record.type === 'note');
}
function refreshDecorations() { stickers?.refresh(); notes?.refresh(); updateReadHint(); }
const reflection = setupReflectionMode({ presets: cameraViews, encounterYaw: characterYaw, camera, controls, panel: introduction, getCharacter: () => character, canEnter: () => isOpen && !animating && !reader?.active,
  onStateChange: () => { previousLayout = ''; if (isOpen && !animating) stickers?.load(); stickers?.cancel(); notes?.cancel(); refreshDecorations(); },
  beforeSwitch: () => { if (reader?.active) reader.closeImmediately(); },
  onModeChange: (mode, phase) => { if (phase === 'leaving') questions?.leave(); else if (mode === 'questions') questions?.enter(); },
});
stickers = setupStickers({ deferLoading: true, doorWidth, shape: panelShape, hinge, hingeX: hingeX, scene, camera, canvas: renderer.domElement,
  persistence: { save: record => interactions.savePlacement(occupationId, record), remove: id => interactions.removeInteraction(occupationId, id) },
  canStart: () => decorationsReady && reflection.canPlace && isOpen && !animating && !reader?.active && !notes?.drag.active, onChange: updateReadHint });
notes = setupNotes({ makeAsset: (text, color) => createNoteAsset(text, color, doorWidth), surface: stickers.surface, history: stickers.history,
  draft: interactions.getOccupationInteractions(occupationId).noteDraft, saveDraft: draft => interactions.saveDraft(occupationId, draft),
  canInteract: () => decorationsReady && reflection.canWrite && !reader?.active && !stickers.drag.active, onChange: refreshDecorations });
reader = setupNoteReader({ camera, canvas: renderer.domElement, surface: stickers.surface, history: stickers.history,
  canRead: () => reflection.canRead && !stickers.drag.active && !notes.drag.active && performance.now() - Math.max(stickers.drag.endedAt, notes.drag.endedAt) > 250,
  lock(value) { if (value) { stickers.cancel(); notes.cancel(); } reflection.setLocked(value); refreshDecorations(); },
});
questions = setupQuestions({ occupation: occupationId, dialogue: occupation.dialogue, headAnchor: occupation.character.head, camera, canvas: renderer.domElement, getCharacter: () => character, canAsk: () => reflection.canAsk, onAsk: entry => interactions.ask(occupationId, entry) });
stickers.ready.then(() => {
  const saved = [...interactions.getPlacedStickers(occupationId), ...interactions.getPlacedNotes(occupationId)].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  for (const record of saved) {
    const asset = record.type === 'note' ? createNoteAsset(record.text, record.color) : stickers.assets.get(record.assetId);
    if (asset?.texture) stickers.history.restore(record, asset);
    else console.warn('Saved decoration asset unavailable:', record.assetId);
  }
  decorationsReady = true;
  refreshDecorations();
});
const scrapbook = setupScrapbook({ service: interactions, occupations, assets: stickerAssets,
  suspend() {
    audioManager.stopEncounter();
    // Pause, rather than reset, all existing GSAP playheads. The book uses its
    // own short native opacity transition, independent of the scene timeline.
    return suspendScrapbookScene(controls, gsap.globalTimeline, () => { stickers.cancel(); notes.cancel(); });
  },
});
renderer.setAnimationLoop(() => { if (!scrapbook.active) { if (reflection.controlsMayUpdate) controls.update(); placeIntroduction(); questions.layout(); } renderer.render(scene, camera); });

export const sceneReady = prepareScene([doorReady, characterReady], () => {
  if (!panel || !character) throw new Error('Core scene is incomplete');
  hinge.rotation.y = 0; entrance.progress = 0; isOpen = false;
  updateEncounter(); controls.update(); scene.updateMatrixWorld(true); camera.updateMatrixWorld();
}, () => renderer.compileAsync(scene, camera), () => renderer.render(scene, camera));
sceneReady.then(() => { document.querySelector('#exhibit-avatar').src = profileUrl; }, () => {});
installSceneCleanup(renderer, scene, controls);

// Start non-core decoration work only after the first scene reveal.
export function loadExtras() { stickers.load(); }
