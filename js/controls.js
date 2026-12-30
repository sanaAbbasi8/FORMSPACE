import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createCameraControls(camera, canvas, getRoom) {
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.screenSpacePanning = true;
  let view = 'perspective';

  function reset() {
    const { width, length, height } = getRoom();
    const top = view === 'top';
    const size = Math.max(width, length, height * 1.5);
    const distance = size * 2 * Math.max(1, 1.2 / camera.aspect) + (top ? height : 0);
    // Flush leftover damping motion before repositioning
    orbit.enableDamping = false;
    orbit.update();
    orbit.enableRotate = !top;
    orbit.minDistance = 1;
    orbit.maxDistance = distance * 2.5;
    orbit.maxPolarAngle = Math.PI / 2 - .05;
    orbit.target.set(0, top ? 0 : height / 3, 0);
    if (top) camera.position.set(0, distance, .001);
    else camera.position.set(distance * .5, distance * .55, distance * .67);
    orbit.mouseButtons.LEFT = top ? 2 : 0;
    orbit.touches.ONE = top ? 1 : 0;
    orbit.update();
    orbit.enableDamping = true;
  }

  // Click to select furniture, drag to move it along a horizontal plane
  function enableDragging(objects, editor) {
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const plane = new THREE.Plane(), point = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let drag = null, press = null;

    const aim = e => {
      const box = canvas.getBoundingClientRect();
      pointer.set((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2);
      ray.setFromCamera(pointer, camera);
    };

    // Capture on the parent so this runs before OrbitControls sees the event
    canvas.parentElement.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      press = { x: e.clientX, y: e.clientY };
      aim(e);
      const hit = ray.intersectObjects(objects.children, true)[0];
      if (!hit) return;
      let object = hit.object;
      while (object.parent !== objects) object = object.parent;
      orbit.enabled = false;
      editor.select(object.userData.id);
      const item = editor.getSelected();
      plane.setFromNormalAndCoplanarPoint(up, hit.point);
      drag = { dx: item.x - hit.point.x, dz: item.z - hit.point.z };
      canvas.setPointerCapture(e.pointerId);
    }, true);

    canvas.addEventListener('pointermove', e => {
      if (!drag || Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) return;
      aim(e);
      if (ray.ray.intersectPlane(plane, point)) editor.move(point.x + drag.dx, point.z + drag.dz);
    });

    const end = e => {
      const click = press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4;
      if (e.type === 'pointerup' && click && !drag) editor.select(null);
      drag = press = null;
      orbit.enabled = true;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  return {
    reset,
    enableDragging,
    update: () => orbit.update(),
    setView(next) { view = next; reset(); },
    zoom(factor) {
      camera.position.sub(orbit.target).multiplyScalar(factor).add(orbit.target);
      orbit.update();
    }
  };
}
