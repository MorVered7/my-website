import * as THREE from 'three';
import { person } from '../content.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Small personal objects built from simple shapes. Their artwork lives in
// public/textures/, so swapping a picture there changes the object.

async function loadArtwork(file) {
  const texture = await new THREE.TextureLoader().loadAsync(
    `${import.meta.env.BASE_URL}textures/${file}`,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A soft dark patch where an object touches the desk, so it doesn't seem to
// hover. Width and depth are the size of the object's base.
function createContactShadow(width, depth) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const draw = canvas.getContext('2d');
  const fade = draw.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0.8)');
  fade.addColorStop(0.55, 'rgba(0, 0, 0, 0.55)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  draw.fillStyle = fade;
  draw.fillRect(0, 0, size, size);

  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.5, depth * 1.5 + 0.012).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  patch.position.y = 0.0005;
  return patch;
}

const SKI = { length: 0.24, width: 0.027, thickness: 0.0022 };

// One ski standing on its tail with its top facing +z: wide at the tip and
// tail, narrower in the middle, rounded at both ends, with a curved-up tip.
function createSkiGeometry() {
  const steps = 200;
  const positions = [];
  const uvs = [];
  const topFaces = [];
  const otherFaces = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps; // 0 = tail, 1 = tip
    const sidecut = 0.76 + 0.24 * Math.abs(2 * t - 0.96) ** 2;
    const tipEnd = Math.min((1 - t) / 0.06, 1);
    const tailEnd = Math.min(t / 0.025, 1);
    const roundness = Math.sqrt(1 - (1 - tipEnd) ** 2) * (0.6 + 0.4 * Math.sqrt(tailEnd));
    const half = (SKI.width / 2) * Math.min(sidecut, 1) * Math.max(roundness, 0.02);
    const bend = 0.016 * Math.max((t - 0.82) / 0.18, 0) ** 2
      + 0.003 * Math.max((0.08 - t) / 0.08, 0) ** 2;
    const y = t * SKI.length;
    const u = half / SKI.width;
    // Corners: top left, top right, base right, base left
    positions.push(-half, y, bend + SKI.thickness, half, y, bend + SKI.thickness);
    positions.push(half, y, bend, -half, y, bend);
    uvs.push(0.5 - u, t, 0.5 + u, t, 0.5 + u, t, 0.5 - u, t);

    if (i === steps) break;
    for (let side = 0; side < 4; side += 1) {
      const a = i * 4 + side;
      const b = i * 4 + ((side + 1) % 4);
      (side === 0 ? topFaces : otherFaces).push(a, b, b + 4, a, b + 4, a + 4);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex([...topFaces, ...otherFaces]);
  geometry.addGroup(0, topFaces.length, 0);
  geometry.addGroup(topFaces.length, otherFaces.length, 1);
  // Separate the faces so the thin edges stay crisp.
  const crisp = geometry.toNonIndexed();
  crisp.computeVertexNormals();
  return crisp;
}

function createBinding() {
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5 });
  const light = new THREE.MeshStandardMaterial({ color: 0xe9e9e6, roughness: 0.5 });
  const binding = new THREE.Group();
  const add = (width, height, depth, material, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(0, y, z);
    binding.add(mesh);
  };
  add(0.013, 0.014, 0.007, dark, 0.125, 0.005); // toe
  add(0.009, 0.006, 0.004, light, 0.127, 0.0095);
  add(0.013, 0.018, 0.008, dark, 0.085, 0.005); // heel
  add(0.009, 0.007, 0.004, light, 0.081, 0.0105);
  return binding;
}

// A miniature pair of Line Pandora 94s on a little wooden stand.
export async function createMiniSkis() {
  const artwork = await loadArtwork('ski-top.webp');
  const materials = [
    new THREE.MeshStandardMaterial({ map: artwork, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.4 }),
  ];
  const geometry = createSkiGeometry();
  const figurine = new THREE.Group();
  figurine.add(createContactShadow(0.092, 0.044));

  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.018, 0.044),
    new THREE.MeshStandardMaterial({ color: 0x5a3d28, roughness: 0.6 }),
  );
  stand.position.y = 0.009;
  figurine.add(stand);

  for (const side of [-1, 1]) {
    const ski = new THREE.Group();
    ski.add(new THREE.Mesh(geometry, materials), createBinding());
    ski.position.set(side * 0.018, 0.014, 0);
    ski.rotation.set(-0.06, 0, side * -0.05);
    figurine.add(ski);
  }
  return figurine;
}

