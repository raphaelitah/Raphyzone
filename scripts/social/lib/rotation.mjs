// The weekly posting plan: five posts, each with something to use or see.
export const PLAN = [
  { slot: 1, day: 0, format: 'workout' }, // reel: a real workout on screen from the first second
  { slot: 2, day: 1, format: 'tip' },     // carousel: one useful training tip
  { slot: 3, day: 2, format: 'app' },     // reel: screen recording of the app
  { slot: 5, day: 4, format: 'workout' },
  { slot: 7, day: 6, format: 'tip' },
];

// Slots of the older seven-a-week plan that are no longer used, so a 'redo' on one still gets rewritten.
const LEGACY = { 4: { day: 3, format: 'tip' }, 6: { day: 5, format: 'workout' } };

export function planFor(slot) {
  return PLAN.find((p) => p.slot === slot) || { slot, ...LEGACY[slot] };
}
