import * as THREE from 'three';

// A press that travels farther than this (in pixels) is a drag, not a click.
const DRAG_THRESHOLD = 6;

// Makes objects in root clickable. targets is a list of
// { object, isEnabled(), onClick() }. A click goes to the nearest object hit;
// if a target sits inside another (a note inside a drawer), the inner one wins.
// Shows a pointer cursor over anything clickable.
export function onObjectClick({ canvas, camera, root, targets }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const activePointers = new Set();
  let start = { x: 0, y: 0 };
  let dragged = false;

  function targetAt(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    let object = raycaster.intersectObject(root)[0]?.object;
    while (object) {
      const target = targets.find((each) => each.object === object);
      if (target) return target.isEnabled() ? target : null;
      object = object.parent;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (event) => {
    activePointers.add(event.pointerId);
    start = { x: event.clientX, y: event.clientY };
    dragged = activePointers.size > 1; // two fingers are a pinch
  });

  canvas.addEventListener('pointermove', (event) => {
    if (activePointers.size > 0) {
      // Remember the farthest point, so dragging out and back isn't a click.
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (distance > DRAG_THRESHOLD) dragged = true;
    } else if (event.pointerType === 'mouse') {
      canvas.classList.toggle('clickable', Boolean(targetAt(event)));
    }
  });

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => activePointers.delete(event.pointerId));
  }

  canvas.addEventListener('click', (event) => {
    if (dragged) return;
    const target = targetAt(event);
    if (!target) return;
    canvas.classList.remove('clickable');
    target.onClick();
  });
}
