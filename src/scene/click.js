import * as THREE from 'three';

// A press that travels farther than this (in pixels) is a drag, not a click.
const DRAG_THRESHOLD = 6;

// Calls onClick when the visitor clicks or taps target, and shows a pointer
// cursor over it. Anything in root that is in front of target blocks the click.
export function onObjectClick({ canvas, camera, root, target, isEnabled, onClick }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const activePointers = new Set();
  let start = { x: 0, y: 0 };
  let dragged = false;

  function isOverTarget(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    let object = raycaster.intersectObject(root)[0]?.object;
    while (object && object !== target) object = object.parent;
    return Boolean(object);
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
      canvas.classList.toggle('over-computer', isEnabled() && isOverTarget(event));
    }
  });

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => activePointers.delete(event.pointerId));
  }

  canvas.addEventListener('click', (event) => {
    if (dragged || !isEnabled() || !isOverTarget(event)) return;
    canvas.classList.remove('over-computer');
    onClick();
  });
}
