import * as THREE from 'three';

// Trace the single door silhouette row by row, retaining the cornice/column
// steps in the PNG rather than stretching an ideal rectangle to cover them.
export function traceFrameShape(pixels, width, height, config) {
  const left = [], right = [];
  for (let y = 0; y < height; y++) {
    let first = -1, last = -1;
    for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 32) {
      if (first < 0) first = x;
      last = x;
    }
    if (last - first >= 8) { left.push(new THREE.Vector2(first, y)); right.push(new THREE.Vector2(last, y)); }
  }
  if (left.length < 3) throw new Error('Door silhouette could not be traced');
  function simplify(points) {
    if (points.length < 3) return points;
    const a = points[0], b = points.at(-1), edge = b.clone().sub(a);
    let furthest = 0, index = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const t = THREE.MathUtils.clamp(points[i].clone().sub(a).dot(edge) / (edge.lengthSq() || 1), 0, 1);
      const distance = points[i].distanceTo(a.clone().addScaledVector(edge, t));
      if (distance > furthest) { furthest = distance; index = i; }
    }
    return furthest <= 1 ? [a, b] : [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
  }
  const points = [...simplify(left), ...simplify(right).reverse()].map(p => new THREE.Vector2((p.x - config.center) * config.scale, (config.bottom - p.y) * config.scale));
  const shape = new THREE.Shape(points); shape.closePath();
  shape.holes.push(createDoorGeometry(config).opening());
  return shape;
}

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
