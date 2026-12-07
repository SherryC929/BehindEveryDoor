import * as THREE from 'three';

export const characterYaw = THREE.MathUtils.degToRad(-20);
export const characterHome = new THREE.Vector3(-1.25, 0.035, -0.65);
export const characterStanding = new THREE.Vector3(0.85, 0.035, 0.75);

// A straight line clips the upper arch with this full-width paper silhouette.
// One shallow Bezier clears it with fixed yaw and leads directly to the intended
// endpoint. Both X and Z increase throughout; there is no landing correction.
export const entrancePath = new THREE.CubicBezierCurve3(
  characterHome,
  new THREE.Vector3(-0.60, 0.035, -0.30),
  new THREE.Vector3(0.55, 0.035, 0.20),
  characterStanding,
);

export function sampleEncounter(progress, position) {
  entrancePath.getPointAt(progress, position);
  // Depth drives emphasis, not concealment. The depth-buffer wall, frame and
  // hinged panel provide occlusion independently of this modest opacity ramp.
  const reveal = THREE.MathUtils.smoothstep(position.z, -0.45, 0.5);
  return THREE.MathUtils.lerp(0.42, 1, reveal);
}
