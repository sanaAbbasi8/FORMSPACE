import * as THREE from 'three';
import { MATERIALS } from './layout.js';

const textures = new Map(), materials = new Map();

// Patterns are drawn in greys and tinted by the material colour; one tile covers 1 m
const PATTERNS = {
  wood(g, random) {
    for (let y = 0; y < 256; y += 42) {
      g.fillStyle = `rgba(60,35,10,${.05 + random() * .12})`;
      g.fillRect(0, y, 256, 40);
      g.fillRect(0, y + 40, 256, 2);
      for (let i = 0; i < 9; i++) g.fillRect(random() * 256, y + random() * 40, 30 + random() * 90, 1);
      g.fillRect(random() * 256, y, 2, 42);
    }
  },
  marble(g, random) {
    g.strokeStyle = 'rgba(90,90,100,.25)';
    for (let i = 0; i < 9; i++) {
      let x = random() * 256, y = random() * 256;
      g.lineWidth = .5 + random() * 2;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 8; j++) g.lineTo(x += random() * 40 - 10, y += random() * 40 - 20);
      g.stroke();
    }
  },
  concrete: (g, random) => speckle(g, random, 2500, 3, .1),
  carpet: (g, random) => speckle(g, random, 9000, 2, .22),
  tiles(g) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    for (let i = 0; i < 256; i += 128) {
      g.fillRect(i, 0, 2, 256);
      g.fillRect(0, i, 256, 2);
    }
  }
};

function speckle(g, random, count, size, alpha) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(0,0,0,${random() * alpha})`;
    g.fillRect(random() * 256, random() * 256, size, size);
  }
}

function texture(name) {
  if (!PATTERNS[name]) return null;
  if (!textures.has(name)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const g = canvas.getContext('2d');
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 256, 256);
    PATTERNS[name](g, random);
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    textures.set(name, map);
  }
  return textures.get(name);
}

export function getMaterial(name, color) {
  const key = name + color;
  if (!materials.has(key)) {
    const { roughness = .8, metalness = 0, opacity = 1 } = MATERIALS[name];
    materials.set(key, new THREE.MeshStandardMaterial({
      color, roughness, metalness, opacity, transparent: opacity < 1, map: texture(name)
    }));
  }
  return materials.get(key);
}

// Scales UVs to metres so patterns keep their size on any surface
export function tile(mesh, width, height, x = 0, y = 0) {
  const uv = mesh.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, x + uv.getX(i) * width, y + uv.getY(i) * height);
  return mesh;
}
