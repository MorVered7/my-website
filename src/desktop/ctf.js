import { person } from '../content.js';
import { escapeHtml } from '../content-html.js';
import decoderIcon from './icons/decoder.svg';
import lockedIcon from './icons/locked.svg';

// The capture-the-flag puzzle, desktop half. The trail so far: a cracked-open
// drawer on the 3D desk holds a note pointing to the postcards, and a postcard
// holds the password scrambled with a Caesar shift of 3.
//
// Only a SHA-256 hash of the password lives here, so reading this file gives
// away the hash, not the word. (The scrambled word is on the postcard, so a
// determined code reader can still get there. That's fine: it's a bonus route.)
const PASSWORD_SHA256 = '3ecd51adbe3a1c30f58b63e308b54bda422a19bd6ba8899545225cb43c03a29e';
const FLAG = 'FLAG{curious_enough_to_hire}';

// Wrong answers get gentler hints the longer someone keeps trying.
const WRONG = [
  'Access denied. Nice try, though.',
  'Still locked. Have you looked around my desk?',
  'Hint: one of the desk drawers is open a crack...',
  'Hint: the postcard word is scrambled. Try Decoder.exe.',
];

// Shift each letter back through the alphabet, keeping case, leaving the rest.
export function caesarShift(text, shift) {
  return text.replace(/[a-z]/gi, (letter) => {
    const base = letter <= 'Z' ? 65 : 97;
    return String.fromCharCode(((letter.charCodeAt(0) - base - shift + 26 * 2) % 26) + base);
  });
}

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const decoder = {
  id: 'decoder',
  name: 'Decoder.exe',
  icon: decoderIcon,
  width: 340,
  height: 250,
  content: `
    <div class="field-row-stacked">
      <label for="decoder-input">Scrambled text</label>
      <input id="decoder-input" type="text" autocomplete="off" spellcheck="false" placeholder="Type something scrambled" />
    </div>
    <div class="field-row-stacked">
      <label for="decoder-shift">Shift:&nbsp;<span class="decoder-amount">0</span></label>
      <input id="decoder-shift" type="range" min="0" max="25" value="0" />
    </div>
    <div class="field-row-stacked">
      <label for="decoder-output">Result</label>
      <output id="decoder-output" class="decoder-output"></output>
    </div>`,
  setup(body) {
    const input = body.querySelector('#decoder-input');
    const shift = body.querySelector('#decoder-shift');
    const update = () => {
      body.querySelector('.decoder-amount').textContent = shift.value;
      body.querySelector('#decoder-output').textContent = caesarShift(input.value, Number(shift.value));
    };
    input.addEventListener('input', update);
    shift.addEventListener('input', update);
  },
};

const vault = {
  id: 'top-secret',
  name: 'TOP SECRET',
  icon: lockedIcon,
  width: 320,
  height: 200,
  content: `
    <form class="vault">
      <p>This folder is locked.</p>
      <div class="field-row">
        <label for="vault-password">Password:</label>
        <input id="vault-password" type="password" autocomplete="off" />
        <button type="submit">OK</button>
      </div>
      <p class="vault-message" role="status"></p>
    </form>`,
  setup(body, { open, close }) {
    const form = body.querySelector('form');
    const input = form.querySelector('input');
    const message = form.querySelector('.vault-message');
    let tries = 0;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!window.crypto?.subtle) {
        message.textContent = 'This lock only works over https.';
        return;
      }
      if (await sha256(input.value.trim().toLowerCase()) === PASSWORD_SHA256) {
        close();
        open('prize');
        return;
      }
      message.textContent = WRONG[Math.min(tries, WRONG.length - 1)];
      tries += 1;
      input.select();
    });
  },
};

const subject = encodeURIComponent('I found the flag');
const prize = {
  id: 'prize',
  name: 'TOP SECRET (unlocked)',
  icon: lockedIcon,
  width: 360,
  height: 250,
  hidden: true, // only the vault opens it
  className: 'prize',
  content: `
    <p class="prize-title">You found it. &#127937;</p>
    <p>You clearly read things carefully and don't give up. Hire me.</p>
    <p class="flag">${FLAG}</p>
    <p>Email me the flag at
      <a href="mailto:${escapeHtml(person.email)}?subject=${subject}">${escapeHtml(person.email)}</a>
      and tell me how you solved it.</p>`,
};

export const ctfPrograms = [decoder, vault, prize];
