import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadDesk } from './desk.js';
import { addSpace } from './space.js';
import { createFlight, FIELD_OF_VIEW } from './flight.js';
import { onObjectClick } from './click.js';
import { DRAWER_CRACKED, DRAWER_OPEN } from './table.js';

const START_DIRECTION = new THREE.Vector3(0.55, 0.42, 1).normalize();

// Distances, relative to the distance where the whole desk just fits.
const START = 1.05;
const CLOSEST = 0.55;
const FARTHEST = 1.5;

// Camera tilt limits, measured from straight overhead. Staying under 90
// degrees keeps the camera from dropping below the desk.
const HIGHEST_VIEW = THREE.MathUtils.degToRad(20);
const LOWEST_VIEW = THREE.MathUtils.degToRad(84);

const BOB_HEIGHT = 0.025;
const BOB_SECONDS = 6;

// Dim night lighting for the whole room. The warm lamp and the glow of the
// screen are part of the desk itself, in desk.js.
function addNightLights(scene, renderer) {
  // Faint reflections, so metal and glazed surfaces don't look flat.
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  generator.dispose();

  scene.add(new THREE.HemisphereLight(0x7c9cc0, 0x1c1a1c, 0.5));

  // Soft warm light from the front, so the computer stays easy to see.
  const front = new THREE.DirectionalLight(0xffc793, 0.9);
  front.position.set(-1.6, 2.6, 2.6);
  front.castShadow = true;
  front.shadow.mapSize.set(2048, 2048);
  front.shadow.normalBias = 0.006;
  front.shadow.radius = 5;
  Object.assign(front.shadow.camera, {
    left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 7,
  });
  scene.add(front);

  // Moonlight from behind, so the desk stands out from the dark background.
  const moon = new THREE.DirectionalLight(0x9fbfe6, 1.0);
  moon.position.set(-2.5, 1.8, -3);
  scene.add(moon);
}

// onDepart(): the visitor opened the computer and the camera starts moving.
// onArrive(rect): the camera reached the computer. rect is where its screen
//   sits inside the container, in pixels.
// onScreenMove(rect): the window was resized, so that spot changed.
// onReturn(): the camera is back at the desk.
// onNote(name): the visitor found a hidden note on the desk ('drawer' or
//   'postcard'), part of the capture-the-flag puzzle.
export async function createDeskScene(container, {
  onDepart, onArrive, onScreenMove, onReturn, onNote,
}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  addNightLights(scene, renderer);

  const space = addSpace(scene, renderer);

  const { desk, radius: deskRadius, updateGlow } = await loadDesk();
  scene.add(desk);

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
    picture: desk.getObjectByName('picture'),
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
      camera.position.copy(START_DIRECTION).multiplyScalar(fitDistance * START);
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
  renderer.domElement.classList.add('ready');

  function enterComputer() {
    if (!flight.atDesk) return;
    flight.enter();
    onDepart();
  }

  const drawer = desk.getObjectByName('drawer');
  const atDesk = () => flight.atDesk;
  const isDrawerOpen = () => drawer.userData.target === DRAWER_OPEN;
  onObjectClick({
    canvas: renderer.domElement,
    camera,
    root: desk,
    targets: [
      { object: desk.getObjectByName('computer'), isEnabled: atDesk, onClick: enterComputer },
      {
        object: drawer,
        isEnabled: atDesk,
        onClick() {
          drawer.userData.target = isDrawerOpen() ? DRAWER_CRACKED : DRAWER_OPEN;
        },
      },
      {
        object: desk.getObjectByName('drawer-note'),
        isEnabled: () => atDesk() && isDrawerOpen(),
        onClick: () => onNote('drawer'),
      },
      {
        object: desk.getObjectByName('postcards'),
        isEnabled: atDesk,
        onClick: () => onNote('postcard'),
      },
    ].filter(({ object }) => object), // a model that failed to load isn't clickable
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

    // Slide the drawer toward where it should be, easing in at the end.
    const pull = drawer.userData.target - drawer.position.z;
    drawer.position.z += pull * Math.min(1, seconds * (reducedMotion.matches ? 60 : 7));
    drawer.getObjectByName('drawer-note').visible = drawer.position.z > DRAWER_OPEN * 0.75;

    // Settle the desk while flying in, so the screen lines up on arrival.
    const amount = reducedMotion.matches ? 0 : 1 - flight.progress;
    const phase = (time / 1000 / BOB_SECONDS) * Math.PI * 2;
    desk.position.y = Math.sin(phase) * BOB_HEIGHT * amount;
    desk.rotation.z = Math.sin(phase * 0.7) * 0.008 * amount;
    desk.rotation.x = Math.cos(phase * 0.5) * 0.006 * amount;
    updateGlow(camera, flight.progress);
    space.update(camera, reducedMotion.matches ? 0 : time / 1000);
    renderer.render(scene, camera);

    if (event === 'arrived') {
      onArrive(flight.screenRect(container.clientWidth, container.clientHeight));
    } else if (event === 'returned') {
      onReturn();
    }
  });

  return {
    scene, camera, controls, desk, renderer, flight,
    enterComputer,
    leaveComputer: () => flight.leave(),
  };
}
