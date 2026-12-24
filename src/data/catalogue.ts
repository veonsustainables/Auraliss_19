/**
 * The three services and the six products. The menu, the footer, the overview pages, Home and the contact form all read this list.
 * DRAFT copy. Replace any line freely. Lines that start with "Placeholder" need real content.
 */
export interface Offer { id: string; name: string; /** What it is, in a few words. */ kind: string; text: string; href: string; label: string }

export const services = [
  { id: 'automation', name: 'Automation as a Service', kind: 'Live data from your machines', text: 'Sensors on the machines you already have. Live data in an app and a web dashboard.', href: '/services/automation', label: 'See Automation as a Service' },
  { id: 'electrical', name: 'Electrical and Instrumentation', kind: 'Wiring, panels and gauges', text: 'Drawings, panels, cables and instruments, so that every signal arrives and every gauge can be believed.', href: '/services/electrical-instrumentation', label: 'See Electrical and Instrumentation' },
  { id: 'application', name: 'Application as a Service', kind: 'Web and mobile apps', text: 'The app your work is missing, on the web and on the phone, built around the way you do things.', href: '/services/application', label: 'See Application as a Service' },
] as const satisfies Offer[];

export const products = [
  { id: 'ayam', name: 'Ayam', kind: 'AI Super Engineer', text: 'He reads the live data, looks at the machine that worries him, and finds out why.', href: '/products/ayam', label: 'Meet Ayam' },
  { id: 'zyren', name: 'Zyren', kind: 'Super Admin', text: 'She keeps the overview, weighs what could be done, and tells you what she would choose.', href: '/products/zyren', label: 'Meet Zyren' },
  { id: 'nimolink', name: 'Nimolink', kind: 'Motor sensor', text: 'It clamps on to a motor and listens to its vibration, temperature and current.', href: '/products/nimolink', label: 'See Nimolink' },
  { id: 'eidos', name: 'Eidos', kind: 'Computer vision', text: 'It looks through a camera, finds what is in the picture, and marks where it is.', href: '/products/eidos', label: 'See Eidos' },
  // Guardian is a placeholder until somebody says what it does. Nothing on the site guesses.
  { id: 'guardian', name: 'Guardian', kind: 'Placeholder: short description', text: 'Placeholder: what Guardian does goes here.', href: '/products/guardian', label: 'See Guardian' },
  { id: 'auraflow', name: 'Auraflow', kind: 'Digital twin', text: 'Live data flows into a working copy of your machine. Try a change there first.', href: '/products/auraflow', label: 'See Auraflow' },
] as const satisfies Offer[];

export const service = (id: (typeof services)[number]['id']): Offer => services.find((s) => s.id === id)!;
export const product = (id: (typeof products)[number]['id']): Offer => products.find((p) => p.id === id)!;
