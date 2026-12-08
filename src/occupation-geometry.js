import * as THREE from 'three';

export function createDoorGeometry(config) {
  const { scale, center, bottom, kind, inner, outer } = config;
  const X = px => (px - center) * scale, Y = py => (bottom - py) * scale;
  function outline(bounds, Path = THREE.Shape) {
    const [left, right, top, spring, base] = bounds, p = new Path();
    p.moveTo(X(left), Y(base)); p.lineTo(X(right), Y(base));
    if (kind === 'rectangle') { p.lineTo(X(right), Y(top)); p.lineTo(X(left), Y(top)); }
    else {
      const mid = (left + right) / 2, radius = (right - left) / 2, rise = spring - top, k = .5522848;
      p.lineTo(X(right), Y(spring));
      p.bezierCurveTo(X(right), Y(spring - k * rise), X(mid + k * radius), Y(top), X(mid), Y(top));
      p.bezierCurveTo(X(mid - k * radius), Y(top), X(left), Y(spring - k * rise), X(left), Y(spring));
    }
    p.closePath(); return p;
  }
  const panelShape = outline(inner), outerShape = outline(outer);
  outerShape.holes.push(outline(inner, THREE.Path));
  return { panelShape, outerShape, hingeX: X(inner[0]), width: (inner[1] - inner[0]) * scale,
    opening: () => outline(inner, THREE.Path),
    mapImageUVs(geometry, image) {
      const positions = geometry.attributes.position, uv = geometry.attributes.uv;
      for (let i = 0; i < positions.count; i++) uv.setXY(i, (positions.getX(i) / scale + center) / image.width, 1 - (bottom - positions.getY(i) / scale) / image.height);
      uv.needsUpdate = true;
    },
  };
}
export function createCharacterEncounter(config) {
  const points = config.path.map(point => new THREE.Vector3(...point));
  const path = new THREE.CubicBezierCurve3(...points);
  return { characterHome: points[0], characterStanding: points[3], characterYaw: config.yaw, path,
    sampleEncounter(progress, position) {
      path.getPointAt(progress, position);
      return THREE.MathUtils.lerp(.42, 1, THREE.MathUtils.smoothstep(position.z, -.45, .5));
    },
  };
}
