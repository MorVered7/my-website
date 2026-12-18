// Sizes shared by the HTML desktop and the picture of it on the 3D monitor, so
// both look the same. Keep them in step with desktop.css.
export const SYSTEM_NAME = 'Stargazer 98';
export const TASKBAR_HEIGHT = 30;
export const ICON = { size: 32, left: 4, top: 8, width: 96, height: 72 };

// The desktop is drawn at about this size and then enlarged to fill the
// monitor, the way old computers had few, large pixels.
const COMFORTABLE = { width: 640, height: 560 };

export function desktopScale({ width, height }) {
  const scale = Math.min(width / COMFORTABLE.width, height / COMFORTABLE.height);
  return Math.max(Math.floor(scale * 4) / 4, 1);
}
