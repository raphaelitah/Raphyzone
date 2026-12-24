// The one rule for blocks marked "Same weight throughout"
// (workout_blocks.shared_load): the athlete keeps one pair of
// dumbbells/kettlebells, or one bar, so every movement on that kit shows the
// lightest of their suggestions (the hardest movement stays doable). Derived for
// display; each exercise's own target_weight is left as it was.

function kitOf(exercise) {
  if (exercise.details?.requires_load === false) return null;
  const equipment = (exercise.details?.equipment || '').toLowerCase();
  if (equipment.includes('dumbbell') || equipment.includes('kettlebell')) return 'hand';
  if (equipment.includes('barbell')) return 'barbell';
  return null;
}

const groupKey = (exercise) => {
  const kit = exercise.shared_load ? kitOf(exercise) : null;
  return kit ? `${exercise.block_id}:${kit}` : null;
};

/** Adds `shared_weight` to every exercise that shares a weight with its block. */
export function applySharedLoad(exercises) {
  const lightest = new Map();
  exercises.forEach((e) => {
    const key = groupKey(e);
    if (key && e.target_weight > 0) lightest.set(key, Math.min(e.target_weight, lightest.get(key) ?? Infinity));
  });
  return exercises.map((item) => {
    // Recomputed each time: a swapped-in exercise may carry its predecessor's value.
    const { shared_weight: _stale, ...e } = item;
    const weight = lightest.get(groupKey(e));
    return weight == null ? e : { ...e, shared_weight: weight };
  });
}

/** The weight to show for an exercise. */
export const suggestedWeight = (exercise) => exercise?.shared_weight ?? exercise?.target_weight ?? null;

/** One line for a block, e.g. "Same weight throughout: 22kg per dumbbell/kettlebell". */
export function sharedLoadSummary(exercises) {
  const byKit = new Map();
  (exercises || []).forEach((e) => {
    if (e.shared_weight != null) byKit.set(kitOf(e), e.shared_weight);
  });
  if (!byKit.size) return null;
  const parts = [...byKit].map(([kit, weight]) => `${weight}kg ${kit === 'barbell' ? 'on the bar' : 'per dumbbell/kettlebell'}`);
  return `Same weight throughout: ${parts.join(' · ')}`;
}
