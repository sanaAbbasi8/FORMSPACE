import * as THREE from 'three';
import { box, mat } from './furniture.js';
import { TYPES, wallLength, wallPanels } from './layout.js';
import { getMaterial, tile } from './materials.js';

const T = .12;



function fitting(opening, length) {
  const { sill, height } = TYPES[opening.type], { width } = opening;
  const x = opening.pos + width / 2 - length / 2, y = sill + height / 2, frame = .06;
  const parts = [
    box(frame, height, T + .04, 0x3a3733, x - width / 2 + frame / 2, y, -T / 2),
    box(frame, height, T + .04, 0x3a3733, x + width / 2 - frame / 2, y, -T / 2),
    box(width, frame, T + .04, 0x3a3733, x, sill + height - frame / 2, -T / 2)
  ];
  if (opening.type === 'door') {
    parts.push(box(width - frame * 2, height - frame, .05, 0x9b7653, x, (height - frame) / 2, -T / 2),
      box(.04, .14, .1, 0xc6a972, x + width / 2 - .18, 1, -T / 2));
  } else {
    const glass = box(width - frame * 2, height - frame * 2, .02, 0xbfd8de, x, y, -T / 2);
    glass.material = mat(0xbfd8de, { transparent: true, opacity: .35 });
    glass.castShadow = false;
    parts.push(glass, box(width, frame, T + .08, 0x3a3733, x, sill + frame / 2, -T / 2), box(.03, height, .05, 0x3a3733, x, y, -T / 2));
  }
  return parts;
}

export function buildShell(room, openings, finishes) {
  const { width, length, height } = room;
  const group = new THREE.Group();
  const surface = ({ material, color }) => getMaterial(material, color);
  const floor = tile(box(width, .1, length, 0, 0, -.05), width, length);
  floor.material = surface(finishes.floor);
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, length), surface(finishes.ceiling));
  tile(ceiling, width, length);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  group.add(ceiling);

  // Each wall's local +z points into the room
  const places = {
    back: [0, -length / 2, 0], front: [0, length / 2, Math.PI],
    left: [-width / 2, 0, Math.PI / 2], right: [width / 2, 0, -Math.PI / 2]
  };
  const walls = Object.entries(places).map(([name, [x, z, turn]]) => {
    const wall = new THREE.Group(), len = wallLength(room, name);
    const own = openings.filter(o => o.wall === name);
    const corner = name === 'back' || name === 'front' ? T : 0;
    for (const [px, py, w, h] of wallPanels(len, height, own)) {
      const from = px <= 0 ? -corner : px, to = px + w >= len - 1e-3 ? len + corner : px + w;
      const panel = tile(box(to - from, h, T, 0, (from + to) / 2 - len / 2, py + h / 2, -T / 2), to - from, h, from, py);
      panel.material = surface(finishes.walls);
      wall.add(panel);
    }
    own.forEach(o => wall.add(...fitting(o, len)));
    wall.position.set(x, 0, z);
    wall.rotation.y = turn;
    wall.userData.normal = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn));
    group.add(wall);
    return wall;
  });

  // Hide walls between the camera and the room
  const offset = new THREE.Vector3();
  const cutaway = camera => walls.forEach(wall =>
    wall.visible = offset.copy(camera.position).sub(wall.position).dot(wall.userData.normal) > 0);

  return { group, cutaway };
}
