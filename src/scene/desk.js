import * as THREE from 'three';

// Placeholder desk made of simple shapes. Units are roughly meters.
// The shapes get swapped for real models in step 4.

const DESK_TOP = 0.74; // height of the desk surface

function part(geometry, color, [x, y, z], extra = {}) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const box = (w, h, d, color, position, extra) =>
  part(new THREE.BoxGeometry(w, h, d), color, position, extra);

const cylinder = (top, bottom, h, color, position, extra) =>
  part(new THREE.CylinderGeometry(top, bottom, h, 24), color, position, extra);

function group(name, position, ...parts) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...position);
  g.add(...parts);
  return g;
}

function createTable() {
  const wood = 0x8a5a3a;
  const darkWood = 0x6e452b;
  return group(
    'table',
    [0, 0, 0],
    box(1.6, 0.05, 0.8, wood, [0, DESK_TOP - 0.025, 0]),
    box(0.06, 0.69, 0.06, darkWood, [-0.74, 0.345, 0.34]),
    box(0.06, 0.69, 0.06, darkWood, [-0.74, 0.345, -0.34]),
    // Drawer unit on the right
    box(0.4, 0.69, 0.7, darkWood, [0.56, 0.345, 0]),
    ...[0.13, 0.35, 0.57].flatMap((y) => [
      box(0.36, 0.19, 0.02, wood, [0.56, y, 0.355]),
      box(0.1, 0.02, 0.02, 0xc9a86a, [0.56, y, 0.372]),
    ]),
  );
}

function createComputer() {
  const beige = 0xd8cfb8;
  // Unlit, so its teal matches the HTML desktop that fades in on top of it.
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.27, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x008080 }),
  );
  screen.name = 'screen';
  screen.position.set(0, 0.34, 0.176);
  return group(
    'computer',
    [0, DESK_TOP, -0.1],
    box(0.5, 0.12, 0.42, beige, [0, 0.06, 0]), // case, lying flat
    box(0.14, 0.015, 0.01, 0x4a463c, [0.14, 0.07, 0.212]), // floppy slot
    cylinder(0.14, 0.16, 0.03, 0xb9b09a, [0, 0.13, 0.02]), // monitor stand
    box(0.46, 0.38, 0.1, beige, [0, 0.33, 0.12]), // monitor front
    box(0.36, 0.3, 0.26, 0xc6bda6, [0, 0.33, -0.06]), // monitor back
    screen,
  );
}

function createClutter() {
  const leaf = { flatShading: true };
  return [
    group('keyboard', [-0.03, DESK_TOP, 0.25],
      box(0.44, 0.025, 0.15, 0xd8cfb8, [0, 0.0125, 0]),
      box(0.41, 0.012, 0.12, 0xb9b09a, [0, 0.03, 0])),
    group('mouse', [0.28, DESK_TOP, 0.26],
      box(0.06, 0.03, 0.1, 0xd8cfb8, [0, 0.015, 0])),
    group('plant', [-0.6, DESK_TOP, -0.15],
      cylinder(0.08, 0.06, 0.13, 0xb5633c, [0, 0.065, 0]),
      part(new THREE.IcosahedronGeometry(0.12, 0), 0x4f8a4a, [0, 0.23, 0], leaf),
      part(new THREE.IcosahedronGeometry(0.08, 0), 0x63a35c, [0.07, 0.33, 0.02], leaf),
      part(new THREE.IcosahedronGeometry(0.07, 0), 0x3f7440, [-0.07, 0.32, -0.02], leaf)),
    group('mug', [-0.42, DESK_TOP, 0.2],
      cylinder(0.04, 0.036, 0.09, 0xc7473f, [0, 0.045, 0]),
      box(0.03, 0.045, 0.012, 0xc7473f, [-0.05, 0.047, 0])),
    group('lamp', [0.6, DESK_TOP, -0.2],
      cylinder(0.08, 0.09, 0.025, 0x2f3b4a, [0, 0.0125, 0]),
      cylinder(0.012, 0.012, 0.36, 0x2f3b4a, [0, 0.2, 0]),
      cylinder(0.06, 0.12, 0.14, 0xe8b04a, [0, 0.42, 0], {
        emissive: 0xffa640,
        emissiveIntensity: 0.5,
      })),
    group('books', [0.56, DESK_TOP, 0.16],
      box(0.2, 0.035, 0.15, 0x3c5a80, [0, 0.0175, 0]),
      box(0.18, 0.03, 0.14, 0xa8443a, [0.005, 0.05, 0])),
  ];
}

// Returns the desk with its middle (halfway up, under the center of the
// tabletop) at the origin, so the camera can simply orbit around (0, 0, 0).
export function createDesk() {
  const contents = new THREE.Group();
  contents.add(createTable(), createComputer(), ...createClutter());

  const bounds = new THREE.Box3().setFromObject(contents);
  contents.position.y = -(bounds.min.y + bounds.max.y) / 2;

  const desk = new THREE.Group();
  desk.name = 'desk';
  desk.add(contents);
  return desk;
}
