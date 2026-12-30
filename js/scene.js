import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as F from './furniture.js';

// [piece, x, z, rotationY]
const LAYOUTS = {
  cafe: [['counter', -1.2, -2.1], ['shelf', 1.6, -2.35], ['table', -1.3, .5], ['chair', -1.3, -.2], ['chair', -1.3, 1.2, Math.PI],
    ['table', 1.3, .8], ['chair', .6, .8, Math.PI / 2], ['chair', 2, .8, -Math.PI / 2], ['plant', 2.5, -1.4], ['lamp', -1.3, .5], ['lamp', 1.3, .8]],
  salon: [['mirror', -1.8, -2.45], ['chair', -1.8, -1.6, Math.PI], ['mirror', -.4, -2.45], ['chair', -.4, -1.6, Math.PI],
    ['shelf', 1.9, -2.3], ['sofa', -2.4, .7, Math.PI / 2], ['table', -1.2, .7], ['counter', 1.7, 1], ['plant', 2.5, -.6], ['lamp', 0, 0]],
  office: [['desk', -1.5, -1.4], ['chair', -1.5, -.7, Math.PI], ['desk', .4, -1.4], ['chair', .4, -.7, Math.PI], ['shelf', 2.1, -2.3],
    ['sofa', -2.4, 1, Math.PI / 2], ['table', 1.4, 1.1], ['chair', 2.1, 1.1, -Math.PI / 2], ['plant', -2.5, -2], ['lamp', 1.4, 1.1]]
};

function buildRoom(name) {
  const room = new THREE.Group();
  room.add(F.box(6, .1, 5, 0xc9ad88, 0, -.05), F.box(6, 3, .1, 0xeee4d3, 0, 1.5, -2.55), F.box(.1, 3, 5, 0xe3d6bf, -3.05, 1.5));
  for (const [piece, x, z, turn = 0] of LAYOUTS[name]) {
    const item = F[piece]();
    item.position.set(x, 0, z);
    item.rotation.y = turn;
    room.add(item);
  }
  return room;
}

export const disposeRoom = room => room.traverse(o => o.geometry?.dispose());

export function createStage(el) {
  const mobile = matchMedia('(max-width: 900px)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 200);
  const sun = new THREE.DirectionalLight(0xfff0d9, 2);
  sun.position.set(4, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = .02;
  const hemisphere = new THREE.HemisphereLight(0xffffff, 0xb59f80, 1.6);
  scene.add(hemisphere, sun);

  const onResize = callback => new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    callback?.();
  }).observe(el);

  return { renderer, scene, camera, sun, hemisphere, onResize };
}

export function createViewer(el, { name = 'cafe', interactive = false, floating = false } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { renderer, scene, camera, onResize } = createStage(el);
  const target = new THREE.Vector3(0, 1, 0);

  let room = buildRoom(name);
  scene.add(room);

  const floaters = floating ? [['chair', 3.5, 2.2, 1], ['lamp', -3.6, 2.6, 1.5], ['plant', 2.8, 2.6, -1.8]].map(([piece, x, y, z]) => {
    const item = F[piece]();
    item.position.set(x, piece === 'lamp' ? y - 2 : y, z);
    item.scale.setScalar(.6);
    item.userData.y = item.position.y;
    scene.add(item);
    return item;
  }) : [];

  let distance = 12;
  let controls;
  const place = angle => {
    camera.position.set(Math.sin(angle) * distance, distance * .5, Math.cos(angle) * distance);
    camera.lookAt(target);
  };

  onResize(() => {
    distance = 12 * Math.max(1, 1.25 / camera.aspect);
    place(.65);
    controls?.update();
  });
  place(.65);

  if (interactive) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2.1;
  }

  const render = time => {
    if (controls) controls.update();
    else if (!still) place(.65 + Math.sin(time / 5000) * .22);
    if (!still) floaters.forEach((item, i) => {
      item.position.y = item.userData.y + Math.sin(time / 1100 + i * 2) * .12;
      item.rotation.y = time / 4000 + i;
    });
    renderer.render(scene, camera);
  };

  new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? render : null)).observe(el);

  return {
    show(next) {
      scene.remove(room);
      disposeRoom(room);
      room = buildRoom(next);
      scene.add(room);
    }
  };
}