// A paper trail map, unfolded but still showing its creases.
export async function createTrailMap() {
  const panels = 4;
  const geometry = new THREE.PlaneGeometry(0.36, 0.24, panels, 1);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const crease = i % (panels + 1);
    position.setY(i, crease % 2 === 1 ? 0.012 : 0.0015);
  }
  const folded = geometry.toNonIndexed();
  folded.computeVertexNormals();
  const map = new THREE.Group();
  map.add(
    new THREE.Mesh(
      folded,
      new THREE.MeshStandardMaterial({
        map: await loadArtwork('trail-map.webp'),
        roughness: 0.75,
        side: THREE.DoubleSide,
      }),
    ),
  );
  return map;
}

// The travel postcards, spread out on the desk: position and turn in degrees.
const POSTCARDS = [
  { file: 'postcard-rome.webp', at: [-0.1, -0.065], turn: 9 },
  { file: 'postcard-paris.webp', at: [0.085, -0.055], turn: -6 },
  { file: 'postcard-marrakesh.webp', at: [-0.075, 0.06], turn: -7 },
  { file: 'postcard-nice.webp', at: [0.105, 0.07], turn: 11 },
];

export async function createPostcards() {
  const pictures = await Promise.all(POSTCARDS.map(({ file }) => loadArtwork(file)));
  const geometry = new THREE.BoxGeometry(0.165, 0.0008, 0.107);
  const paper = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.9 });
  const postcards = new THREE.Group();
  POSTCARDS.forEach(({ at: [x, z], turn }, i) => {
    const front = new THREE.MeshStandardMaterial({ map: pictures[i], roughness: 0.6 });
    // Box sides in order: right, left, top, bottom, front, back
    const card = new THREE.Mesh(geometry, [paper, paper, front, paper, paper, paper]);
    card.position.set(x, 0.0006 + i * 0.0012, z);
    card.rotation.y = THREE.MathUtils.degToRad(turn);
    postcards.add(card);
  });
  return postcards;
}

// A gray Canon PowerShot ELPH 330 HS, standing on its base with the lens
// facing +z. Slightly larger than life so it reads well from a distance.
export async function createCamera() {
  const [lettering, lensFace] = await Promise.all([
    loadArtwork('camera-front.webp'),
    loadArtwork('camera-lens.webp'),
  ]);
  const width = 0.097;
  const height = 0.057;
  const depth = 0.021;
  const front = depth / 2;

  const gray = new THREE.MeshStandardMaterial({ color: 0xa6a9ae, metalness: 0.2, roughness: 0.42 });
  const darkGray = new THREE.MeshStandardMaterial({ color: 0x6b6e73, metalness: 0.3, roughness: 0.35 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xd9dbde, metalness: 0.8, roughness: 0.25 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.2 });

  const camera = new THREE.Group();
  camera.add(createContactShadow(width, depth));
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    camera.add(mesh);
    return mesh;
  };
  // A round part facing the front
  const disc = (radius, thickness, material, x, y, z) => {
    const geometry = new THREE.CylinderGeometry(radius, radius, thickness, 64);
    return add(geometry.rotateX(Math.PI / 2), material, x, y, z + thickness / 2);
  };

  add(new RoundedBoxGeometry(width, height, depth, 5, 0.0055), gray, 0, height / 2, 0);

  const label = new THREE.MeshStandardMaterial({
    map: lettering, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2,
  });
  add(new THREE.PlaneGeometry(width, height), label, 0, height / 2, front + 0.0002);

  const lensX = 0.007;
  const lensY = height / 2 - 0.0005;
  disc(0.0262, 0.0016, silver, lensX, lensY, front);
  disc(0.0255, 0.0022, gray, lensX, lensY, front);
  disc(0.0206, 0.0045, darkGray, lensX, lensY, front);
  disc(0.0182, 0.0068, black, lensX, lensY, front);
  add(
    new THREE.CircleGeometry(0.0172, 64),
    new THREE.MeshStandardMaterial({ map: lensFace, roughness: 0.25 }),
    lensX, lensY, front + 0.007,
  );

  add(new RoundedBoxGeometry(0.019, 0.0048, 0.0016, 2, 0.0006), glass, 0.0315, height - 0.0052, front);
  disc(0.0015, 0.0006, glass, 0.031, height - 0.0115, front);

  // Shutter button with its zoom ring, then the power button
  add(new THREE.CylinderGeometry(0.0062, 0.0066, 0.003, 32), darkGray, -0.028, height + 0.001, 0);
  add(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0022, 32), silver, -0.028, height + 0.0028, 0);
  add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0014, 24), silver, -0.013, height + 0.0002, 0);

  // Screen and buttons on the back
  add(new RoundedBoxGeometry(0.066, 0.049, 0.001, 2, 0.0004), black, 0.0125, height / 2, -front);
  for (const y of [0.019, 0.046]) {
    const button = new THREE.CylinderGeometry(0.0026, 0.0026, 0.001, 20).rotateX(Math.PI / 2);
    add(button, darkGray, -0.034, y, -front);
  }
  const wheel = new THREE.CylinderGeometry(0.0078, 0.0078, 0.0012, 32).rotateX(Math.PI / 2);
  add(wheel, silver, -0.034, 0.032, -front);

  camera.scale.setScalar(1.15);
  return camera;
}

