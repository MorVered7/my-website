import { createDeskScene } from './scene/scene.js';
import { createDesktop } from './desktop/desktop.js';

const useComputerButton = document.querySelector('#use-computer');
let enteredByKeyboard = false;

const desktop = createDesktop({ onShutDown: leaveComputer });

export const deskScene = await createDeskScene(document.querySelector('#app'), {
  onArrive: desktop.show,
  onScreenMove: desktop.place,
  onReturn() {
    useComputerButton.disabled = false;
    // Put keyboard visitors back where they started.
    if (enteredByKeyboard) useComputerButton.focus();
    enteredByKeyboard = false;
  },
});

function leaveComputer() {
  desktop.hide();
  deskScene.leaveComputer();
}

useComputerButton.addEventListener('click', () => {
  enteredByKeyboard = true;
  useComputerButton.disabled = true;
  deskScene.enterComputer();
});

window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // With the Start menu open, Esc only closes the menu.
  if (!desktop.closeMenu()) leaveComputer();
});

// The button starts disabled in index.html because the desk takes a moment to load.
useComputerButton.disabled = false;
