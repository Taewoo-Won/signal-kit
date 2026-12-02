// Pace kit for runners.
export const PACE_KIT = [
  { id: 'faster', meaning: 'Speed up', priority: 1, pulses: [80, 100, 80, 100, 80] },
  { id: 'slower', meaning: 'Slow down', priority: 1, pulses: [450, 200, 450] },
  { id: 'turn-left', meaning: 'Turn left at the next point', priority: 2, pulses: [300, 120, 80] },
  { id: 'turn-right', meaning: 'Turn right at the next point', priority: 2, pulses: [80, 120, 300] },
  { id: 'stop', meaning: 'Stop now', priority: 3, pulses: [1200] },
  { id: 'low-battery', meaning: 'Battery below 10%', priority: 1, pulses: [300, 80, 300, 80, 80, 80, 80] }
];
