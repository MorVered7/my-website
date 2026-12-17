import './desktop.css';

// The retro desktop. It is ordinary HTML placed exactly over the 3D computer's
// screen. Icons and windows arrive in step 5.
export function createDesktop({ onShutDown }) {
  const element = document.createElement('section');
  element.id = 'desktop';
  element.setAttribute('aria-label', 'Computer desktop');
  element.tabIndex = -1;
  element.inert = true;
  element.innerHTML = `
    <div class="taskbar">
      <button type="button" class="shut-down">Shut Down</button>
    </div>
  `;
  document.body.append(element);
  element.querySelector('.shut-down').addEventListener('click', onShutDown);

  function place({ left, top, width, height }) {
    Object.assign(element.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  }

  return {
    place,
    show(rect) {
      place(rect);
      element.inert = false;
      element.classList.add('open');
      element.focus({ preventScroll: true });
    },
    hide() {
      element.classList.remove('open');
      element.inert = true;
    },
  };
}
