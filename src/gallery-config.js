// Visual instances are not occupation records. Repeated doors share the same ID
// only at the occupation/data layer. Positions stay fixed beneath a small bob.
export const galleryDoors = [
  ['mint-west', 'lamplighter', -8, 2.1, -1, 3.7, .12],
  ['violet-near', 'foley-artist', -4.4, -.8, 2, 3.6, -.12],
  ['rose-high', 'perfumer', -.9, 3.1, -2, 3.8, .08],
  ['water-east', 'aquarist', 3.5, 1.2, 1, 3.7, -.1],
  ['honey-edge', 'beekeeper', 8, 2.7, -2, 3.6, -.16],
  ['piano-low', 'piano-tuner', 6.5, -2.7, 0, 3.7, .12],
  ['mint-center', 'lamplighter', .1, -1.3, 2.8, 3.8, -.08],
  ['violet-east', 'foley-artist', 7, -.1, -4, 3.5, .1],
  ['rose-west', 'perfumer', -7.8, -2.8, 0, 3.7, -.1],
  ['water-high', 'aquarist', -4.7, 3.3, -5, 3.6, .12],
  ['honey-low', 'beekeeper', -2.8, -3.7, -3, 3.6, -.08],
  ['piano-middle', 'piano-tuner', 2.8, -3.3, -4, 3.8, .12],
].map(([id, occupationId, x, y, z, height, yaw], index) => ({ id, occupationId, position: [x * 1.35, y * 1.35, z * 1.25], height, yaw, phase: index * 1.73, speed: .38 + index % 4 * .035 }));
export const galleryCamera = { fov: 42, initialMagnification: 1.7, minDistance: -1.5, closeDistance: 5.3, panX: 12.5, panY: 6.5, floatAmplitude: .09, overviewWidth: 29, overviewHeight: 17.5 };
export function minimumCameraZ(x, y) {
  // Dolly may pass the depth of an off-screen door, never through a nearby one.
  return galleryDoors.reduce((z, item) => Math.abs(x - item.position[0]) < item.height * .32 + .4 && Math.abs(y - item.position[1]) < item.height / 2 + .4 ? Math.max(z, item.position[2] + galleryCamera.closeDistance) : z, galleryCamera.minDistance);
}
export function overviewDistance(aspect) {
  const tangent = Math.tan(galleryCamera.fov * Math.PI / 360);
  return Math.max(galleryCamera.overviewHeight / 2 / tangent, galleryCamera.overviewWidth / 2 / tangent / aspect) + 3;
}
export function clampGalleryView(view, aspect) {
  const max = overviewDistance(aspect) * 1.15;
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const x = Math.max(-galleryCamera.panX, Math.min(galleryCamera.panX, finite(view?.x, 0))), y = Math.max(-galleryCamera.panY, Math.min(galleryCamera.panY, finite(view?.y, 0)));
  // Missing history starts closer; explicit Overview and restored z are unchanged.
  return { x, y, z: Math.max(minimumCameraZ(x, y), Math.min(max, finite(view?.z, overviewDistance(aspect) / galleryCamera.initialMagnification))) };
}
export function anchoredZoom(view, anchor, factor, aspect) {
  const distance = Math.max(galleryCamera.closeDistance, (view.z - anchor.z) * factor);
  const ratio = distance / Math.max(.1, view.z - anchor.z);
  return clampGalleryView({ x: anchor.x + (view.x - anchor.x) * ratio, y: anchor.y + (view.y - anchor.y) * ratio, z: anchor.z + distance }, aspect);
}
export function safeCameraMove(from, to) {
  let safe = { x: from.x, y: from.y, z: from.z };
  const steps = Math.max(80, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) / .04));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, point = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
    if (point.z + 1e-8 < minimumCameraZ(point.x, point.y)) break;
    safe = point;
  }
  return safe;
}
