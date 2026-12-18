import './desktop.css';
import { desktopScale } from './look.js';
import { escapeHtml } from '../content-html.js';
import { desktopPrograms, programs, startMenuPrograms } from './programs.js';
import { createTaskbar } from './taskbar.js';
import { createWindowManager } from './windows.js';

function createIcons({ onOpen }) {
  const list = document.createElement('ul');
  list.className = 'icons';
  list.innerHTML = desktopPrograms.map(({ id, name, icon }) => `
    <li><button type="button" data-program="${id}">
      <img src="${icon}" alt="" draggable="false" /><span>${escapeHtml(name)}</span>
    </button></li>
  `).join('');

  // One click opens, like the web, not two like 1998: visitors shouldn't need
  // to know the old rules to see the projects.
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    onOpen(programs.find(({ id }) => id === button.dataset.program));
  });

  return { list };
}

// The retro desktop: ordinary HTML placed exactly over the 3D computer's screen.
export function createDesktop({ onShutDown }) {
  const element = document.createElement('section');
  element.id = 'desktop';
  element.setAttribute('aria-label', 'Computer desktop');
  element.tabIndex = -1;
  element.inert = true;

  const workspace = document.createElement('div');
  workspace.className = 'workspace';

  let scale = 1;
  let welcomed = false;
  const windows = createWindowManager({
    area: workspace,
    programs,
    getScale: () => scale,
    onChange: () => taskbar.showWindows(windows.list()),
  });
  const taskbar = createTaskbar({
    programs: startMenuPrograms,
    onOpen: windows.open,
    onToggleWindow: windows.toggle,
    onShutDown() {
      windows.closeAll();
      onShutDown();
    },
  });
  const icons = createIcons({ onOpen: windows.open });

  workspace.append(icons.list);
  element.append(workspace, taskbar.element);
  document.body.append(element);

  element.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.start-menu, .start')) taskbar.closeMenu();
    if (!event.target.closest('.window, .taskbar')) windows.deactivate();
  });

  function place({ left, top, width, height }) {
    scale = desktopScale({ width, height });
    Object.assign(element.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width / scale}px`,
      height: `${height / scale}px`,
      transform: `scale(${scale})`,
    });
    windows.keepInside();
  }

  return {
    place,
    closeMenu: taskbar.closeMenu,
    show(rect) {
      place(rect);
      element.inert = false;
      element.classList.add('open');
      element.focus({ preventScroll: true });
      // First visit: say hello and point the way.
      if (!welcomed) {
        welcomed = true;
        windows.open(programs.find(({ id }) => id === 'welcome'));
      }
    },
    hide() {
      taskbar.closeMenu();
      element.classList.remove('open');
      element.inert = true;
    },
  };
}
