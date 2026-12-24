/** DRAFT copy for the Products pages. Replace any line freely. Names, short texts and addresses are in src/data/catalogue.ts. */

export const products = {
  ayam: { name: 'Ayam', role: 'AI Super Engineer', text: 'He leads the engineering. He reads the live data from your machines, goes to the one that worries him, and looks until he knows why.', href: '/products/ayam', label: 'Meet Ayam' },
  zyren: { name: 'Zyren', role: 'Super Admin', text: 'She sees every station at once. She keeps the plan in order, weighs what could be done, and tells you what she would choose.', href: '/products/zyren', label: 'Meet Zyren' },
  /** The six arrive one after the other. */
  arrivals: { title: 'One after the other, they step into the light', together: 'There they are', choose: 'Choose one to see it up close.' },
  pairTitle: 'Same moment, two points of view',
  /** Scrolling or pointing at a line makes both characters act it out. */
  pair: [
    { task: 'A machine makes a new noise', ayam: 'Ayam looks for the part that causes it.', zyren: 'Zyren checks what it would delay.', cue: { ayam: { yaw: 35, look: 'ahead', pose: 'stand', act: 'surprised' }, zyren: { pose: 'read', look: 'other' } } },
    { task: 'An order changes', ayam: 'Ayam works out the new settings.', zyren: 'Zyren moves the plan around it.', cue: { ayam: { pose: 'read', yaw: -16, look: 'ahead' }, zyren: { pose: 'point', look: 'ahead' } } },
    { task: 'Two repairs are due at once', ayam: 'Ayam says how long each one takes.', zyren: 'Zyren recommends which goes first.', cue: { ayam: { pose: 'cross', yaw: -20, look: 'cursor', act: 'nod' }, zyren: { pose: 'cross', look: 'cursor', act: 'nod' } } },
  ],
  call: { title: 'Which one would you put to work first?', text: 'Tell us about your floor, and we will show you where each one helps.', label: 'Talk to us' },
};

export const ayam = {
  /** He turns once around himself between two headings, and his face changes while his back is turned. The faces are in src/data/cast.ts. */
  steps: [
    { mood: 'looks', title: 'He looks before he touches', text: 'Two dark eyes follow heat, wear and movement. He reads the live data first, and only then comes closer.' },
    { mood: 'wonders', title: 'Something does not add up', text: 'When a reading does not fit, he goes around the machine and looks at it from every side.' },
    { mood: 'works', title: 'He gets down to the cause', text: 'He compares what he found with every repair he has seen. The hard hat stays on until he is sure.' },
    { mood: 'knows', title: 'And then he knows', text: 'He comes back with one answer, and with the reason for it.' },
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
    { mood: 'clamp', title: 'It clamps on', text: 'Two arms close around the motor. A ring of light says that it is listening.' },
    { mood: 'waves', title: 'And the motor starts to talk', text: 'Vibration, temperature and current rise out of the noise, each on a line of its own.' },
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
    { mood: 'scan', title: 'It scans, and it finds', text: 'The frame moves across the picture. Where it recognises something, a box closes around it.' },
    { mood: 'found', title: 'Now everything has a name', text: 'What was a picture has become a list, and a list can be counted, compared and searched.' },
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

/** Everything here waits for a real description. Please do not fill it with guesses. */
export const guardian = {
  steps: [{ mood: 'covered', title: 'Still under its cover', text: 'Placeholder: one sentence that says what Guardian is. Until it is here, we would rather show nothing than guess.' }],
  factsTitle: 'What will stand here',
  facts: [
    { name: 'What it does', text: 'Placeholder: to be described' },
    { name: 'Who it is for', text: 'Placeholder: to be described' },
    { name: 'What it works with', text: 'Placeholder: to be described' },
  ],
  call: { title: 'Would you like to know when it is ready?', text: 'Leave us a line, and we will write to you.', label: 'Talk to us' },
};