// An iced matcha latte: milk at the bottom, green tea on top, ice and a straw.
export async function createIcedMatcha() {
  const drink = new THREE.Group();
  drink.add(createContactShadow(0.066, 0.066));
  const height = 0.135;
  const radiusAt = (y) => 0.031 + (y / height) * 0.008; // inside of the glass
  const fill = 0.112;
  const base = 0.008;

  const liquid = await loadArtwork('matcha.webp');
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusAt(fill), radiusAt(base), fill - base, 48, 1, true),
    new THREE.MeshStandardMaterial({ map: liquid, roughness: 0.35 }),
  );
  body.position.y = (fill + base) / 2;
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(radiusAt(fill), 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x769f3c, roughness: 0.3 }),
  );
  surface.position.y = fill;
  drink.add(body, surface);

  const ice = new THREE.MeshStandardMaterial({ color: 0xdcebd0, roughness: 0.12 });
  const cube = new RoundedBoxGeometry(0.022, 0.022, 0.022, 3, 0.004);
  for (const [x, y, z, turn, tilt] of [
    [-0.014, 0.004, 0.010, 0.4, 0.3],
    [0.015, 0.003, 0.007, 1.1, -0.35],
    [-0.002, 0.005, -0.016, 0.1, 0.5],
  ]) {
    const mesh = new THREE.Mesh(cube, ice);
    mesh.position.set(x, fill + y, z);
    mesh.rotation.set(tilt, turn, tilt * 0.7);
    drink.add(mesh);
  }

  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0038, 0.0038, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0xf7f3e6, roughness: 0.5 }),
  );
  straw.position.set(0.016, fill + 0.035, -0.008);
  straw.rotation.set(-0.08, 0, -0.2);
  drink.add(straw);

  // The glass: outside wall, rim, inside wall and a thick bottom
  const wall = 0.0018;
  const outline = [
    [0, 0], [radiusAt(0) + wall - 0.002, 0], [radiusAt(0) + wall, 0.002],
    [radiusAt(height) + wall, height - 0.001], [radiusAt(height) + wall / 2, height],
    [radiusAt(height), height - 0.001], [radiusAt(base) + 0.0003, base],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(
    new THREE.LatheGeometry(outline, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0xf2fbff,
      transparent: true,
      opacity: 0.2,
      roughness: 0.04,
      clearcoat: 1,
      depthWrite: false,
    }),
  );
  drink.add(glass);
  return drink;
}

const CERAMIC = '#efe6d6';

// The front of the nameplate, with the name from content.js.
function drawNameplate(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * height) / width);
  const draw = canvas.getContext('2d');
  draw.fillStyle = CERAMIC;
  draw.fillRect(0, 0, canvas.width, canvas.height);

  // Long names get smaller letters.
  const font = (size) => `600 ${size}px Georgia, "Times New Roman", serif`;
  const room = canvas.width - 110;
  let size = canvas.height * 0.6;
  draw.font = font(size);
  size *= Math.min(1, room / draw.measureText(person.name).width);
  draw.font = font(size);
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.fillStyle = '#23282e';
  draw.fillText(person.name, canvas.width / 2, canvas.height * 0.53);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A desk nameplate: one wedge of cream ceramic, like the lamp and the plant
// pot, with the name on its sloping front.
export function createNameplate() {
  const width = 0.25;
  const height = 0.05;
  const bottomFront = 0.021;
  const topFront = -0.004;
  const bevel = 0.0015;

  const profile = new THREE.Shape();
  profile.moveTo(-0.021, 0);
  profile.lineTo(bottomFront, 0);
  profile.lineTo(topFront, height);
  profile.lineTo(-0.012, height);
  const wedge = new THREE.Mesh(
    new THREE.ExtrudeGeometry(profile, {
      depth: width, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
    })
      .translate(0, bevel, -width / 2)
      .rotateY(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: CERAMIC, roughness: 0.35 }),
  );

  const slope = bottomFront - topFront;
  const faceWidth = width - 0.004;
  const faceHeight = Math.hypot(slope, height) - 0.004;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(faceWidth, faceHeight),
    new THREE.MeshStandardMaterial({
      map: drawNameplate(faceWidth, faceHeight),
      roughness: 0.35,
    }),
  );
  const tilt = Math.atan2(slope, height);
  const lift = bevel + 0.0003; // just in front of the wedge
  face.rotation.x = -tilt;
  face.position.set(
    0,
    height / 2 + bevel + Math.sin(tilt) * lift,
    (bottomFront + topFront) / 2 + Math.cos(tilt) * lift,
  );

  const nameplate = new THREE.Group();
  nameplate.add(createContactShadow(width, 0.042), wedge, face);
  return nameplate;
}
