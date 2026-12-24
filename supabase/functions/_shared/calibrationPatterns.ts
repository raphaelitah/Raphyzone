// A strength_calibration entry's `pattern` is one of these keys (see
// CALIBRATION_PATTERNS in src/lib/fitness.js), never the exercise catalog's
// movement_pattern label. Saving a label there creates a duplicate row that
// weight assignment never reads.
export const CALIBRATION_PATTERN_TO_MOVEMENT_PATTERN: Record<string, string> = {
  squat: 'Squat',
  hinge: 'Hinge',
  horizontal_push: 'Horizontal Push',
  vertical_push: 'Vertical Push',
  horizontal_pull: 'Horizontal Pull',
  vertical_pull: 'Vertical Pull',
  olympic_power: 'Olympic / Power',
};

// Key for a movement_pattern label (or a key), null when it has no calibration question.
export function calibrationKey(pattern: string | null | undefined): string | null {
  const hit = Object.entries(CALIBRATION_PATTERN_TO_MOVEMENT_PATTERN).find(([key, label]) => key === pattern || label === pattern);
  return hit ? hit[0] : null;
}
