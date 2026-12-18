import { createDeskScene } from './scene/scene.js';
import { createDesktop } from './desktop/desktop.js';
import { createNotes } from './notes.js';

const corner = document.querySelector('#corner');
const useComputerButton = document.querySelector('#use-computer');
let enteredWithButton = false;

if (window.matchMedia('(pointer: coarse)').matches) {
  useComputerButton.textContent = 'Tap the computer';
}

const desktop = createDesktop({ onShutDown: leaveComputer });
const notes = createNotes();

export const deskScene = await createDeskScene(document.querySelector('#app'), {
  onDepart() {
    corner.inert = true;
    useComputerButton.disabled = true;
    useComputerButton.classList.add('used');
  },
  onArrive: desktop.show,
  onScreenMove: desktop.place,
  onNote: notes.open,
  onReturn() {
    corner.inert = false;
    useComputerButton.disabled = false;
    // Put keyboard visitors back where they started.
    if (enteredWithButton) useComputerButton.focus();
    enteredWithButton = false;
  },
}).catch((error) => {
  // No 3D on this device, or the desk didn't load: show the plain page instead.
  console.error(error);
  window.location.replace('plain.html');
  return new Promise(() => {}); // stop here while the other page loads
});

function leaveComputer() {
  desktop.hide();
  deskScene.leaveComputer();
}

useComputerButton.addEventListener('click', () => {
  notes.close();
  enteredWithButton = true;
  deskScene.enterComputer();
});

window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // With a note or the Start menu open, Esc only closes that.
  if (notes.close()) return;
  if (!desktop.closeMenu()) leaveComputer();
});

// The button starts disabled in index.html because the desk takes a moment to load.
useComputerButton.disabled = false;
document.querySelector('#loading').remove();
