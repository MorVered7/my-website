import * as THREE from 'three';
import { desktopScale, ICON, TASKBAR_HEIGHT } from '../desktop/look.js';
import { desktopPrograms } from '../desktop/programs.js';
import starIcon from '../desktop/icons/star.svg';

// Black border around the picture, as a fraction of the picture's size.
export const BORDER = 0.1;

const WIDTH = 1200;
const HEIGHT = 1000;

// The size of the picture in a typical laptop window. The HTML desktop picks
// its scale from its size in pixels, so this decides how big things look here.
const TYPICAL = { width: 864, height: 720 };

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function drawDesktop(draw, width, height) {
  draw.fillStyle = '#008080';
  draw.fillRect(0, 0, width, height);

  const taskbarTop = height - TASKBAR_HEIGHT;
  draw.fillStyle = '#c0c0c0';
  draw.fillRect(0, taskbarTop, width, TASKBAR_HEIGHT);
  draw.fillStyle = '#ffffff';
  draw.fillRect(0, taskbarTop + 1, width, 1);

  const font = '11px "Pixelated MS Sans Serif"';
  const [star, ...icons] = await Promise.all([
    loadImage(starIcon),
    ...desktopPrograms.map(({ icon }) => loadImage(icon)),
    document.fonts.load(font).catch(() => {}), // the fallback font is fine here
  ]);

  draw.imageSmoothingEnabled = false;
  draw.font = `${font}, Arial`;
  draw.textAlign = 'center';
  draw.fillStyle = '#ffffff';
  desktopPrograms.forEach(({ name }, i) => {
    const middle = ICON.left + ICON.width / 2;
    const top = ICON.top + i * ICON.height + 4;
    draw.drawImage(icons[i], middle - ICON.size / 2, top, ICON.size, ICON.size);
    draw.fillText(name, middle, top + ICON.size + 17);
  });

  draw.drawImage(star, 7, taskbarTop + 8, 16, 16);
  draw.fillStyle = '#222222';
  draw.textAlign = 'left';
  draw.font = `bold ${font}, Arial`;
  draw.fillText('Start', 27, taskbarTop + 20);
}

// What the computer shows from a distance: a picture of the HTML desktop that
// fades in on top of it, with the thin black border that old monitors had.
export function createScreenMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * (1 + 2 * BORDER);
  canvas.height = HEIGHT * (1 + 2 * BORDER);
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#070b0b';
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.translate(WIDTH * BORDER, HEIGHT * BORDER);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const desktopHeight = TYPICAL.height / desktopScale(TYPICAL);
  const enlarge = HEIGHT / desktopHeight;
  draw.scale(enlarge, enlarge);
  drawDesktop(draw, WIDTH / enlarge, desktopHeight)
    .catch((error) => console.warn('The monitor could not show its icons.', error))
    .finally(() => {
      map.needsUpdate = true;
    });

  // Unlit and not tone mapped, so its colors match the HTML exactly.
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}
