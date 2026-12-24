/** DRAFT copy for the top of each page. Replace any line freely. The headline of Automation as a Service has three options, in src/data/factory.ts. */
import { headline } from './factory';

export interface PageCopy {
  title: string;
  headline: string;
  summary: string;
}

const define = <T extends Record<string, PageCopy>>(pages: T) => pages;

export const pages = define({
  home: {
    title: 'AURALISS',
    headline: 'From factory floor to final decision',
    summary:
      'Live data from the machines you already own, and digital twins built from it.',
  },
  services: {
    title: 'Services',
    headline: 'One factory, three ways to improve it',
    summary: 'See your machines live, put the wiring in order, and get the app your work is missing.',
  },
  automation: {
    title: 'Automation as a Service',
    headline,
    summary: 'We fit sensors to your machines and send what they read to a mobile app and a web dashboard. Nothing is replaced.',
  },
  electrical: {
    title: 'Electrical and Instrumentation',
    headline: 'Power and signals, in good order',
    summary: 'Drawings, panels, cables and instruments, so that every signal arrives and every gauge can be believed.',
  },
  application: {
    title: 'Application as a Service',
    headline: 'The app your work is missing',
    summary: 'We build it around the way you do things, for the web and for the phone, and we keep it up to date.',
  },
  products: {
    title: 'Products',
    headline: 'Six products for one floor',
    summary: 'Two minds, a sensor, a pair of eyes and a twin. One more is still under its cover.',
  },
  ayam: {
    title: 'Ayam',
    headline: 'Ayam',
    summary: 'AI Super Engineer. He leads on engineering, looks closely, and does not stop at the first answer.',
  },
  zyren: {
    title: 'Zyren',
    headline: 'Zyren',
    summary: 'Super Admin. She keeps the whole floor in view, holds the options side by side, and helps you decide.',
  },
  nimolink: {
    title: 'Nimolink',
    headline: 'Nimolink',
    summary: 'A motor sensor. It holds on to the motor and listens, so that you hear a change before it becomes a fault.',
  },
  eidos: {
    title: 'Eidos',
    headline: 'Eidos',
    summary: 'Computer vision. It looks through a camera, finds what is in the picture, and marks where it is.',
  },
  guardian: {
    title: 'Guardian',
    headline: 'Guardian',
    summary: 'Placeholder: what Guardian does goes here.',
  },
  auraflow: {
    title: 'Auraflow',
    headline: 'Auraflow',
    summary: 'A digital twin: a copy of your equipment, fed by its live data. Change it, break it and learn from it safely.',
  },
  agents: {
    title: 'Agents',
    headline: 'Two agents for the work behind the work',
    summary: 'Software that works at your side. One builds the tools you describe. The other listens to everything and tells you what changed.',
  },
  research: {
    title: 'Research',
    headline: 'Questions we are working on',
    summary: 'What we are studying, and what we learn from it.',
  },
  blog: {
    title: 'Blog',
    headline: 'Notes from the work',
    summary: 'Short, plain articles about live machine data, digital twins and the people who use them.',
  },
  contact: {
    title: 'Contact',
    headline: 'Tell us what your factory needs',
    summary: 'Describe the line, the machine or the problem. We will start from there.',
  },
  notFound: {
    title: 'Page not found',
    headline: 'This page is not here',
    summary: 'The address may have changed. Start again from the home page.',
  },
});
