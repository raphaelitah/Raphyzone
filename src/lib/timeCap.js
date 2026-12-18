// Helpers for workouts with an overall time cap (workouts.time_cap_sec): one master
// clock runs for the whole workout and, when it hits the cap, the exercise in progress
// gets its feedback and everything not yet done is saved as skipped.

// Total reps planned for one exercise (sets x reps; a ladder like "10-9-8" is summed).
// null when it can't be told as a plain number (distances, times, "AMRAP", ...).
export function plannedReps(ex) {
  const raw = String(ex?.reps ?? '').trim();
  if (!raw) return null;
  const sets = Math.max(1, Number((ex.rounds > 1 ? ex.effective_sets : ex.sets) ?? ex.sets) || 1);
  if (/^\d+(\s*-\s*\d+)+$/.test(raw)) return raw.split('-').reduce((a, n) => a + Number(n), 0);
  if (/^\d+$/.test(raw)) return Number(raw) * sets;
  return null;
}

// Keys that were never done when the cap hit: not part of the exercise(s) being logged,
// not in a finished block and without a result of their own.
export function keysToSkipAtCap(exercises, logs, completedBlockIds, promptKeys) {
  const prompt = new Set(promptKeys);
  return exercises
    .filter((e) => !prompt.has(e.key))
    .filter((e) => !(e.block_id && completedBlockIds.has(e.block_id)))
    .filter((e) => { const l = logs[e.key]; return !(l && !l.skipped); })
    .map((e) => e.key);
}

// Where the cap lands: the current exercise unless it is already finished, otherwise the
// first one not done yet. null when everything is done.
export function exerciseToLogAtCap(exercises, index, logs, completedBlockIds) {
  const done = (e) => (e.block_id && completedBlockIds.has(e.block_id)) || (logs[e.key] && !logs[e.key].skipped);
  if (exercises[index] && !done(exercises[index])) return index;
  const i = exercises.findIndex((e) => !done(e));
  return i === -1 ? null : i;
}
