import * as THREE from 'three';

export const cameraViews = {
  encounter: { position: [-3, 2.5, 9.2], target: [0, 2.16, 0], fov: 36, zoom: 1 },
  // The open leaf's back normal points approximately (+.985, 0, +.174).
  reflection: { position: [6.3, 2.7, 6.4], target: [-0.35, 2.08, 0.7], fov: 36, zoom: 1 },
  conversation: { position: [-2.5, 2.6, 9], target: [0.15, 2.15, 0.35], fov: 36, zoom: 1, characterYaw: -0.385 },
};
export const reflectionYawOffset = 0; // Radians; art-direction adjustment only.
export function facingYaw(position, cameraPosition) {
  return Math.atan2(cameraPosition.x - position.x, cameraPosition.z - position.z) + reflectionYawOffset;
}
export function cameraRoute(camera, controls, preset) {
  const startTarget = controls.target.clone();
  const endTarget = new THREE.Vector3(...preset.target);
  const start = new THREE.Spherical().setFromVector3(camera.position.clone().sub(startTarget));
  const end = new THREE.Spherical().setFromVector3(new THREE.Vector3(...preset.position).sub(endTarget));
  end.theta = start.theta + Math.atan2(Math.sin(end.theta - start.theta), Math.cos(end.theta - start.theta));
  return (orbit, distance = orbit) => {
    controls.target.lerpVectors(startTarget, endTarget, orbit);
    const sphere = new THREE.Spherical(
      THREE.MathUtils.lerp(start.radius, end.radius, distance),
      THREE.MathUtils.lerp(start.phi, end.phi, orbit),
      THREE.MathUtils.lerp(start.theta, end.theta, orbit),
    );
    camera.position.setFromSpherical(sphere).add(controls.target);
    camera.lookAt(controls.target);
  };
}
