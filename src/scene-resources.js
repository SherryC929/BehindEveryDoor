import * as THREE from 'three';

// Per-document image/texture sharing only. Across location.reload(), only the
// browser HTTP cache can help; decoded images and GPU textures are not retained.
export function createResourceCache(makeImage = () => new Image()) {
  const images = new Map(), textures = new Map();
  function image(url) {
    if (!images.has(url)) {
      const promise = new Promise((resolve, reject) => {
        const img = makeImage();
        img.onload = async () => { try { await img.decode?.(); resolve(img); } catch (error) { reject(error); } };
        img.onerror = () => reject(new Error(`Image could not load: ${url}`));
        img.src = url;
      }).catch(error => { images.delete(url); throw error; });
      images.set(url, promise);
    }
    return images.get(url);
  }
  function texture(url) {
    if (!textures.has(url)) textures.set(url, image(url).then(img => {
      const result = new THREE.Texture(img); result.colorSpace = THREE.SRGBColorSpace; result.needsUpdate = true; return result;
    }).catch(error => { textures.delete(url); throw error; }));
    return textures.get(url);
  }
  return { image, texture, dispose() { for (const promise of textures.values()) promise.then(value => value.dispose(), () => {}); textures.clear(); images.clear(); } };
}
export const sceneResources = createResourceCache();
export function preloadOccupation(occupation) {
  if (!occupation?.enabled) return Promise.resolve();
  return Promise.all([sceneResources.image(occupation.doorImage), sceneResources.image(occupation.characterImage)]);
}

// Resolves after initialization callbacks, shader compilation and a complete
// hidden frame. No timer is used to infer asset/geometry readiness.
export async function prepareScene(resources, initialize, compile, render, frame = requestAnimationFrame) {
  await Promise.all(resources);
  initialize();
  await compile();
  await new Promise((resolve, reject) => frame(() => { try { render(); resolve(); } catch (error) { reject(error); } }));
}
export function installSceneCleanup(renderer, scene, controls) {
  window.addEventListener('pagehide', event => {
    if (event.persisted) return; // BFCache owns a live document; do not break Back.
    renderer.setAnimationLoop(null); controls?.dispose();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : []) {
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    geometries.forEach(value => value.dispose()); materials.forEach(value => value.dispose()); textures.forEach(value => value.dispose());
    renderer.dispose();
    // Non-BFCache document teardown also releases its event listeners, GSAP
    // ticker and JS cache. No same-document scene instances accumulate.
  });
}
