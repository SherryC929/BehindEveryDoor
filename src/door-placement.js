import * as THREE from 'three';
import { newId } from './services/interaction-service.js';

export const STICKER_SIZE_FRACTION = 0.20;
export const STICKER_SIZE_MULTIPLIER = 1.4;
export const DOOR_WIDTH = 1.44;
export const BACK_Z = -0.065;
export function stickerSize(width, height, doorWidth = DOOR_WIDTH) {
  const scale = doorWidth * STICKER_SIZE_FRACTION * STICKER_SIZE_MULTIPLIER / Math.max(width, height);
  return { width: width * scale, height: height * scale };
}

// The traced arch is convex. Keeping all four corners inside its sampled
// boundary keeps the entire rectangular artwork footprint on the door.
export function fitsSurface(boundary, point, width, height) {
  const inside = (x, y) => {
    let sign = 0;
    for (let i = 0; i < boundary.length; i++) {
      const a = boundary[i], b = boundary[(i + 1) % boundary.length];
      const cross = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
      if (Math.abs(cross) < 1e-8) continue;
      if (sign && Math.sign(cross) !== sign) return false;
      sign = Math.sign(cross);
    }
    return true;
  };
  const margin = 0.008;
  return [-1, 1].every(x => [-1, 1].every(y => inside(point.x + x * (width / 2 + margin), point.y + y * (height / 2 + margin))));
}

export function createDoorSurface({ shape, hinge, scene, camera, canvas, hingeX }) {
  const geometry = new THREE.ShapeGeometry(shape, 64);
  geometry.translate(-hingeX, 0, BACK_Z);
  const proxy = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  // Dedicated raycast geometry, never added to the rendered scene.
  const boundary = shape.getPoints(128).map(p => new THREE.Vector2(p.x - hingeX, p.y));
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  return {
    pick(clientX, clientY, size) {
      const rect = canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
      ndc.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
      scene.updateMatrixWorld(true); camera.updateMatrixWorld();
      proxy.matrixWorld.copy(hinge.matrixWorld);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(proxy)[0];
      if (!hit) return null;
      // Existing decorations never intercept the surface. Other scene geometry
      // does, including the character's opaque pixels rather than its PNG box.
      const blockers = ray.intersectObjects(scene.children, true);
      for (const blocker of blockers) {
        if (blocker.distance >= hit.distance - 0.0005) break;
        if (blocker.object.userData.doorDecoration) continue;
        if (blocker.object.userData.alphaAt && blocker.object.userData.alphaAt(blocker.uv) < 0.005) continue;
        if (blocker.object.userData.ignorePlacement) continue;
        return null;
      }
      const local = hinge.worldToLocal(hit.point.clone());
      return fitsSurface(boundary, local, size.width, size.height) ? local : null;
    },
    dispose() { geometry.dispose(); proxy.material.dispose(); },
  };
}

export function createPlacementHistory(hinge, persistence) {
  const records = [];
  let sequence = 0;
  return {
    records,
    makePreview(asset) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(asset.width, asset.height), new THREE.MeshBasicMaterial({ map: asset.texture, transparent: true, opacity: 0.55, alphaTest: 0.005, depthTest: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false }));
      mesh.rotation.y = Math.PI; // Local +Z artwork faces out of the back, unmirrored.
      mesh.userData.doorDecoration = true;
      mesh.userData.alphaAt = asset.alphaAt;
      // All decorations draw before the existing transparent character (order 0),
      // while their own strictly increasing order makes newer stickers win.
      mesh.renderOrder = -1 / (sequence + 2);
      mesh.visible = false; hinge.add(mesh);
      return mesh;
    },
    position(mesh, point) { mesh.position.set(point.x, point.y, BACK_Z - 0.001); mesh.visible = true; },
    commit(mesh, asset) {
      mesh.material.opacity = 1;
      const order = ++sequence;
      mesh.renderOrder = -1 / (order + 1);
      const record = { id: newId(), createdAt: new Date().toISOString(), type: asset.type || 'sticker', assetId: asset.id, text: asset.text, color: asset.color, ownsTexture: Boolean(asset.ownsTexture), position: mesh.position.toArray(), width: asset.width, height: asset.height, rotation: [0, Math.PI, 0], order, mesh };
      mesh.userData.record = record;
      records.push(record); persistence?.save(record); return record;
    },
    restore(saved, asset) {
      if (records.some(record => record.id === saved.id)) return;
      const mesh = this.makePreview({ ...asset, width: saved.width, height: saved.height });
      mesh.position.fromArray(saved.position); mesh.rotation.fromArray(saved.rotation);
      mesh.visible = true; mesh.material.opacity = 1; mesh.renderOrder = -1 / (saved.order + 1);
      const record = { ...saved, ownsTexture: Boolean(asset.ownsTexture), mesh };
      mesh.userData.record = record; records.push(record);
      records.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      sequence = Math.max(sequence, saved.order);
      return record;
    },
    discard(mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); },
    undo(type) {
      const index = records.findLastIndex(record => !type || record.type === type);
      if (index < 0) return;
      const record = records[index];
      const remove = () => {
        records.splice(records.indexOf(record), 1);
        if (record.ownsTexture) record.mesh.material.map.dispose();
        this.discard(record.mesh); return record;
      };
      if (!persistence) return remove();
      if (record.removing) return;
      record.removing = true;
      return persistence.remove(record.id).then(ok => { record.removing = false; return ok ? remove() : undefined; });
    },
  };
}
