import { projects } from '../content.js';
import {
  aboutHtml, contactHtml, projectHtml, resumePdfHtml, resumeLink, welcomeHtml,
} from '../content-html.js';
import { creditsHtml } from './credits.js';
import { ctfPrograms } from './ctf.js';
import folderIcon from './icons/folder.svg';
import resumeIcon from './icons/resume.svg';
import aboutIcon from './icons/about.svg';
import contactIcon from './icons/contact.svg';
import creditsIcon from './icons/credits.svg';

// Everything that opens in a window, in order. The words come from content.js.
// className picks a style from desktop.css, and toolbar is an optional strip of
// buttons above the content.
export const programs = [
  ...projects.map((project) => ({
    id: project.id,
    name: project.name,
    icon: folderIcon,
    width: 420,
    height: 400,
    className: 'project',
    content: projectHtml(project),
  })),
  {
    id: 'resume',
    name: 'Resume',
    icon: resumeIcon,
    width: 620,
    height: 640,
    className: 'pdf',
    toolbar: resumeLink('Download PDF', 'retro-button'),
    content: resumePdfHtml(),
  },
  {
    id: 'about',
    name: 'About Me',
    icon: aboutIcon,
    width: 400,
    height: 350,
    className: 'notepad',
    content: aboutHtml(),
  },
  {
    id: 'contact',
    name: 'Contact',
    icon: contactIcon,
    width: 340,
    height: 190,
    content: contactHtml(),
  },
  {
    id: 'welcome',
    name: 'Welcome.txt',
    icon: aboutIcon,
    width: 440,
    height: 250,
    className: 'notepad',
    content: welcomeHtml(),
    startMenuOnly: true, // opens by itself on the first visit
  },
  {
    id: 'credits',
    name: 'Credits',
    icon: creditsIcon,
    width: 440,
    height: 360,
    content: creditsHtml(),
    startMenuOnly: true,
  },
  // The hidden capture-the-flag puzzle. hidden programs never get an icon or
  // a Start menu entry; something else opens them.
  ...ctfPrograms,
];

export const desktopPrograms = programs.filter(({ startMenuOnly, hidden }) => !startMenuOnly && !hidden);
export const startMenuPrograms = programs.filter(({ hidden }) => !hidden);
