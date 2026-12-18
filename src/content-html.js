import { about, person, projects, resume } from './content.js';

// Turns content.js into HTML. The retro windows and the plain page share these,
// so they always say the same thing.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (each) => ESCAPES[each]);

const paragraphs = (texts) => texts.map((text) => `<p>${escapeHtml(text)}</p>`).join('');

// Other sites open in a new tab, so visitors don't lose the desk.
export const outsideLink = (label, url) => (
  `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`
);

const emailLink = (label) => `<a href="mailto:${escapeHtml(person.email)}">${escapeHtml(label)}</a>`;

export const resumeLink = (label, className = '') => {
  const fileName = `${person.name} Resume.pdf`.replaceAll(' ', '-');
  return `<a class="${className}" href="${person.resumeFile}" download="${escapeHtml(fileName)}">${label}</a>`;
};

// The real PDF, shown inside the Resume window. Browsers that can't display
// PDFs inline (many phones) see the download link instead.
export const resumePdfHtml = () => `
  <object class="pdf-frame" data="${person.resumeFile}#view=FitH" type="application/pdf" aria-label="${escapeHtml(person.name)} resume">
    <p>This browser can't show the PDF here. ${resumeLink('Download the resume')}</p>
  </object>`;

export const aboutHtml = () => paragraphs(about);

export function projectHtml({ name, summary, facts, picture, story, links }) {
  const factRows = Object.entries(facts).map(([label, value]) => (
    `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
  ));
  return `
    <h3>${escapeHtml(name)}</h3>
    <p class="summary">${escapeHtml(summary)}</p>
    ${picture ? `<img class="picture" src="${picture.file}" alt="${escapeHtml(picture.description)}" width="640" height="360" loading="lazy" />` : ''}
    <dl class="facts">${factRows.join('')}</dl>
    ${paragraphs(story)}
    ${links.length ? `<p>${links.map(({ label, url }) => outsideLink(label, url)).join(' ')}</p>` : ''}
  `;
}

export const resumeHtml = () => resume.map(({ heading, entries }) => `
  <h3>${escapeHtml(heading)}</h3>
  ${entries.map(({ title, when = '', text = '', points = [] }) => `
    <div class="entry">
      <p><strong>${escapeHtml(title)}</strong> <span class="when">${escapeHtml(when)}</span></p>
      ${text ? `<p>${escapeHtml(text)}</p>` : ''}
      ${points.length ? `<ul>${points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>` : ''}
    </div>
  `).join('')}
`).join('');

export const contactHtml = () => `
  <dl class="facts">
    <div><dt>Location</dt><dd>${escapeHtml(person.location)}</dd></div>
    <div><dt>Email</dt><dd>${emailLink(person.email)}</dd></div>
    ${person.links.map(({ label, url }) => (
      `<div><dt>${escapeHtml(label)}</dt><dd>${outsideLink(url.replace(/^https?:\/\/(www\.)?|\/$/g, ''), url)}</dd></div>`
    )).join('')}
  </dl>
`;

export const welcomeHtml = () => `
  <p>Hi, I'm ${escapeHtml(person.name.split(' ')[0])}. Welcome to my computer.</p>
  <p>The hardware is from 1998. The work on it is from this decade.</p>
  <p>&gt; Folders on the left are my projects. One click opens them.<br>
  &gt; Want the short version? ${resumeLink('Download my resume')}<br>
  &gt; Say hi: ${emailLink(person.email)}</p>
  <p>P.S. Something on this desk doesn't quite close.</p>
`;

// Pieces for index.html and plain.html, put in by vite.config.js. Being part of
// the page itself, they show up before any script or 3D model has loaded.
export const pageParts = {
  name: () => escapeHtml(person.name),
  role: () => escapeHtml(person.role),
  // The fast path for visitors in a hurry: everything without touching the 3D.
  cornerLinks: () => [
    `<a class="corner-button" href="${person.resumeFile}" target="_blank">Resume</a>`,
    '<a href="plain.html#projects">Projects</a>',
    emailLink('Email'),
    ...person.links.slice(0, 1).map(({ label, url }) => outsideLink(label, url)),
  ].join('\n'),
  about: aboutHtml,
  projects: () => projects.map((project) => `<article>${projectHtml(project)}</article>`).join(''),
  resume: resumeHtml,
  resumeDownload: () => resumeLink('Download as PDF', 'button'),
  contact: contactHtml,
};
