/** DRAFT copy for the Products pages. Replace any line freely. Names, short texts and addresses are in src/data/catalogue.ts. */

export const products = {
  ayam: { name: 'Ayam', role: 'AI Super Engineer', text: 'He leads the engineering. He reads the live data from your machines, goes to the one that worries him, and looks until he knows why.', href: '/products/ayam', label: 'Meet Ayam' },
  zyren: { name: 'Zyren', role: 'Super Admin', text: 'She sees every station at once. She keeps the plan in order, weighs what could be done, and tells you what she would choose.', href: '/products/zyren', label: 'Meet Zyren' },
  /** The six arrive one after the other. */
  arrivals: { title: 'One after the other, they step into the light', together: 'There they are', choose: 'Choose one to see it up close.' },
  pairTitle: 'Same moment, two points of view',
  /** Both of them act out the line that rests in the middle of the screen (products/pair in src/data/moments.ts). */
  pair: [
    { task: 'A machine makes a new noise', ayam: 'Ayam looks for the part that causes it.', zyren: 'Zyren checks what it would delay.' },
    { task: 'An order changes', ayam: 'Ayam works out the new settings.', zyren: 'Zyren moves the plan around it.' },
    { task: 'Two repairs are due at once', ayam: 'Ayam says how long each one takes.', zyren: 'Zyren recommends which goes first.' },
  ],
  call: { title: 'Which one would you put to work first?', text: 'Tell us about your floor, and we will show you where each one helps.', label: 'Talk to us' },
};

export const ayam = {
  /** One step of his moment at the turntable for each of them (ayam/table in src/data/moments.ts). */
  steps: [
    { title: 'He looks before he touches', text: 'Two dark eyes follow heat, wear and movement. He reads the live data first, and only then comes closer.' },
    { title: 'Something does not add up', text: 'When a reading does not fit, he goes around the machine and looks at it from every side.' },
    { title: 'He gets down to the cause', text: 'He compares what he found with every repair he has seen. The hard hat stays on until he is sure.' },
    { title: 'And then he knows', text: 'He comes back with one answer, and with the reason for it.' },
  ],
  openTitle: 'Show him a machine, and he opens it up',
  openText: 'Point at a part to see what it is for.',
  /** The numbers match the parts in src/stage/machines/motor.ts. */
  parts: [
    { part: 1, name: 'Shaft', text: 'Carries the turning force out.' },
    { part: 2, name: 'Flange', text: 'Bolts the machine to its neighbour.' },
    { part: 3, name: 'Gears', text: 'Trade speed for strength.' },
    { part: 4, name: 'Housing', text: 'Keeps oil in and dust out.' },
    { part: 5, name: 'Rotor', text: 'Spins when the power arrives.' },
    { part: 6, name: 'Motor body', text: 'Holds the coils and sheds the heat.' },
    { part: 7, name: 'Fan', text: 'Pulls cool air across the fins.' },
  ],
  doesTitle: 'What he is good at',
  does: [
    { name: 'Finding faults', text: 'He compares what a machine does with what it should do.' },
    { name: 'Explaining repairs', text: 'One step at a time, with the right part shown.' },
    { name: 'Suggesting settings', text: 'He tries them on the twin before he suggests them.' },
    { name: 'Remembering', text: 'Every repair is kept, so the next one starts from there.' },
  ],
  call: { title: 'Ayam finds it. Zyren decides when.', text: 'Meet the other half of the pair.', label: 'Meet Zyren', href: '/products/zyren' },
};

export const zyren = {
  /** She walks from one point to the next. `side` are the options she passes by. */
  walk: {
    title: 'Walk through a decision with her',
    text: 'Nothing is decided in one jump. She goes from point to point, and each one lights up when she stands on it.',
    points: ['A reading changes', 'What could it be?', 'What can we do?', 'What does it cost?', 'Her recommendation', 'Your yes'],
    chosen: 'Check it today', side: ['Keep watching', 'Plan a repair'],
    note: 'An example, written by us.',
  },
  dayTitle: 'What she keeps an eye on',
  day: [
    { name: 'The plan', text: 'What should be running, and what is.' },
    { name: 'The people', text: 'Who is on shift, and who needs to know.' },
    { name: 'The stock', text: 'What will run out, and when.' },
    { name: 'The risks', text: 'What could stop the line this week.' },
  ],
  ruleTitle: 'Nothing happens without you',
  rule: 'Zyren explains every recommendation, and waits for a person to say yes.',
  call: { title: 'She has the overview. He has the tools.', text: 'Meet the other half of the pair.', label: 'Meet Ayam', href: '/products/ayam' },
};

