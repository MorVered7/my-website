import starIcon from './icons/star.svg';
import powerIcon from './icons/power.svg';
import { escapeHtml } from '../content-html.js';
import { SYSTEM_NAME } from './look.js';

// The bar along the bottom: Start menu, one button per open window, and a clock.
export function createTaskbar({ programs, onOpen, onToggleWindow, onShutDown }) {
  const element = document.createElement('div');
  element.className = 'taskbar';
  element.innerHTML = `
    <div class="start-menu window" id="start-menu" hidden>
      <div class="start-menu-name" aria-hidden="true">${SYSTEM_NAME}</div>
      <ul>
        ${programs.map(({ id, name, icon }) => `
          <li><button type="button" data-program="${id}"><img src="${icon}" alt="" />${escapeHtml(name)}</button></li>
        `).join('')}
        <li class="divider"></li>
        <li><button type="button" class="shut-down"><img src="${powerIcon}" alt="" />Shut Down</button></li>
      </ul>
    </div>
    <button type="button" class="start" aria-expanded="false" aria-controls="start-menu">
      <img src="${starIcon}" alt="" />Start
    </button>
    <div class="tasks"></div>
    <time class="clock"></time>
  `;
  const startButton = element.querySelector('.start');
  const menu = element.querySelector('.start-menu');
  const menuButtons = [...menu.querySelectorAll('button')];
  const tasks = element.querySelector('.tasks');
  const clock = element.querySelector('.clock');

  function setMenuOpen(isOpen) {
    menu.hidden = !isOpen;
    startButton.setAttribute('aria-expanded', isOpen);
  }

  startButton.addEventListener('click', (event) => {
    setMenuOpen(menu.hidden);
    // Keyboard visitors go straight to the first line. (detail counts clicks.)
    if (!menu.hidden && event.detail === 0) menuButtons[0].focus();
  });

  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    setMenuOpen(false);
    if (button.classList.contains('shut-down')) onShutDown();
    else onOpen(programs.find(({ id }) => id === button.dataset.program));
  });

  menu.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = menuButtons.indexOf(document.activeElement) + step;
    menuButtons.at(next % menuButtons.length).focus();
  });

  tasks.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) onToggleWindow(button.dataset.window);
  });

  function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    clock.title = now.toLocaleDateString([], { dateStyle: 'full' });
    setTimeout(updateClock, 60_000 - (now.getTime() % 60_000));
  }
  updateClock();

  return {
    element,

    // Returns whether there was an open menu to close.
    closeMenu() {
      if (menu.hidden) return false;
      const hadFocus = menu.contains(document.activeElement);
      setMenuOpen(false);
      if (hadFocus) startButton.focus();
      return true;
    },

    // Reuses the existing buttons, so a click or keyboard focus on one survives.
    showWindows(windows) {
      const existing = new Map([...tasks.children].map((each) => [each.dataset.window, each]));
      for (const { id, name, icon, active } of windows) {
        let button = existing.get(id);
        existing.delete(id);
        if (!button) {
          button = document.createElement('button');
          button.type = 'button';
          button.dataset.window = id;
          button.title = name;
          button.innerHTML = `<img src="${icon}" alt="" /><span>${escapeHtml(name)}</span>`;
          tasks.append(button);
        }
        button.setAttribute('aria-pressed', active);
      }
      for (const button of existing.values()) button.remove();
    },
  };
}
