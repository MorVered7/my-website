import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createDesk } from './desk.js';
import { createFlight } from './flight.js';
import { onObjectClick } from './click.js';

const FIELD_OF_VIEW = 35;
const START_DIRECTION = new THREE.Vector3(0.55, 0.42, 1).normalize();

// Zoom limits, relative to the distance where the whole desk just fits.
const CLOSEST = 0.55;
const FARTHEST = 1.5;

// Camera tilt limits, measured from straight overhead. Staying under 90
// degrees keeps the camera from dropping below the desk.
const HIGHEST_VIEW = THREE.MathUtils.degToRad(20);
const LOWEST_VIEW = THREE.MathUtils.degToRad(84);

const BOB_HEIGHT = 0.025;
const BOB_SECONDS = 6;

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xa9b4ff, 0x2a1c2e, 1.1));

  const key = new THREE.DirectionalLight(0xffe2bd, 2.2);
  key.position.set(2, 3.5, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, {
    left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 1, far: 8,
  });
  scene.add(key);

  // Cool light from behind so the desk stands out from the dark background.
  const rim = new THREE.DirectionalLight(0x6f7dff, 1.2);
  rim.position.set(-2.5, 1.5, -3);
  scene.add(rim);
}

// onArrive(rect): the camera reached the computer. rect is where its screen
//   sits inside the container, in pixels.
// onScreenMove(rect): the window was resized, so that spot changed.
// onReturn(): the camera is back at the desk.
export function createDeskScene(container, { onArrive, onScreenMove, onReturn }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0b14);
  addLights(scene);

  const desk = createDesk();
  scene.add(desk);
  const deskRadius = new THREE.Box3()
    .setFromObject(desk)
    .getBoundingSphere(new THREE.Sphere()).radius;

  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  // OrbitControls sets its own cursor, which would override the ones in style.css.
  renderer.domElement.style.cursor = '';
  controls.enableDamping = true;
  controls.enablePan = false; // the desk always stays in the center
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = HIGHEST_VIEW;
  controls.maxPolarAngle = LOWEST_VIEW;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const flight = createFlight({
    camera,
    controls,
    screen: desk.getObjectByName('screen'),
    reducedMotion,
  });

  let fitDistance;

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // Narrow screens need the camera farther back to fit the desk's width.
    const halfVertical = THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2);
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
    const previousFit = fitDistance;
    fitDistance = deskRadius / Math.sin(Math.min(halfVertical, halfHorizontal));

    controls.minDistance = fitDistance * CLOSEST;
    controls.maxDistance = fitDistance * FARTHEST;
    // When resizing, keep the visitor's angle and zoom level.
    const scale = previousFit ? fitDistance / previousFit : 1;
    if (!previousFit) {
      camera.position.copy(START_DIRECTION).multiplyScalar(fitDistance);
    }
    if (flight.atDesk) {
      camera.position.multiplyScalar(scale);
      controls.update();
    } else {
      flight.resize(scale);
      if (flight.atComputer) onScreenMove(flight.screenRect(width, height));
    }
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(container);
  resize();

  onObjectClick({
    canvas: renderer.domElement,
    camera,
    root: desk,
    target: desk.getObjectByName('computer'),
    isEnabled: () => flight.atDesk,
    onClick: () => flight.enter(),
  });

  let previousTime = 0;

  renderer.setAnimationLoop((time) => {
    // Cap the step so returning to a background tab doesn't skip the flight.
    const seconds = Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;

    // The HTML desktop is covering the screen, so there is nothing to animate.
    if (flight.atComputer) return;

    const event = flight.update(seconds);
    if (flight.atDesk) controls.update();

    // Settle the desk while flying in, so the screen lines up on arrival.
    const amount = reducedMotion.matches ? 0 : 1 - flight.progress;
    const phase = (time / 1000 / BOB_SECONDS) * Math.PI * 2;
    desk.position.y = Math.sin(phase) * BOB_HEIGHT * amount;
    desk.rotation.z = Math.sin(phase * 0.7) * 0.008 * amount;
    desk.rotation.x = Math.cos(phase * 0.5) * 0.006 * amount;
    renderer.render(scene, camera);

    if (event === 'arrived') {
      onArrive(flight.screenRect(container.clientWidth, container.clientHeight));
    } else if (event === 'returned') {
      onReturn();
    }
  });

  return {
    scene, camera, controls, desk, renderer, flight,
    enterComputer: () => flight.enter(),
    leaveComputer: () => flight.leave(),
  };
}
