// Everything the site says about you. Edit this file and the corner label, the
// nameplate, the retro windows and the plain page all follow. The resume PDF is
// separate: replace public/resume.pdf when it changes.

export const person = {
  name: 'Mor Vered',
  role: 'Informatics new grad in cybersecurity, Security+ certified',
  location: 'Seattle, WA',
  email: 'mor.vered.dev@gmail.com',
  // Add profiles like this: { label: 'LinkedIn', url: 'https://www.linkedin.com/in/...' }
  // The first one also appears in the corner label.
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/morvered/' },
    { label: 'GitHub', url: 'https://github.com/MorVered7' },
  ],
  resumeFile: 'resume.pdf', // in the public folder
};

export const about = [
  'Hi, I\'m Mor. I studied Informatics at the University of Washington with a focus on cybersecurity, and I\'m looking for a job in the field.',
  'Most recently I was a cybersecurity intern at CHEQ in Tel Aviv, where I built tools that catch bots and fake leads and an AI-powered audit tool. Before that, I taught hands-on security labs at UW.',
  'The desk is a small tour of the rest: skiing at Stevens Pass, my camera, postcards from places I love, and a golden camel handmade in Morocco.',
];

// name is also the label under the icon, so keep it short. picture is optional:
// { file: 'pictures/example.webp', description: 'What it shows' }, 16:9, stored
// in the public folder.
export const projects = [
  {
    id: 'fraud-detection',
    name: 'Fraud Detection',
    summary: 'Flags bots and fake leads inside Microsoft Dynamics 365 in under one second.',
    facts: {
      Where: 'CHEQ, cybersecurity internship',
      When: '2026',
      'Made with': 'Dynamics 365, Dataverse webhooks',
    },
    story: [
      'I built an integration that uses Dataverse webhooks to check lead records for bots and fake leads.',
      'It ships as a managed solution with least-privilege roles, authenticated webhooks and separate secrets for each customer. The design also avoids premium Power Automate licensing.',
    ],
    links: [],
  },
  {
    id: 'tag-audit',
    name: 'Tag Audit Tool',
    summary: 'A Chrome extension that cuts a 5 to 10 minute audit down to about one minute.',
    facts: {
      Where: 'CHEQ, cybersecurity internship',
      When: '2026',
      'Made with': 'Claude API, Chrome extension',
    },
    story: [
      'I developed an extension, powered by the Claude API, that audits CHEQ tags.',
      'Besides saving time, it uncovered misconfigurations that had been missed.',
    ],
    links: [],
  },
  {
    id: 'open-devsecops',
    name: 'Open DevSecOps',
    summary: 'A free, open-source curriculum that teaches practical DevSecOps skills.',
    facts: {
      Where: 'University of Washington, iSchool capstone',
      When: 'January to June 2025',
      'Made with': 'Markdown, Jekyll',
    },
    picture: {
      file: 'pictures/open-devsecops.webp',
      description: 'Home page of the Open DevSecOps curriculum, with topics from Git to cloud security',
    },
    story: [
      'New graduates often finish school without hands-on practice in secure software delivery. This site is a course they, and their professors, can use for free.',
      'I helped build and improve the site and contributed more than 10 chapters on secure CI/CD, cloud services and containers. It reached over 200 students in beta.',
    ],
    links: [
      { label: 'Visit the site', url: 'https://katieshi413.github.io/open-devsecops.github.io/' },
    ],
  },
  {
    id: 'home-security',
    name: 'Home Security',
    summary: 'The architecture for a modular home security system.',
    facts: {
      Where: 'University of Washington, software architecture final project',
      When: 'September to December 2024',
      Team: 'Four people',
      'Made with': 'UML, Python, JSON',
    },
    story: [
      'We designed how sensors plug in, how data flows and how analytics are stored, following a secure software development life cycle.',
      'The project also used CI/CD pipelines to automate testing and deployment.',
    ],
    links: [
      { label: 'Read the design document', url: 'https://ischoolinfo.bitdocs.ai/share/d/cVTm3KUyteQZkXHJ' },
    ],
  },
];

// Each entry needs a title. when, text and points are optional.
export const resume = [
  {
    heading: 'Experience',
    entries: [
      {
        title: 'Cybersecurity Intern, CHEQ',
        when: 'August to December 2026',
        points: [
          'Built a Microsoft Dynamics 365 fraud detection integration using Dataverse webhooks to flag bots and fake leads on lead records in under one second.',
          'Delivered a managed solution with least-privilege roles, authenticated webhooks, and per-customer secrets, avoiding premium Power Automate licensing.',
          'Developed a Claude API-powered Chrome extension to audit CHEQ tags, cutting audit time from 5–10 minutes to about 1 minute and uncovering missed misconfigurations.',
        ],
      },
      {
        title: 'Information Assurance and Cybersecurity Teaching Assistant, University of Washington',
        when: 'June to December 2025',
        points: [
          'Conducted hands-on lab sessions, guiding students through successful exploits related to OWASP Top 10 and cryptographic vulnerabilities.',
          'Reviewed and provided feedback on analysis of security concepts and exploits related to SQLi, XSS, web application vulnerabilities, cryptographic CTFs, threat modeling, and Metasploit Framework for 30 students.',
          'Edited and enhanced the course GitHub repository to support the online delivery of labs, updating content, automating deployment scripts, and troubleshooting build issues.',
        ],
      },
      {
        title: 'Product Analytics Intern, Makua',
        when: 'January to May 2023',
        points: [
          'Designed and managed AWS and Airtable data systems to support data quality, governance, and strategic decisions.',
          'Collaborated with engineers and product managers on analytics features that improved product usability by 15%.',
          'Played a key role in developing and deploying product features that improved usability and performance.',
        ],
      },
    ],
  },
  {
    heading: 'Education',
    entries: [
      {
        title: 'University of Washington',
        when: 'September 2022 to June 2026',
        text: 'Bachelor of Science in Informatics (focus area: cybersecurity), GPA 3.8/4.0',
        points: [
          'Annual Dean\'s List recipient',
          'Activities: President of Israeli Cultural Club, Phi Sigma Rho STEM sorority, Polling and Data Initiative',
          'Relevant coursework: cybersecurity, data structures and algorithms, software architecture, data science, web development, databases, and product management',
        ],
      },
    ],
  },
  {
    heading: 'Certifications',
    entries: [{ title: 'CompTIA Security+ (SY0-701)', when: 'September 2025' }],
  },
  {
    heading: 'Skills',
    entries: [
      { title: 'Security and networking', text: 'Wireshark, Metasploit, NIST frameworks, TCP/IP, OSI model' },
      { title: 'Programming and web', text: 'Java, Python, SQL, R, JavaScript, HTML, CSS, React, REST APIs' },
      { title: 'Cloud, DevOps and AI', text: 'AWS, Azure, Docker, CI/CD pipelines, AI prompt engineering, Dataverse, Claude API' },
      { title: 'Languages', text: 'English and Hebrew (fluent)' },
    ],
  },
];
