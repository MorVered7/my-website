import { escapeHtml } from '../content-html.js';

// Opens, moves, stacks, minimizes and closes the windows on the retro desktop.

const TITLE_BAR = 24; // always kept inside the desktop
const REACHABLE = 80; // how much of a window's width must stay on the desktop
const FIRST_SPOT = { left: 112, top: 24 }; // just right of the icons
const CASCADE = 26; // each new window opens a little lower and to the right

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

// area: the element that holds the windows.
// getScale(): how much the desktop is enlarged on the visitor's screen.
// onChange(): a window opened, closed, or changed state.
// programs: every program, so one window can open another by id.
export function createWindowManager({ area, programs, getScale, onChange }) {
  const open = []; // in the order they were opened
  let active = null;
  let topLayer = 0;
  let openedCount = 0;

  const areaSize = () => ({ width: area.clientWidth, height: area.clientHeight });

  function moveTo(item, left, top) {
    const { width, height } = areaSize();
    item.left = clamp(left, REACHABLE - item.element.offsetWidth, width - REACHABLE);
    item.top = clamp(top, 0, Math.max(height - TITLE_BAR, 0));
    item.element.style.left = `${item.left}px`;
    item.element.style.top = `${item.top}px`;
  }

  function activate(item) {
    if (item === active) return;
    active = item;
    if (item) {
      topLayer += 1;
      item.element.style.zIndex = topLayer;
    }
    for (const each of open) {
      each.titleBar.classList.toggle('inactive', each !== active);
    }
    onChange();
  }

  function activateTopmost() {
    const visible = open.filter((item) => !item.minimized);
    visible.sort((a, b) => b.element.style.zIndex - a.element.style.zIndex);
    active = null;
    activate(visible[0] ?? null);
    visible[0]?.element.focus({ preventScroll: true });
    onChange();
  }

  function focus(item) {
    item.minimized = false;
    item.element.hidden = false;
    activate(item);
    item.element.focus({ preventScroll: true });
    onChange();
  }

  function minimize(item) {
    item.minimized = true;
    item.element.hidden = true;
    activateTopmost();
  }

  function toggleMaximized(item) {
    const maximized = item.element.classList.toggle('maximized');
    item.maximizeButton.setAttribute('aria-label', maximized ? 'Restore' : 'Maximize');
  }

  function close(item) {
    open.splice(open.indexOf(item), 1);
    item.element.remove();
    activateTopmost();
  }

  function openProgram(program) {
    focus(open.find((item) => item.program === program) ?? create(program));
  }

  function makeDraggable(item) {
    let grab = null;
    const { titleBar, element } = item;

    titleBar.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      if (element.classList.contains('maximized')) return;
      grab = { x: event.clientX, y: event.clientY, left: item.left, top: item.top };
      titleBar.setPointerCapture(event.pointerId);
    });
    titleBar.addEventListener('pointermove', (event) => {
      if (!grab) return;
      const scale = getScale();
      moveTo(
        item,
        grab.left + (event.clientX - grab.x) / scale,
        grab.top + (event.clientY - grab.y) / scale,
      );
    });
    titleBar.addEventListener('lostpointercapture', () => {
      grab = null;
    });
    titleBar.addEventListener('dblclick', (event) => {
      if (!event.target.closest('button')) toggleMaximized(item);
    });
  }

  function create(program) {
    const element = document.createElement('section');
    element.className = 'window';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-labelledby', `window-${program.id}`);
    element.tabIndex = -1;
    element.innerHTML = `
      <div class="title-bar">
        <img src="${program.icon}" alt="" draggable="false" />
        <div class="title-bar-text" id="window-${program.id}">${escapeHtml(program.name)}</div>
        <div class="title-bar-controls">
          <button type="button" aria-label="Minimize"></button>
          <button type="button" aria-label="Maximize"></button>
          <button type="button" aria-label="Close"></button>
        </div>
      </div>
      ${program.toolbar ? `<div class="toolbar">${program.toolbar}</div>` : ''}
      <div class="window-body ${program.className ?? ''}">${program.content}</div>
    `;
    const [minimizeButton, maximizeButton, closeButton] = element.querySelectorAll(
      '.title-bar-controls button',
    );
    const item = {
      program,
      element,
      maximizeButton,
      titleBar: element.querySelector('.title-bar'),
      minimized: false,
      left: 0,
      top: 0,
    };

    element.addEventListener('pointerdown', () => activate(item));
    element.addEventListener('focusin', () => activate(item));
    minimizeButton.addEventListener('click', () => minimize(item));
    maximizeButton.addEventListener('click', () => toggleMaximized(item));
    closeButton.addEventListener('click', () => close(item));
    makeDraggable(item);
    // Interactive programs wire up their own content.
    program.setup?.(element.querySelector('.window-body'), {
      open: (id) => openProgram(programs.find((each) => each.id === id)),
      close: () => close(item),
    });

    // Small desktops get smaller windows, fully in view.
    const { width, height } = areaSize();
    const ownWidth = Math.min(program.width, width - 8);
    const ownHeight = Math.min(program.height, height - 8);
    element.style.width = `${ownWidth}px`;
    element.style.height = `${ownHeight}px`;
    area.append(element);
    open.push(item);

    const step = (openedCount % 6) * CASCADE;
    openedCount += 1;
    moveTo(
      item,
      clamp(FIRST_SPOT.left + step, 0, width - ownWidth - 4),
      clamp(FIRST_SPOT.top + step, 0, height - ownHeight - 4),
    );
    return item;
  }

  return {
    // Every window, for the taskbar.
    list: () => open.map((item) => ({
      id: item.program.id,
      name: item.program.name,
      icon: item.program.icon,
      active: item === active,
    })),

    // A program has one window: opening it again brings that window forward.
    open: openProgram,

    // What a click on a taskbar button does.
    toggle(id) {
      const item = open.find(({ program }) => program.id === id);
      if (item === active) minimize(item);
      else focus(item);
    },

    deactivate: () => activate(null),

    closeAll() {
      for (const item of open) item.element.remove();
      open.length = 0;
      openedCount = 0;
      active = null;
      onChange();
    },

    // The desktop changed size, so bring back any window left outside it.
    keepInside() {
      for (const item of open) moveTo(item, item.left, item.top);
    },
  };
}
