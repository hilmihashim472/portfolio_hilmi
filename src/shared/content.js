// Single source of truth for portfolio content.
// Used by both the professional site (src/site/main.js) and the RPG (src/rpg/main.js).

import rpgPreviewUrl from '../assets/img/rpg-preview.png';

export const profile = {
  name: 'Hilmi Hashim',
  role: 'Full Stack Developer',
  headline: 'Building dependable software, from the database to the interface.',
  summary:
    'Information Technology graduate from Universiti Teknologi MARA with hands-on experience in full stack development, system integration and automation. I work across JavaScript, Python, C#, C++, Java, PHP and SQL, with a strong foundation in data structures and UI/UX design.',
  about: [
    "I'm Hilmi, a Bachelor of Information Technology (Hons.) graduate from Universiti Teknologi MARA. My path into software started in civil engineering, where I supervised large piling projects on site, and that experience still shapes how I work: plan carefully, keep things running, and deliver on schedule.",
    'Most recently I worked as a Support Engineer at Hatio SEA, maintaining a Warehouse Management System, working directly with PostgreSQL data, and building an n8n and OpenAI automation that cut manual support response time by 40%.',
  ],
  email: 'hilmihashim472@gmail.com',
  github: 'https://github.com/hilmihashim472',
  linkedin: 'https://www.linkedin.com/in/hilmi-hashim14/',
};

export const stats = [
  { value: '40%', label: 'Faster support responses through automation' },
  { value: '3.42', label: 'CGPA, Bachelor of IT (Hons.)' },
  { value: '7', label: 'Programming languages in regular use' },
  { value: '2', label: 'Industry internships completed' },
];

export const experience = [
  {
    period: 'Mar 2025 - Aug 2025',
    company: 'Hatio SEA Sdn. Bhd.',
    role: 'Support Engineer (Intern)',
    points: [
      "Developed and maintained the company's Warehouse Management System (WMS) and resolved complex system issues for clients.",
      'Managed data structures with DBeaver, PostgreSQL and SQL, including updates, insertions and deletions for internal software.',
      'Designed and implemented a scalable automation workflow with n8n and the OpenAI Assistants API, reducing manual response time for support inquiries by 40%.',
      'Collaborated with cross-functional teams to deliver quality products.',
    ],
    tags: ['PostgreSQL', 'SQL', 'n8n', 'OpenAI API', 'DBeaver'],
  },
  {
    period: 'Oct 2021 - Feb 2022',
    company: 'Jack-In Pile (M) Sdn. Bhd.',
    role: 'Site Engineer & Site Supervisor (Intern)',
    points: [
      'Supported project management and supervision of two large-scale piling projects in Puchong and Kajang.',
      'Kept piling work on schedule while maintaining operational quality and resource efficiency.',
      'Managed daily resources and materials to ensure capacity for piling and RC wall work.',
    ],
    tags: ['Project management', 'Site supervision', 'Planning'],
  },
];

export const education = [
  {
    period: 'Mar 2022 - Aug 2025',
    school: 'Universiti Teknologi MARA (UiTM)',
    degree: 'Bachelor of Information Technology (Hons.)',
    grade: 'CGPA 3.42',
    coursework: ['Web Development', 'Data Structures', 'Software Engineering'],
  },
  {
    period: 'Sep 2018 - Feb 2022',
    school: 'Universiti Teknologi MARA (UiTM)',
    degree: 'Diploma in Civil Engineering',
    grade: null,
    coursework: ['Construction Technology', 'Structural Analysis', 'Project Management'],
  },
];

export const skills = [
  { group: 'Languages', items: ['JavaScript', 'Python', 'Java', 'C#', 'C++', 'PHP', 'SQL'] },
  { group: 'Web', items: ['HTML', 'CSS', 'React', 'Tailwind CSS'] },
  { group: 'Data', items: ['PostgreSQL', 'DBeaver', 'Data structures'] },
  { group: 'Tools & Automation', items: ['Git', 'n8n', 'OpenAI Assistants API', 'UI/UX design'] },
];

export const projects = [
  {
    title: 'Hilmi Village - Interactive RPG',
    kind: 'Featured',
    desc: 'This portfolio as an explorable top-down RPG. Written from scratch in vanilla JavaScript with a custom tile engine, procedurally drawn pixel art, collision, NPC dialogue, a minimap and touch controls.',
    tags: ['JavaScript', 'Canvas API', 'Game design'],
    link: './rpg/index.html',
    linkLabel: 'Play in browser',
    image: rpgPreviewUrl,
  },
  {
    title: 'Portfolio Website',
    kind: 'Web',
    desc: 'The site you are reading: a responsive, dependency-free static site with a shared content model that also drives the RPG.',
    tags: ['HTML', 'CSS', 'JavaScript'],
    link: 'https://github.com/hilmihashim472/portfolio_hilmi',
    linkLabel: 'View source',
  },
  {
    title: 'Support Automation Workflow',
    kind: 'Automation',
    desc: 'An n8n workflow connected to the OpenAI Assistants API that triages and drafts responses to support inquiries, cutting manual response time by 40% at Hatio SEA.',
    tags: ['n8n', 'OpenAI API', 'Integration'],
    link: null,
  },
];

export const achievements = [
  {
    title: "Dean's List",
    meta: '2022 - 2025, Universiti Teknologi MARA',
    desc: 'Awarded for academic excellence with a GPA above 3.5 for three semesters.',
  },
];
