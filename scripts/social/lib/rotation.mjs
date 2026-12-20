// The weekly posting plan: four posts, one of each format.
import { mondayOf } from './env.mjs';

const TRAVEL_ANCHOR = '2026-12-28'; // a Monday whose story is a travel one; every other week after it too

export const PLAN = [
  { slot: 1, day: 0, format: 'workout' }, // reel: a real workout on screen from the first second
  { slot: 3, day: 2, format: 'app' },     // reel: screen recording of the app
  { slot: 5, day: 4, format: 'tip' },     // carousel: one useful training tip
  { slot: 7, day: 6, format: 'story' },   // reel: a short story
];

// Slots of the older seven-a-week plan, so a 'redo' on one of those still gets rewritten.
const LEGACY = { 2: { day: 1, format: 'tip' }, 4: { day: 3, format: 'tip' }, 6: { day: 5, format: 'workout' } };

export function planFor(slot) {
  return PLAN.find((p) => p.slot === slot) || { slot, ...LEGACY[slot] };
}

export function isTravelWeek(weekStart) {
  const weeks = Math.round((Date.parse(`${mondayOf(new Date(`${weekStart}T00:00:00Z`))}T00:00:00Z`) - Date.parse(`${TRAVEL_ANCHOR}T00:00:00Z`)) / (7 * 86400000));
  return Math.abs(weeks % 2) === 0;
}
