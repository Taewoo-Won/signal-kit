// Alert kit. Meanings map to CAP responseType categories, never to official wording.
export const ALERT_KIT = [
  { id: 'evacuate', meaning: 'Leave now (tsunami, flood, wildfire evacuation order)', priority: 3, pulses: [600, 150, 600, 150, 600] },
  { id: 'shake', meaning: 'Earthquake shaking expected — drop, cover, hold on', priority: 3, pulses: [80, 80, 80, 80, 80, 80, 80, 80, 80] },
  { id: 'shelter', meaning: 'Stay inside, close windows (air, chemical, storm)', priority: 2, pulses: [600, 300, 80, 120, 80] },
  { id: 'act', meaning: 'Take the protective action in the message', priority: 2, pulses: [80, 120, 300, 120, 80, 120, 300] },
  { id: 'watch', meaning: 'Be ready — a warning may follow', priority: 1, pulses: [80, 400, 80] },
  { id: 'all-clear', meaning: 'Danger has passed', priority: 1, pulses: [80, 120, 300] }
];
