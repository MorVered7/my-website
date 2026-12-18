// The paper notes found on the desk, part of the capture-the-flag puzzle:
// the drawer note points to the postcards, and the postcard holds the
// scrambled password that Decoder.exe on the computer can unscramble.
const NOTES = {
  drawer: {
    title: 'passwords_DO_NOT_OPEN.txt',
    html: `
      <p>Nice try.</p>
      <p>I'm a security person. I'd never keep passwords in plain text.</p>
      <p>...but I might have written a hint on one of my postcards.</p>`,
  },
  postcard: {
    title: 'On the back of a postcard',
    html: `
      <p class="scrawl">PDWFKD</p>
      <p>Everything here is shifted a little.<br>My computer can set it straight.</p>`,
  },
};

export function createNotes() {
  const overlay = document.createElement('div');
  overlay.id = 'note';
  overlay.hidden = true;
  overlay.innerHTML = `
    <article class="paper" role="dialog" aria-modal="true" aria-labelledby="note-title" tabindex="-1">
      <h2 id="note-title"></h2>
      <div class="note-body"></div>
      <button type="button" class="note-close">Put it back</button>
    </article>`;
  document.body.append(overlay);
  const paper = overlay.querySelector('.paper');

  function close() {
    if (overlay.hidden) return false;
    overlay.hidden = true;
    return true;
  }

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target.closest('.note-close')) close();
  });

  return {
    open(name) {
      const note = NOTES[name];
      paper.querySelector('h2').textContent = note.title;
      paper.querySelector('.note-body').innerHTML = note.html;
      paper.classList.toggle('postcard', name === 'postcard');
      overlay.hidden = false;
      paper.focus({ preventScroll: true });
    },
    // Returns true if a note was open, so Esc only closes the note.
    close,
  };
}
