import * as THREE from 'three';

export const FIELD_OF_VIEW = 35;
const FLIGHT_SECONDS = 1.6;

// How much of the window the computer's picture fills on arrival.
const FILL_HEIGHT = 0.9;
const FILL_WIDTH = 0.94;

// How far from the picture the camera stops, for a window of this shape.
export function arrivalDistance({ width, height }, aspect) {
  const { vertical, horizontal } = tangents(aspect);
  // Tall, narrow windows: let the picture fill the height and run off the sides.
  if (aspect < 1) return height / 2 / vertical;
  return Math.max(
    height / 2 / vertical / FILL_HEIGHT,
    width / 2 / horizontal / FILL_WIDTH,
  );
}

function tangents(aspect) {
  const vertical = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
  return { vertical, horizontal: vertical * aspect };
}

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

// Moves the camera between the visitor's view of the desk and the computer's
// screen. It swings around the desk rather than flying in a straight line, so
// it never passes through the monitor, even when starting from behind.
export function createFlight({ camera, controls, picture, reducedMotion }) {
  // Where the picture is while the desk is at rest. Assumes it faces +z.
  const bounds = new THREE.Box3().setFromObject(picture);
  const size = bounds.getSize(new THREE.Vector3());
  const pictureSize = { width: size.x, height: size.y };
  const pictureCenter = bounds.getCenter(new THREE.Vector3());

  const home = new THREE.Spherical(); // the visitor's view, to return to
  const current = new THREE.Spherical();
  const lookAt = new THREE.Vector3();

  let position = 0; // 0 = at the desk, 1 = at the computer
  let direction = 0; // 1 = flying in, -1 = flying out, 0 = not moving

  function placeCamera() {
    const t = easeInOut(position);
    const { lerp } = THREE.MathUtils;
    // Straight in front of the screen is phi = 90 degrees, theta = 0.
    current.set(
      lerp(home.radius, arrivalDistance(pictureSize, camera.aspect), t),
      lerp(home.phi, Math.PI / 2, t),
      lerp(home.theta, 0, t),
    );
    lookAt.copy(pictureCenter).multiplyScalar(t);
    camera.position.setFromSpherical(current).add(lookAt);
    camera.lookAt(lookAt);
  }

  return {
    get atDesk() {
      return position === 0 && direction === 0;
    },
    get atComputer() {
      return position === 1 && direction === 0;
    },
    get progress() {
      return easeInOut(position);
    },

    enter() {
      if (position !== 0 || direction !== 0) return;
      // Use up any leftover spin from the last drag before saving the view.
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = true;
      controls.enabled = false;
      home.setFromVector3(camera.position);
      direction = 1;
    },

    // Also works halfway through flying in: the camera turns back.
    leave() {
      if (position > 0 || direction === 1) direction = -1;
    },

    // Returns 'arrived' or 'returned' on the frame where that happens.
    update(seconds) {
      if (direction === 0) return null;
      const step = reducedMotion.matches ? 1 : seconds / FLIGHT_SECONDS;
      position = THREE.MathUtils.clamp(position + direction * step, 0, 1);
      placeCamera();

      if (direction === 1 && position === 1) {
        direction = 0;
        return 'arrived';
      }
      if (direction === -1 && position === 0) {
        direction = 0;
        controls.enabled = true;
        return 'returned';
      }
      return null;
    },

    resize(scale) {
      home.radius *= scale;
      placeCamera();
    },

    // The part of the window covered by the picture on arrival, in pixels.
    screenRect(windowWidth, windowHeight) {
      const { vertical, horizontal } = tangents(camera.aspect);
      const distance = arrivalDistance(pictureSize, camera.aspect);
      const width = Math.min(1, pictureSize.width / 2 / distance / horizontal) * windowWidth;
      const height = Math.min(1, pictureSize.height / 2 / distance / vertical) * windowHeight;
      return {
        left: (windowWidth - width) / 2,
        top: (windowHeight - height) / 2,
        width,
        height,
      };
    },
  };
}
