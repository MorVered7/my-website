import credits from '../../CREDITS.md?raw';
import { escapeHtml, outsideLink } from '../content-html.js';

// CREDITS.md shown in a window, so there is one list to keep up to date. Only
// understands what that file uses: headings, lists, bold, code and links.

const LINK = /\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)/g; // [label](address)

function inline(text) {
  const links = [];
  const keep = (label, url) => `\u0000${links.push(outsideLink(label, url)) - 1}\u0000`;
  const withoutLinks = text
    .replace(LINK, (_, label, url) => keep(label, url))
    .replace(/https?:\/\/\S+/g, (url) => keep(url, url));
  return escapeHtml(withoutLinks)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => links[i]);
}

export function creditsHtml() {
  return credits.trim().split(/\n\s*\n/).map((block) => {
    const heading = block.match(/^#+ (.+)$/);
    if (heading) return `<h3>${inline(heading[1])}</h3>`;
    if (block.startsWith('- ')) {
      const items = block.split(/\n?^- /m).filter(Boolean);
      return `<ul>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`;
    }
    return `<p>${inline(block)}</p>`;
  }).join('');
}
