import './desktop.css';
import { desktopScale } from './look.js';
import { escapeHtml } from '../content-html.js';
import { desktopPrograms, programs, startMenuPrograms } from './programs.js';
import { createTaskbar } from './taskbar.js';
import { createWindowManager } from './windows.js';

const HINT_DELAY = 600; // long enough to tell one click from a double-click
const HINT_SECONDS = 4;

function createIcons({ onOpen }) {
  const list = document.createElement('ul');
  list.className = 'icons';
  list.innerHTML = desktopPrograms.map(({ id, name, icon }) => `
    <li><button type="button" data-program="${id}">
      <img src="${icon}" alt="" draggable="false" /><span>${escapeHtml(name)}</span>
    </button></li>
  `).join('');

  // Not everyone remembers double-clicking, so one click brings up a reminder.
  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.setAttribute('role', 'status');
  hint.hidden = true;
  let hintTimer;
  let knowsHow = false;

  function showHint(button) {
    hint.textContent = 'Double-click to open';
    hint.style.top = `${button.offsetTop + button.offsetHeight / 2}px`;
    hint.hidden = false;
    hintTimer = setTimeout(hideHint, HINT_SECONDS * 1000);
  }

  function hideHint() {
    clearTimeout(hintTimer);
    hint.hidden = true;
  }

  function open(button) {
    knowsHow = true;
    hideHint();
    onOpen(programs.find(({ id }) => id === button.dataset.program));
  }

  let pointerType = 'mouse';
  list.addEventListener('pointerdown', (event) => {
    pointerType = event.pointerType;
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    button.focus({ preventScroll: true }); // Safari doesn't do this by itself
    // A tap or the Enter key opens right away. (detail is 0 for keys.)
    if (event.detail === 0 || pointerType !== 'mouse') {
      open(button);
    } else if (!knowsHow) {
      hideHint();
      hintTimer = setTimeout(showHint, HINT_DELAY, button);
    }
  });
  list.addEventListener('dblclick', (event) => {
    const button = event.target.closest('button');
    if (button && pointerType === 'mouse') open(button);
  });

  return { list, hint, hideHint };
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

  workspace.append(icons.list, icons.hint);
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
    },
    hide() {
      taskbar.closeMenu();
      icons.hideHint();
      element.classList.remove('open');
      element.inert = true;
    },
  };
}
