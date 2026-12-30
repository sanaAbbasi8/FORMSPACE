import * as THREE from 'three';

const cache = new Map();
export const mat = (color, extra = {}) => {
  const key = color + JSON.stringify(extra);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: .75, ...extra }));
  return cache.get(key);
};

export function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  // Wood and cream parts accept a custom finish
  mesh.userData.main = color === 0x9b7653 || color === 0xe4d9c4;
  return mesh;
}

function cyl(top, bottom, h, color, y) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 28), mat(color));
  mesh.position.y = y;
  mesh.userData.main = color === 0x9b7653 || color === 0xe4d9c4;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const group = (...parts) => new THREE.Group().add(...parts);
const legs = (w, d, h, color) => [-1, 1].flatMap(x => [-1, 1].map(z =>
  box(.06, h, .06, color, x * w / 2, h / 2, z * d / 2)));

const WOOD = 0x9b7653, DARK = 0x3a3733, CREAM = 0xe4d9c4, GOLD = 0xc6a972, GREEN = 0x6f7d5c;

export const table = () => group(cyl(.5, .5, .06, WOOD, .75), cyl(.05, .05, .72, DARK, .36), cyl(.28, .28, .03, DARK, .015));
export const chair = () => group(box(.5, .08, .5, CREAM, 0, .46), box(.5, .5, .07, CREAM, 0, .75, -.22), ...legs(.4, .4, .42, DARK));
export const sofa = () => group(box(1.8, .35, .8, CREAM, 0, .3), box(1.8, .5, .2, CREAM, 0, .7, -.3),
  box(.2, .55, .8, CREAM, -.95, .45), box(.2, .55, .8, CREAM, .95, .45));
export const desk = () => group(box(1.4, .06, .7, WOOD, 0, .75), ...legs(1.3, .6, .72, DARK), box(.55, .35, .03, DARK, 0, 1.02, -.15));
export const counter = () => group(box(2, 1, .6, WOOD, 0, .5), box(2.1, .06, .7, CREAM, 0, 1.03));
export const shelf = () => group(...[.4, .9, 1.4, 1.9].map(y => box(1.2, .05, .35, WOOD, 0, y)),
  box(.05, 2, .35, DARK, -.6, 1), box(.05, 2, .35, DARK, .6, 1));
export const mirror = () => {
  const frame = box(.8, 1.3, .06, GOLD, 0, 1.5);
  frame.userData.main = true;
  return group(frame, box(.7, 1.2, .08, 0xbfcdd0, 0, 1.5));
};
export const plant = () => group(cyl(.2, .15, .35, CREAM, .18), cyl(0, .35, .9, GREEN, .8));
export const cabinet = () => group(box(1, .85, .45, WOOD, 0, .48), box(1.04, .04, .49, CREAM, 0, .92),
  box(.01, .75, .01, DARK, 0, .48, .23), ...[-.08, .08].map(x => box(.02, .2, .03, GOLD, x, .55, .24)));
export const floorLamp = () => {
  const shade = cyl(.14, .2, .3, CREAM, 1.55);
  shade.material = mat(CREAM, { emissive: 0xffc977, emissiveIntensity: .5 });
  shade.userData = { glow: true };
  return group(cyl(.16, .18, .04, DARK, .02), cyl(.015, .015, 1.4, DARK, .72), shade);
};
export const lamp = () => {
  const shade = cyl(.12, .26, .22, GOLD, 2.2);
  shade.material = mat(GOLD, { emissive: 0xffc977, emissiveIntensity: .6 });
  shade.userData = { glow: true };
  return group(cyl(.008, .008, .7, DARK, 2.65), shade);
};