export const nimolink = {
  steps: [
    { title: 'It clamps on', text: 'Two arms close around the motor. A ring of light says that it is listening.' },
    { title: 'And the motor starts to talk', text: 'Vibration, temperature and current rise out of the noise, each on a line of its own.' },
  ],
  waves: [{ kind: 'vibration', name: 'Vibration' }, { kind: 'temperature', name: 'Temperature' }, { kind: 'current', name: 'Current' }],
  note: 'Illustrative signals.',
  hearsTitle: 'What it listens to',
  hears: [
    { name: 'Vibration', text: 'How much the motor shakes, and in which rhythm.' },
    { name: 'Temperature', text: 'How warm it runs, and whether that is changing.' },
    { name: 'Current', text: 'How hard it has to work.' },
  ],
  spectrum: { title: 'What a vibration is made of', text: 'One trembling line is many small movements at once. Pulled apart, the one that does not belong stands out.', odd: 'This one is new', note: 'Illustrative.' },
  goesTitle: 'Where its readings go',
  goes: [
    { name: 'Automation as a Service', text: 'puts them on your phone and in your browser.', href: '/services/automation' },
    { name: 'Auraflow', text: 'keeps the digital twin in step with the motor.', href: '/products/auraflow' },
    { name: 'Ayam', text: 'reads them, and looks for the cause.', href: '/products/ayam' },
  ],
  call: { title: 'Which motor would you like to hear?', text: 'Tell us where it stands and what it drives.', label: 'Talk to us' },
};

export const eidos = {
  steps: [
    { title: 'It scans, and it finds', text: 'The frame moves across the picture. Where it recognises something, a box closes around it.' },
    { title: 'Now everything has a name', text: 'What was a picture has become a list, and a list can be counted, compared and searched.' },
  ],
  /** In the order of the things in src/stage/machines/goods.ts. */
  things: ['Gear', 'Crate', 'Hard hat', 'Bolt', 'Valve', 'Gauge', 'Bearing'],
  note: 'An example scene. The boxes are drawn by us.',
  edges: { title: 'It starts with edges', text: 'To a camera, everything begins as small lines of light and dark. Together they become a shape, and the shape gets a name.', name: 'Valve' },
  asksTitle: 'Three questions for every picture',
  asks: [
    { name: 'What is it?', text: 'It tells one thing from another.' },
    { name: 'Where is it?', text: 'It marks the place in the picture.' },
    { name: 'How many are there?', text: 'It counts what it has found.' },
  ],
  call: { title: 'What should it keep an eye on?', text: 'Tell us what you would like a camera to notice.', label: 'Talk to us' },
};

/**
 * DRAFT copy. It says only what we have been told: a company management and work platform for owners of two or more companies.
 * No features, numbers or clients beyond that. Please check every line before it is final, then shorten `note` to "Illustrative."
 */
export const guardian = {
  note: 'Draft copy. The picture is illustrative.',
  steps: [
    { title: 'You cannot be everywhere', text: 'You run several companies. Going to each of them just to hand out work is hard.' },
    { title: 'Guardian is the bridge', text: 'It stands between you and your companies, so you can assign work without the journey.' },
    { title: 'Work goes out from one place', text: 'Assign a task, give a work order or arrange a meeting, in whichever company it belongs.' },
    { title: 'Everyone has an agent', text: 'Yours is a personal assistant that automates work for you. Each employee has an agent of their own.' },
    { title: 'And the status comes back', text: 'What is done, what is under way and what is arranged, in one overview.' },
  ],
  picture: {
    label: 'One owner is connected with five companies by lines of light. Tasks, work orders and meetings travel out to them, and their status comes back into one overview.',
    you: 'You', company: 'Company', overview: 'All companies',
    /** What goes to company A, B, C, D and E, and what comes back. Examples. */
    sent: [
      { kind: 'task', name: 'Task', status: 'Done' },
      { kind: 'order', name: 'Work order', status: 'Under way' },
      { kind: 'meeting', name: 'Meeting', status: 'Arranged' },
      { kind: 'order', name: 'Work order', status: 'Done' },
      { kind: 'task', name: 'Task', status: 'Under way' },
    ] as { kind: 'task' | 'order' | 'meeting'; name: string; status: string }[],
  },
  factsTitle: 'Made for owners of more than one company',
  facts: [
    { name: 'For you', text: 'A personal assistant: an AI agent that automates work.' },
    { name: 'For each company', text: 'Its tasks, work orders and meetings, assigned from one place.' },
    { name: 'For each employee', text: 'An agent of their own.' },
  ],
  call: { title: 'How many companies do you run?', text: 'Tell us about them, and we will talk about Guardian.', label: 'Talk to us' },
};
