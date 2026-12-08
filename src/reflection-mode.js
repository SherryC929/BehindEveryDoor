import gsap from 'gsap';
import * as THREE from 'three';
import { cameraViews, cameraRoute, facingYaw } from './camera-views.js';
import { characterYaw } from './encounter-path.js';

export function setupReflectionMode({ camera, controls, panel, getCharacter, canEnter, onStateChange = () => {}, onModeChange = () => {}, beforeSwitch = () => {}, presets = cameraViews, encounterYaw = characterYaw }) {
  const nav = document.querySelector('#reflection-tools');
  const back = nav.querySelector('[data-mode="encounter"]');
  const buttons = [...nav.querySelectorAll('[data-mode]')];
  const encounter = panel.querySelector('.encounter-view');
  const stickers = panel.querySelector('.stickers-view');
  const notes = panel.querySelector('.notes-view');
  const questions = document.querySelector('#questions-view');
  const surface = panel.querySelector('.panel-surface');
  const views = { encounter, stickers, notes, questions };
  const viewKey = value => value === 'encounter' ? 'encounter' : value === 'questions' ? 'conversation' : 'reflection';
  const footer = document.querySelector('footer');
  const toggle = document.querySelector('#toggle');
  const originalHint = footer.querySelector('p');
  const modeHint = document.querySelector('#reflection-hint');
  let mode = 'encounter';
  let busy = false;
  let ready = false;
  let locked = false;
  const originalDamping = controls.enableDamping;
  const originalLimits = { minAzimuthAngle: controls.minAzimuthAngle, maxAzimuthAngle: controls.maxAzimuthAngle };
  const setButtons = () => buttons.forEach(button => {
    button.disabled = busy || !ready || locked;
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode && mode !== 'encounter'));
  });
  function hints() {
    const reflecting = mode !== 'encounter';
    toggle.hidden = reflecting;
    originalHint.hidden = reflecting;
    modeHint.hidden = !reflecting || mode === 'questions';
    modeHint.textContent = mode === 'stickers' ? 'Drag a sticker onto the door.' : 'Leave a little piece of your thoughts here.';
    back.hidden = !reflecting;
  }
  function selectView(next) {
    for (const [name, view] of Object.entries(views)) {
      view.inert = name !== next;
      view.setAttribute('aria-hidden', String(name !== next));
    }
    panel.inert = next === 'questions';
    if (next !== 'questions') panel.setAttribute('aria-labelledby', next === 'encounter' ? 'character-title' : `${next}-title`);
    document.body.classList.toggle('questions-mode', next === 'questions');
    if (next !== 'questions') document.body.classList.remove('questions-flow');
  }
  function switchMode(next) {
    if (!views[next] || busy || !ready || next === mode) return;
    beforeSwitch();
    if (locked || busy || !ready || !canEnter() || next === mode) return;
    const previous = mode;
    const moving = viewKey(previous) !== viewKey(next);
    onModeChange(next, 'leaving');
    onStateChange();
    mode = next;
    busy = true;
    setButtons(); hints();
    for (const view of Object.values(views)) view.inert = true;
    const timeline = gsap.timeline({ onComplete() {
      busy = false;
      controls.enableDamping = originalDamping;
      if (mode === 'encounter') Object.assign(controls, originalLimits);
      controls.enabled = mode === 'encounter';
      selectView(mode); setButtons(); onStateChange();
      if (document.activeElement?.disabled || previous !== 'encounter' && mode === 'encounter') {
        (mode === 'encounter' ? buttons[0] : mode === 'questions' ? questions.querySelector('button') : views[mode].querySelector('h2')).focus({ preventScroll: true });
      }
    } });
    timeline.to(views[previous], { opacity: 0, duration: 0.3 }, 0)
      .call(() => { selectView(next); onModeChange(next, 'entering'); }, [], 0.3)
      .fromTo(views[next], { opacity: 0 }, { opacity: 1, duration: moving ? 0.6 : 0.3 }, moving ? 0.8 : 0.3);
    timeline.to(surface, { autoAlpha: next === 'questions' ? 0 : 1, duration: .3 }, next === 'questions' ? 0 : .3);
    if (moving) {
      // Drain OrbitControls' accumulated damping, then restore the exact live
      // pose. No controls.update() runs while GSAP owns the camera.
      const position = camera.position.clone();
      const target = controls.target.clone();
      controls.enabled = false;
      controls.enableDamping = false;
      controls.update();
      camera.position.copy(position); controls.target.copy(target); camera.lookAt(target);
      const preset = presets[viewKey(next)];
      const route = cameraRoute(camera, controls, preset);
      const progress = { orbit: 0, distance: 0 };
      const update = () => { route(progress.orbit, progress.distance); camera.updateProjectionMatrix(); };
      timeline.to(progress, { orbit: 1, duration: 1.4, ease: 'sine.inOut', onUpdate: update }, 0)
        .to(progress, { distance: 1, duration: 1.3, ease: 'sine.inOut', onUpdate: update }, 0.1)
        .to(camera, { fov: preset.fov, zoom: preset.zoom, duration: 1.4, onUpdate: () => camera.updateProjectionMatrix() }, 0);
      const character = getCharacter();
      const yaw = next === 'encounter' ? encounterYaw : preset.characterYaw ?? facingYaw(character.position, new THREE.Vector3(...preset.position));
      timeline.to(character.rotation, { y: yaw, duration: 1.25, ease: 'sine.inOut' }, 0.15);
    }
  }
  buttons.forEach(button => button.addEventListener('click', () => switchMode(button.dataset.mode)));
  selectView('encounter'); setButtons();
  if (import.meta.env?.DEV) {
    window.behindEveryDoorCamera = {
      print() {
        const preset = { position: camera.position.toArray(), target: controls.target.toArray(), fov: camera.fov, zoom: camera.zoom, distance: camera.position.distanceTo(controls.target), characterYaw: getCharacter()?.rotation.y };
        console.log(JSON.stringify(preset, null, 2)); return preset;
      },
      inspect(enabled = true) {
        if (locked || busy || mode === 'encounter') return;
        onStateChange();
        controls.minAzimuthAngle = enabled ? -Infinity : originalLimits.minAzimuthAngle;
        controls.maxAzimuthAngle = enabled ? Infinity : originalLimits.maxAzimuthAngle;
        controls.enabled = enabled;
      },
    };
  }
  return {
    get canPlace() { return mode === 'stickers' && !locked && !busy && ready && !controls.enabled; },
    get canWrite() { return mode === 'notes' && !locked && !busy && ready && !controls.enabled; },
    get canAsk() { return mode === 'questions' && !locked && !busy && ready; },
    get canRead() { return (mode === 'stickers' || mode === 'notes') && !locked && !busy && ready && !controls.enabled; },
    setLocked(value) { locked = value; setButtons(); },
    get active() { return mode !== 'encounter' || busy; },
    get controlsMayUpdate() { return !busy && controls.enabled; },
    setReady(value) {
      onStateChange();
      ready = value; nav.inert = !value; setButtons();
      gsap.to(nav, { autoAlpha: value ? 1 : 0, duration: value ? 0.3 : 1.6, overwrite: true });
    },
  };
}
