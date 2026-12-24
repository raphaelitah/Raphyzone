import { describe, it, expect } from 'vitest';
import { applySharedLoad, suggestedWeight, sharedLoadSummary } from './sharedLoad';

const ex = (equipment, target_weight, extra = {}) => ({
  block_id: 'B1', shared_load: true, target_weight, details: { equipment, requires_load: true }, ...extra,
});

describe('applySharedLoad', () => {
  it('gives dumbbells and kettlebells in a block the lightest suggestion', () => {
    const out = applySharedLoad([ex('Dumbbell', 18), ex('Kettlebell', 24), ex('Kettlebell', null)]);
    expect(out.map(suggestedWeight)).toEqual([18, 18, 18]);
    expect(out[1].target_weight).toBe(24);
  });

  it('keeps the bar, other kit and other blocks separate', () => {
    const out = applySharedLoad([
      ex('Barbell', 40), ex('Barbell', 60), ex('Dumbbell', 16),
      ex('Medicine Ball', 9), ex('Dumbbell', 10, { block_id: 'B2' }),
    ]);
    expect(out.map(suggestedWeight)).toEqual([40, 40, 16, 9, 10]);
    expect(sharedLoadSummary(out.slice(0, 4))).toBe('Same weight throughout: 40kg on the bar · 16kg per dumbbell/kettlebell');
  });

  it('leaves unmarked blocks alone', () => {
    const out = applySharedLoad([ex('Dumbbell', 10, { shared_load: false }), ex('Dumbbell', 20, { shared_load: false })]);
    expect(out.map(suggestedWeight)).toEqual([10, 20]);
    expect(sharedLoadSummary(out)).toBeNull();
  });
});
