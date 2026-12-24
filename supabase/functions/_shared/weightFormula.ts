// The pure rules behind assignWorkoutWeights, kept apart so they can be tested
// (src/lib/weightFormula.test.js).

// A distance, time or calorie prescription ("400m" is stored as reps "400") is
// not a number of repetitions.
export function isRepCount(reps: string | number, prescriptionType?: string | null): boolean {
  if (prescriptionType && prescriptionType !== 'reps') return false;
  return avgReps(reps) <= 100;
}

export function avgReps(reps: string | number): number {
  const nums = String(reps).split(/[-–]/).map((s) => parseFloat(s)).filter((x) => !isNaN(x));
  if (!nums.length) return 8;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/** Load relative to an 8-rep weight. */
export function repMultiplier(reps: string | number, prescriptionType?: string | null): number {
  if (!isRepCount(reps, prescriptionType)) return 0.8;
  const n = avgReps(reps);
  if (n <= 6) return 1.1;
  if (n <= 9) return 1.0;
  if (n <= 12) return 0.9;
  if (n <= 15) return 0.7;
  return 0.55;
}

/** A goal may add load to strength work, but not to high-rep sets. */
export function goalMultiplier(goalFactor: number, reps: string | number, prescriptionType?: string | null): number {
  const highRep = isRepCount(reps, prescriptionType) && avgReps(reps) > 12;
  return highRep ? Math.min(goalFactor, 1) : goalFactor;
}

// Calibrations entered as one total on a bar or sled.
const BAR_TOTAL_CALIBRATION_EXERCISES = new Set([
  'Barbell Back Squat', 'Barbell Front Squat', 'Leg Press',
  'Deadlift', 'Romanian Deadlift', 'Trap Bar Deadlift',
  'Bench Press', 'Standing Overhead Press', 'Barbell Row',
]);

// One dumbbell or kettlebell ≈ 0.4 × the barbell total (half, less ~20% for stability).
export const BARBELL_TOTAL_TO_DUMBBELL_PER_HAND = 0.4;

/** Turns a barbell calibration into the load for one dumbbell/kettlebell; otherwise unchanged. */
export function barTotalForEquipment(weightKg: number, calibrationExercise: string | undefined, equipment: string | null | undefined): number {
  const eq = (equipment || '').toLowerCase();
  const handHeld = (eq.includes('dumbbell') || eq.includes('kettlebell')) && !eq.includes('barbell');
  return handHeld && BAR_TOTAL_CALIBRATION_EXERCISES.has(calibrationExercise || '')
    ? weightKg * BARBELL_TOTAL_TO_DUMBBELL_PER_HAND
    : weightKg;
}

export type LoggedSet = { max_weight: number | null; difficulty?: string | null; reps?: string | null; created_date?: string | null; skipped?: boolean | null };
export type WeightOverride = { weight_kg: number; reps?: number | null; updated_date?: string | null };

/**
 * The starting weight taken from what the athlete has actually done with this
 * exercise: the latest weight they logged, moved by how they rated it, or a
 * weight they set themselves since then. Converted to the new rep count. Null
 * when there is neither, so the calibration formula applies. `sessions` is
 * newest first.
 */
export function weightFromHistory(
  sessions: LoggedSet[] | undefined,
  override: WeightOverride | undefined,
  reps: string | number,
  prescriptionType?: string | null,
): number | null {
  const log = (sessions || []).find((s) => !s.skipped && (s.max_weight ?? 0) > 0);
  const useOverride = !!override && override.weight_kg > 0
    && (!log || String(override.updated_date || '') >= String(log.created_date || '').slice(0, 10));
  if (!useOverride && !log) return null;

  const weight = useOverride ? override!.weight_kg : (log!.max_weight as number);
  const fromReps = (useOverride ? override!.reps : null) || log?.reps || 8;
  // Carries and timed holds have no rep count to convert from.
  const converted = isRepCount(reps, prescriptionType)
    ? (weight / repMultiplier(fromReps)) * repMultiplier(reps)
    : weight;
  if (useOverride) return converted;

  // Always at least one 2kg step, or rounding would swallow the rating.
  if (log!.difficulty === 'easy') return Math.max(converted * 1.05, converted + 2);
  if (log!.difficulty === 'hard') return Math.min(converted * 0.9, converted - 2);
  if (log!.difficulty === 'failed') return Math.min(converted * 0.8, converted - 2);
  return converted;
}
