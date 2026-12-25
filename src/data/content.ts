// All site text lives here. Edit this file to change what the portfolio says.

export const profile = {
  name: 'Yogesh Sardar',
  title: 'Full Stack Developer',
  location: 'Pune, India',
  bio: 'I build fast, scalable web apps with React, Next.js, Node.js and AEM for one of India’s largest fintechs.',
  email: 'yogeshsardar2019@gmail.com',
  // Paste your profile URLs here. Empty links are hidden.
  linkedin: '',
  github: '',
  resume: './resume.pdf',
};

export const highlights = [
  { value: '3 yrs', label: 'building production web apps' },
  { value: '60%', label: 'more Gold Loan applications' },
  { value: '25%', label: 'better Core Web Vitals' },
  { value: '6h → 5m', label: 'FD rate updates, automated' },
  { value: '200+', label: 'teams at Smart Pune Hackathon, finished among the top' },
];

export const stack = ['React', 'Next.js', 'TypeScript', 'Node.js', 'AEM', 'Solid.js', 'MongoDB', 'MySQL'];

export type Project = {
  name: string;
  what: string;
  impact?: string;
  tech: string[];
  link?: string;
  highlight?: string; // tech tag shown in the accent colour
};

export const work: { company: string; role: string; period: string; projects: Project[] } = {
  company: 'Bajaj Finserv',
  role: 'Software Developer',
  period: 'Jul 2024 – present · intern from Jan 2024',
  projects: [
    {
      name: 'FD rates automation',
      what: 'AEM tool that reads Excel rate sheets and updates CA-Config so fixed-deposit rates go live in real time.',
      impact: '6 hours of manual work cut to 5 minutes',
      tech: ['AEM', 'CA-Config'],
    },
    {
      name: 'Gold Loan customer journey',
      what: 'Designed and built the end-to-end onboarding flow for Gold Loan applicants.',
      impact: '60% more applications',
      tech: [],
    },
    {
      name: 'Business Loan journey in Next.js',
      what: 'Complete end-to-end Business Loan application journey, built in Next.js with server-side rendering, from landing page to application.',
      impact: 'End-to-end in Next.js with SSR',
      tech: ['Next.js', 'SSR', 'React'],
      highlight: 'Next.js',
    },
    {
      name: 'Web performance',
      what: 'Tuned loading, rendering and assets across loan product pages for better SEO and fewer bounces.',
      impact: 'Core Web Vitals improved by 25%',
      tech: ['Lighthouse', 'Core Web Vitals'],
    },
    {
      name: 'Reusable React component library',
      what: 'Shared UI components that keep product pages consistent and quick to build.',
      impact: '30% shorter development cycles',
      tech: ['React'],
    },
    {
      name: 'Pimcore-driven AEM component',
      what: 'Component that pulls content from Pimcore and automates backend authoring workflows.',
      impact: '40% less manual content authoring',
      tech: ['AEM', 'Pimcore'],
    },
    {
      name: 'Next.js Product Detail Page',
      what: 'Lightweight product page served inside the React Native app through a WebView.',
      impact: 'One page shared across web and app',
      tech: ['Next.js', 'React Native WebView'],
    },
    {
      name: 'QR onboarding and region-based offers',
      what: 'QR-based onboarding page moving offline customers to digital, with offers tailored by region across India. Built during the BYTE internship.',
      impact: '60% higher lead conversion',
      tech: [],
    },
  ],
};

export const personal: Project[] = [
  {
    name: 'Library Management System',
    what: 'Full-stack library app with tuned database schemas and indexing.',
    impact: '35% faster query responses',
    tech: ['React', 'Node.js', 'MongoDB', 'SQL'],
  },
  {
    name: 'Eat & Split',
    what: 'Expense tracker for splitting bills, with JWT auth and real-time sync.',
    impact: '10+ active users',
    tech: ['React', 'JWT'],
  },
  {
    name: 'React Quiz App',
    what: 'Quiz app with optimised Redux state management.',
    impact: 'Handles 100+ concurrent sessions',
    tech: ['React', 'Redux'],
  },
  {
    name: 'AI-assisted UI development',
    what: 'Workflows using MCP servers, GitHub Copilot and Figma to speed up design-to-code.',
    tech: ['MCP', 'Copilot', 'Figma'],
  },
];
