import folderIcon from './icons/folder.svg';
import resumeIcon from './icons/resume.svg';
import aboutIcon from './icons/about.svg';
import contactIcon from './icons/contact.svg';

const placeholder = (text) => `<p>${text}</p>`;

// Everything on the desktop, in order. Each entry gets an icon, a line in the
// Start menu and a window. The contents are stand-ins until step 6.
export const programs = [
  {
    id: 'project-one',
    name: 'Project One',
    icon: folderIcon,
    width: 360,
    height: 240,
    content: placeholder('The first project will go here.'),
  },
  {
    id: 'project-two',
    name: 'Project Two',
    icon: folderIcon,
    width: 360,
    height: 240,
    content: placeholder('The second project will go here.'),
  },
  {
    id: 'project-three',
    name: 'Project Three',
    icon: folderIcon,
    width: 360,
    height: 240,
    content: placeholder('The third project will go here.'),
  },
  {
    id: 'resume',
    name: 'Resume',
    icon: resumeIcon,
    width: 400,
    height: 340,
    content: placeholder('The resume will go here, with a download button.'),
  },
  {
    id: 'about',
    name: 'About Me',
    icon: aboutIcon,
    width: 340,
    height: 260,
    content: placeholder('A few words about me will go here.'),
  },
  {
    id: 'contact',
    name: 'Contact',
    icon: contactIcon,
    width: 320,
    height: 200,
    content: placeholder('Email and social links will go here.'),
  },
];
