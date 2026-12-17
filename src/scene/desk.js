import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { arrivalDistance } from './flight.js';
import {
  createCamera,
  createIcedMatcha,
  createMiniSkis,
  createPostcards,
  createTrailMap,
} from './keepsakes.js';
import { createTable, TABLE_HEIGHT } from './table.js';

// Everything around the table. Each model is public/models/<name>.glb, sized in
// meters, standing on y = 0 and facing +z. Sources are listed in CREDITS.md.
// turn is in degrees, counterclockwise seen from above. Items with a create
// function are built in keepsakes.js instead of loaded from a model.
const TOP = TABLE_HEIGHT;

const COMPUTER = { name: 'computer', at: [0, TOP, -0.13] };

const CLUTTER = [
  { name: 'keyboard', at: [-0.03, TOP, 0.22] },
  { name: 'mouse', at: [0.27, TOP, 0.2], turn: -6 },
  { name: 'matcha', at: [0.36, TOP, -0.03], turn: 20, create: createIcedMatcha },
  { name: 'lamp', at: [0.6, TOP, -0.2] },
  { name: 'plant', at: [-0.37, TOP, -0.2], turn: 30 },
  { name: 'chair', at: [-0.2, 0, 0.6], turn: 200 },
  // Travel, photography and skiing
  { name: 'postcards', at: [0.57, TOP, 0.22], create: createPostcards },
  { name: 'camera', at: [0.55, TOP, 0.03], turn: 10, create: createCamera },
  { name: 'camel', at: [-0.35, TOP, -0.02], turn: 14, scale: 1.2 },
  { name: 'globe', at: [-0.6, TOP, -0.2], turn: 0 },
  { name: 'trail-map', at: [-0.59, TOP, 0.225], turn: 8, create: createTrailMap },
  { name: 'mini-skis', at: [0.73, TOP, -0.02], turn: 14, create: createMiniSkis },
];

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function loadItem({ name, at, turn = 0, scale = 1, create = null }) {
  const item = create
    ? await create()
    : (await loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`)).scene;
  item.name = name;
  item.position.set(...at);
  item.scale.setScalar(scale);
  item.rotation.y = THREE.MathUtils.degToRad(turn);
  item.traverse((object) => {
    // Clear things like glass don't cast a solid shadow.
    object.castShadow = object.isMesh && !object.material.transparent;
    object.receiveShadow = object.isMesh;
  });
  return item;
}

// Black border around the picture, as a fraction of the picture's size.
const BORDER = 0.1;

// What the computer shows from a distance: the same teal and taskbar as the
// HTML desktop that fades in on top of it, with the thin black border that old
// monitors had around the picture.
function createScreenMaterial() {
  const width = 1200;
  const height = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = width * (1 + 2 * BORDER);
  canvas.height = height * (1 + 2 * BORDER);
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#070b0b';
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.translate(width * BORDER, height * BORDER);
  draw.fillStyle = '#008080';
  draw.fillRect(0, 0, width, height);
  draw.fillStyle = '#c0c0c0';
  draw.fillRect(0, 948, width, 52);
  draw.fillStyle = '#ffffff';
  draw.fillRect(0, 949, width, 2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // Unlit and not tone mapped, so its colors match the HTML exactly.
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

// The picture is a flat rectangle just behind the curved glass. The camera
// flies to this rectangle and the HTML desktop covers it. Measured by eye for
// this computer model, so adjust it if the model is ever swapped.
const PICTURE = { width: 0.301, height: 0.2516, at: [0, 0.3134, 0.1077] };

// Project the picture onto the curved glass as seen from where the camera
// stops, so nothing appears to shift when the HTML desktop takes over.
function addPicture(computer) {
  const [x, y, z] = PICTURE.at;
  const area = new THREE.Mesh(new THREE.PlaneGeometry(PICTURE.width, PICTURE.height));
  area.name = 'picture';
  area.visible = false;
  area.position.set(x, y, z);
  computer.add(area);
  computer.updateMatrixWorld(true);

  const glass = computer.getObjectByName('screen');
  const toPicture = area.matrixWorld.clone().invert().multiply(glass.matrixWorld);
  const eye = arrivalDistance(PICTURE, 4 / 3);
  const vertices = glass.geometry.getAttribute('position');
  const uv = new Float32Array(vertices.count * 2);
  const point = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i += 1) {
    point.fromBufferAttribute(vertices, i).applyMatrix4(toPicture);
    const scale = eye / (eye - point.z);
    uv[i * 2] = (point.x * scale) / PICTURE.width / (1 + 2 * BORDER) + 0.5;
    uv[i * 2 + 1] = (point.y * scale) / PICTURE.height / (1 + 2 * BORDER) + 0.5;
  }
  glass.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  glass.material = createScreenMaterial();
  glass.castShadow = false;
}

// Paint the fabric shade as if lit from inside: brightest next to the bulb.
function lightUpShade(shade, bulbHeight) {
  const vertices = shade.geometry.getAttribute('position');
  const colors = new Float32Array(vertices.count * 3);
  const bright = new THREE.Color(0xffdca6);
  const dim = new THREE.Color(0xc9793a);
  const color = new THREE.Color();
  const point = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i += 1) {
    point.fromBufferAttribute(vertices, i).applyMatrix4(shade.matrixWorld);
    const distance = Math.min(Math.abs(point.y - bulbHeight) / 0.11, 1);
    color.lerpColors(bright, dim, distance ** 1.5).toArray(colors, i * 3);
  }
  shade.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shade.material = new THREE.MeshBasicMaterial({
    map: shade.material.map,
    vertexColors: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function addLampLight(lamp) {
  // The light sits inside the lamp, so the lamp must not shade it.
  lamp.traverse((object) => {
    object.castShadow = false;
  });
  lamp.updateMatrixWorld(true);

  const bulb = lamp.getObjectByName('bulb');
  bulb.material = new THREE.MeshBasicMaterial({ color: 0xffe7c2, toneMapped: false });
  const center = new THREE.Box3().setFromObject(bulb).getCenter(new THREE.Vector3());
  lightUpShade(lamp.getObjectByName('shade'), center.y);
  lightUpShade(lamp.getObjectByName('shade-inside'), center.y);

  // Pool of light under the shade
  const position = lamp.worldToLocal(center);
  const light = new THREE.SpotLight(0xffb46b, 1.9, 0, 1.12, 0.8);
  light.name = 'lamp-light';
  light.position.copy(position);
  light.target.position.set(position.x, 0, position.z);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.near = 0.03;
  light.shadow.camera.far = 3;
  light.shadow.bias = -0.002;
  light.shadow.normalBias = 0.012;
  light.shadow.radius = 4;

  // Softer light passing through the fabric
  const glow = new THREE.PointLight(0xffa860, 0.4, 2.5);
  glow.position.copy(position);
  lamp.add(light, light.target, glow);
}

// The screen lights up the keyboard, desk and chair, and has a soft halo.
// Returns a function to call every frame.
function addScreenGlow(desk, computer) {
  const [x, y, z] = PICTURE.at;
  const light = new THREE.SpotLight(0x45e6e0, 1.8, 3, 1.3, 1);
  light.name = 'screen-light';
  light.position.set(x, y, z + 0.03);
  light.target.position.set(x, y - 0.3, z + 1);
  computer.add(light, light.target);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const draw = canvas.getContext('2d');
  const gradient = draw.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 10; i += 1) {
    const strength = (1 - i / 10) ** 2.2;
    gradient.addColorStop(i / 10, `rgba(70, 225, 220, ${strength})`);
  }
  draw.fillStyle = gradient;
  draw.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  halo.name = 'halo';
  halo.scale.set(1.25, 1.1, 1);
  halo.raycast = () => {}; // never blocks clicks on the computer
  desk.add(halo);

  const picture = computer.getObjectByName('picture');
  const screen = computer.getObjectByName('screen');
  const toCamera = new THREE.Vector3();
  return (camera, flightProgress) => {
    desk.worldToLocal(picture.getWorldPosition(halo.position));
    toCamera.copy(camera.position).sub(halo.position).normalize();
    // The halo fades when seen from the side and is gone from behind. Both it
    // and the extra brightness end on arrival, to match the HTML desktop.
    const facing = THREE.MathUtils.smoothstep(toCamera.z, -0.05, 0.75);
    halo.material.opacity = 0.42 * facing * (1 - flightProgress);
    screen.material.color.setScalar(THREE.MathUtils.lerp(1.55, 1, flightProgress));
  };
}

// Loads everything and places it so the middle of the table and computer is at
// the origin, where the camera looks.
export async function loadDesk() {
  const essential = Promise.all([createTable(), loadItem(COMPUTER)]);
  // A missing mug shouldn't break the site, so skip clutter that fails to load.
  const clutter = Promise.all(
    CLUTTER.map((item) =>
      loadItem(item).catch((error) => {
        console.error(`Could not load ${item.name}`, error);
        return null;
      }),
    ),
  );
  const [table, computer] = await essential;
  const contents = new THREE.Group();
  contents.add(table, computer, ...(await clutter).filter(Boolean));
  addPicture(computer);

  const lamp = contents.getObjectByName('lamp');
  if (lamp) addLampLight(lamp);

  const bounds = new THREE.Box3().setFromObject(table).expandByObject(computer);
  contents.position.y = -(bounds.min.y + bounds.max.y) / 2;

  const desk = new THREE.Group();
  desk.name = 'desk';
  desk.add(contents);
  // The camera flight measures the picture's position before the first frame.
  desk.updateMatrixWorld(true);
  return {
    desk,
    radius: bounds.getBoundingSphere(new THREE.Sphere()).radius,
    updateGlow: addScreenGlow(desk, computer),
  };
}
