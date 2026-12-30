import * as THREE from 'three';
import * as F from './furniture.js';
import { CATALOG, MATERIALS } from './layout.js';
import { disposeRoom } from './scene.js';
import { getMaterial } from './materials.js';

export function createObjectLayer(scene) {
  const root = new THREE.Group(), marks = new THREE.Group(), objects = new Map();
  scene.add(root, marks);

  function sync({ items, selectedId, overlapping }, room) {
    for (const [id, object] of objects)
      if (!items.some(i => i.id === id)) {
        root.remove(object);
        disposeRoom(object);
        objects.delete(id);
      }
    marks.children.forEach(mark => { mark.geometry.dispose(); mark.material.dispose(); });
    marks.clear();

    for (const item of items) {
      let object = objects.get(item.id);
      if (!object) {
        object = F[item.type]();
        object.userData.id = item.id;
        objects.set(item.id, object);
        root.add(object);
      }
      // The pendant model is built to hang from a 3 m ceiling
      const y = CATALOG[item.type].ceiling ? room.height - 3 * item.scale : 0;
      object.traverse(o => {
        if (!o.userData.main) return;
        o.userData.base ??= o.material;
        o.material = item.material || item.color
          ? getMaterial(item.material || 'paint', item.color || MATERIALS[item.material].color) : o.userData.base;
      });
      object.position.set(item.x, y, item.z);
      object.rotation.y = item.rot * Math.PI / 180;
      object.scale.setScalar(item.scale);
      const color = overlapping.has(item.id) ? 0xc0392b : item.id === selectedId ? 0xb08a45 : null;
      if (color) {
        object.updateMatrixWorld(true);
        marks.add(new THREE.BoxHelper(object, color));
      }
    }
  }

  return { root, marks, sync };
}
