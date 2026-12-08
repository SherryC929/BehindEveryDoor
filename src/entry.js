import './style.css';
import './gallery.css';
import { revealScene, showSceneError } from './scene-transition.js';

let activeScene;
try {
if (new URLSearchParams(location.search).has('occupation')) {
  const { setupExploreBack } = await import('./explore-navigation.js');
  const scene = await import('./main.js'); setupExploreBack(); await scene.sceneReady; activeScene = scene;
} else {
  document.body.classList.add('gallery-mode');
  for (const selector of ['#reflection-tools', '#introduction', '#questions-view', 'footer']) document.querySelector(selector)?.remove();
  const scene = await import('./gallery.js'); await scene.sceneReady;
}
await revealScene();
activeScene?.loadExtras?.();
} catch (error) { showSceneError(error); }
