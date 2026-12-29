/** DRAFT copy for the Agents page. Ayam and Zyren are the AURALISS agents. Every line here waits for your confirmation, above all what they do with each product and service. */
export const agents = {
  duo: { title: 'One goes close, one keeps the distance', text: 'Ayam finds out what is wrong. Zyren finds out what to do about it.' },
  ayam: {
    name: 'Ayam', role: 'AI Super Engineer', text: 'He leads on engineering. He reads the live data, goes to the machine that worries him, and stays until he knows why.', label: 'Meet Ayam', href: '/products/ayam',
    steps: [
      { title: 'He goes closer', text: 'From far away the readings are only a glow. He goes up to them until he can see each point.' },
      { title: 'Until one point is wrong', text: 'The one that does not fit is where he starts to look.' },
    ],
  },
  zyren: {
    name: 'Zyren', role: 'Super Admin', text: 'She keeps the whole floor in view, holds the options side by side, and helps you decide.', label: 'Meet Zyren', href: '/products/zyren',
    steps: [
      { title: 'She steps back', text: 'No machine is alone. From here she sees what waits for it, and what it holds up.' },
      { title: 'Until the floor makes sense', text: 'Then she says what she would do first, and why.' },
    ],
  },
  handoff: {
    steps: [
      { title: 'A machine says something', text: 'Nimolink hears it first: a tremble that was not there yesterday.' },
      { title: 'Ayam picks it up', text: 'He turns it over until he knows where it comes from.' },
      { title: 'He passes it across', text: 'The cause is found. What to do about it is not his decision.' },
      { title: 'Zyren makes it a decision', text: 'One recommendation, with a time and a reason.' },
      { title: 'And you have the last word', text: 'Nothing happens before that.' },
    ],
    /** How far the section has come when the next of the five texts takes its turn. */
    turns: [0.12, 0.28, 0.52, 0.8],
    /** Each point of light becomes one of these. The last one is ticked by a person. */
    tasks: [
      { name: 'Find the cause', text: 'The bearing on the drive side' },
      { name: 'Check the part', text: 'It is on the shelf' },
      { name: 'Choose the time', text: 'Today, after the shift' },
      { name: 'Your yes', text: 'Nothing happens before it' },
    ],
    note: 'An example, written by us.',
  },
  reach: {
    title: 'What they work with', text: 'Three services, four more products, and what each of the two does with them.',
    rows: [
      { id: 'nimolink', ayam: 'reads its three signals.' },
      { id: 'eidos', ayam: 'looks at what it has marked.' },
      { id: 'auraflow', ayam: 'tries a repair there first.', zyren: 'compares the options there.' },
      { id: 'guardian', open: 'Here every owner and every employee has an agent of their own.' },
      { id: 'automation', ayam: 'gets the live readings from it.', zyren: 'puts her advice into its alerts.' },
      { id: 'electrical', ayam: 'follows its drawings.' },
      { id: 'application', zyren: 'shows her suggestion in it.' },
    ] as { id: string; ayam?: string; zyren?: string; open?: string }[],
  },
  call: { title: 'What would you ask them first?', text: 'Tell us about the machine, or about the decision that keeps coming back.', label: 'Talk to us' },
};
