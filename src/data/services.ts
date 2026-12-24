/** DRAFT copy for the Services pages. Replace any line freely. Automation as a Service has its own file, src/data/factory.ts, and the digital twin is now a product: `twin` below is the text of Auraflow. */

export const services = {
  automation: ['Your machines stay as they are', 'Trends you can read at a glance', 'An alert when a reading is unusual'],
  electrical: ['A drawing that matches the cabinet', 'Panels that are labelled and tidy', 'Instruments that are checked against a known value'],
  application: ['One app, on the web and on the phone', 'Built from your own words and steps', 'Changed when your work changes'],
  firstTitle: 'Which one first?',
  first: [
    { when: 'A machine stops and nobody saw it coming', start: 'Automation as a Service', href: '/services/automation' },
    { when: 'Readings are collected on paper', start: 'Automation as a Service', href: '/services/automation' },
    { when: 'Nobody trusts the wiring diagram any more', start: 'Electrical and Instrumentation', href: '/services/electrical-instrumentation' },
    { when: 'A gauge says one thing, the machine another', start: 'Electrical and Instrumentation', href: '/services/electrical-instrumentation' },
    { when: 'The work runs on spreadsheets and phone calls', start: 'Application as a Service', href: '/services/application' },
    { when: 'Stopping the line to try something costs too much', start: 'Auraflow, our digital twin', href: '/products/auraflow' },
  ],
  call: { title: 'Not sure which one fits?', text: 'Describe the machine. We will tell you where we would start, and why.', label: 'Talk to us' },
};

export const electrical = {
  steps: [
    { mood: 'drawing', title: 'The drawing comes first', text: 'Every wire gets a start, an end and a number, before anyone pulls a cable.' },
    { mood: 'panel', title: 'Then the panel wakes up', text: 'Supply, protection, terminals. One row after the other comes to life.' },
    { mood: 'gauges', title: 'Last, the gauges learn the truth', text: 'Each instrument is set against a known value, until both say the same.' },
  ],
  gauges: ['Pressure', 'Temperature', 'Flow'], known: 'Known value', note: 'Illustrative.',
  careTitle: 'What we look after',
  care: [
    { name: 'Drawings', text: 'A diagram that shows what is really there.' },
    { name: 'Panels', text: 'Cabinets that are built, labelled and tested.' },
    { name: 'Wiring', text: 'Power and signal cables, each with its number at both ends.' },
    { name: 'Instruments', text: 'Sensors and gauges, installed and calibrated.' },
  ],
  tangle: { title: 'From tangle to order', text: 'The same wires, before and after somebody took the time.', before: 'How it grew', after: 'How it should be' },
  call: { title: 'Which cabinet does nobody like to open?', text: 'Send us a photo of it, or just describe it. We will start from there.', label: 'Talk to us' },
};

export const application = {
  steps: [
    { mood: 'lines', title: 'First, only lines', text: 'A sketch that everybody can argue with. Changing a line costs nothing.' },
    { mood: 'blocks', title: 'Then the parts take their places', text: 'What you need most goes where your thumb already is.' },
    { mood: 'data', title: 'Your own data moves in', text: 'Real names, real numbers. From here on it is your app and not an example.' },
    { mood: 'both', title: 'On the web and in your pocket', text: 'One application, two sizes. The desk and the floor see the same thing.' },
  ],
  canTitle: 'What it can become',
  can: [
    { name: 'A form', text: 'instead of the sheet on the clipboard.' },
    { name: 'A checklist', text: 'that knows who did what, and when.' },
    { name: 'A dashboard', text: 'for the numbers you ask about every morning.' },
    { name: 'A small tool', text: 'for the one job that nothing on the market does.' },
  ],
  sync: { title: 'Tap here, see it there', text: 'A change on the phone is on the desk before the hand is back in the pocket.', items: ['Filter changed', 'Oil topped up', 'Belt checked', 'Area cleaned'], desk: 'Today on line 2', phone: 'My round', done: 'done', open: 'open', note: 'An example with invented entries.' },
  call: { title: 'What would you build, if it were easy?', text: 'Tell us about the job that steals an hour every week.', label: 'Talk to us' },
};

export const twin = {
  real: 'The machine',
  copy: 'Its twin',
  tryTitle: 'Try it on the twin before the machine',
  scanTitle: 'First, the sensors tell it everything',
  scanText: 'The live readings from your machine flow across and build the copy beside it, with the same limits and the same habits.',
  pushTitle: 'Now push the copy, not the original',
  pushText: 'Raise the speed and see which one of them minds.',
  slider: 'Speed of the twin',
  /** Messages for low, high and too high. */
  messages: ['The twin is steady.', 'The twin is heating up. The original has not noticed.', 'The twin has come apart. The original is fine, and you have learned the limit.'],
  demoNote: 'A demonstration, not a reading from a real machine.',
  testTitle: 'What you can try on a twin',
  tests: [
    { name: 'A faster line', text: 'See where work piles up before it piles up on the floor.' },
    { name: 'A new part', text: 'Find out which settings have to change, and in which order.' },
    { name: 'A fault', text: 'Break something on purpose and practise the repair.' },
    { name: 'A new operator', text: 'Let people learn on a machine that cannot be damaged.' },
  ],
  call: { title: 'Which machine would you copy first?', text: 'Tell us what you would like to try on it.', label: 'Talk to us' },
};
