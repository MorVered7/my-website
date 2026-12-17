import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// A slim mid-century desk built from simple shapes and a real walnut texture,
// so its size and color are easy to change here. Units are meters.
export const TABLE_HEIGHT = 0.76;
const WIDTH = 1.6;
const DEPTH = 0.8;
const TOP_THICKNESS = 0.03;

const CASE = { width: 1.34, height: 0.11, depth: 0.62 };
const WOOD_TINT = 0xbdb09c; // multiplied with the texture
const WOOD_TILE = 0.9; // meters covered by one repeat of the texture

// Lay the texture on a part at real-world scale, with the grain along an axis.
function applyWoodGrain(geometry, grain, offset) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const p = { x: position.getX(i), y: position.getY(i), z: position.getZ(i) };
    const n = {
      x: Math.abs(normal.getX(i)),
      y: Math.abs(normal.getY(i)),
      z: Math.abs(normal.getZ(i)),
    };
    const across = ['x', 'y', 'z']
      .filter((axis) => axis !== grain)
      .sort((a, b) => n[a] - n[b])[0];
    uv[i * 2] = p[across] / WOOD_TILE + offset;
    uv[i * 2 + 1] = p[grain] / WOOD_TILE + offset * 1.7;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

async function loadWood() {
  const loader = new THREE.TextureLoader().setPath(`${import.meta.env.BASE_URL}textures/`);
  const [map, roughnessMap] = await Promise.all([
    loader.loadAsync('walnut.webp'),
    loader.loadAsync('walnut-rough.webp'),
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [map, roughnessMap]) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
  }
  return new THREE.MeshStandardMaterial({ map, roughnessMap, color: WOOD_TINT });
}

export async function createTable() {
  const wood = await loadWood();
  const gap = new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 1 });
  const knob = new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 0.5 });
  const table = new THREE.Group();
  table.name = 'table';

  let parts = 0;
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    table.add(mesh);
    return mesh;
  };
  const addWood = (width, height, depth, radius, x, y, z) => {
    parts += 1;
    const geometry = new RoundedBoxGeometry(width, height, depth, 3, radius);
    return add(applyWoodGrain(geometry, 'x', parts * 0.37), wood, x, y, z);
  };

  addWood(WIDTH, TOP_THICKNESS, DEPTH, 0.01, 0, TABLE_HEIGHT - TOP_THICKNESS / 2, 0);

  const caseY = TABLE_HEIGHT - TOP_THICKNESS - CASE.height / 2;
  const front = CASE.depth / 2;
  addWood(CASE.width, CASE.height, CASE.depth, 0.004, 0, caseY, 0);

  // Two drawers, with a dark line around each front
  const drawerWidth = CASE.width / 2 - 0.02;
  for (const side of [-1, 1]) {
    const x = (side * CASE.width) / 4;
    add(
      new THREE.BoxGeometry(drawerWidth + 0.008, CASE.height - 0.016, 0.002),
      gap, x, caseY, front + 0.001,
    );
    addWood(drawerWidth, CASE.height - 0.024, 0.012, 0.003, x, caseY, front + 0.006);
    add(new THREE.SphereGeometry(0.013, 20, 14), knob, x, caseY, front + 0.022);
  }

  // Tapered legs that lean outward
  const legHeight = TABLE_HEIGHT - TOP_THICKNESS - CASE.height;
  const lean = 0.12;
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      parts += 1;
      const geometry = new THREE.CylinderGeometry(0.026, 0.014, legHeight * 1.02, 20);
      const leg = add(
        applyWoodGrain(geometry, 'y', parts * 0.37), wood,
        sideX * (CASE.width / 2 - 0.03), legHeight / 2, sideZ * (CASE.depth / 2 - 0.03),
      );
      leg.rotation.set(-sideZ * lean, 0, sideX * lean);
    }
  }
  return table;
}
