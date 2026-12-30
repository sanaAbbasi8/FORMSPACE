import * as THREE from 'three';
import { TONES, CATALOG } from './layout.js';

// A fixed pool of lights avoids shader recompiles while editing
export function createLighting(scene, hemisphere, sun) {
  const pool = count => Array.from({ length: count }, () => {
    const light = new THREE.PointLight(0xffffff, 0, 0, 2);
    scene.add(light);
    return light;
  });
  // Fewer lamp lights on small screens keeps shading affordable
  const ceiling = pool(4), decor = pool(matchMedia('(max-width: 900px)').matches ? 2 : 6);
  const glowing = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const discs = ceiling.map(() => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(.14, 24), glowing);
    disc.rotation.x = Math.PI / 2;
    scene.add(disc);
    return disc;
  });

  return function apply(lighting, room, items, objects) {
    const color = TONES[lighting.tone];
    hemisphere.color.set(color);
    sun.color.set(color);
    glowing.color.set(color);
    hemisphere.intensity = lighting.ambient;
    sun.intensity = lighting.ambient * 1.1;

    ceiling.forEach((light, i) => {
      const x = (i % 2 ? 1 : -1) * room.width / 4, z = (i > 1 ? 1 : -1) * room.length / 4;
      light.position.set(x, room.height - .25, z);
      light.color.set(color);
      light.intensity = lighting.ceiling ? 7 : 0;
      discs[i].position.set(x, room.height - .01, z);
      discs[i].visible = lighting.ceiling;
    });

    const lamps = items.filter(item => CATALOG[item.type].glow);
    decor.forEach((light, i) => {
      const lamp = lamps[i];
      light.intensity = lamp && lighting.decor ? 4 : 0;
      light.color.set(color);
      if (!lamp) return;
      const y = lamp.type === 'lamp' ? room.height - .85 * lamp.scale : 1.55 * lamp.scale;
      light.position.set(lamp.x, y, lamp.z);
    });
    objects.traverse(o => { if (o.userData.glow) o.material.emissiveIntensity = lighting.decor ? .7 : 0; });
  };
}
