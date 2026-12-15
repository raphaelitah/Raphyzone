-- Close-grip and other flat barbell press variants were tagged Horizontal Push with
-- no benchmark override, so assignWorkoutWeights gave them the athlete's flat-press
-- calibration 1:1 (e.g. Close Grip Bench Press got the same base load as Barbell
-- Bench Press, and recent "easy" feedback could push it above the flat bench).
-- Same class of bug as 20261120120000_incline_press_benchmark_ratios.sql.
--
-- Ratios are relative to the flat press with the same implement. Dumbbell variants
-- are additionally converted to per-hand in assignWorkoutWeights. Values are
-- coaching estimates, not measured data; tune as athlete feedback comes in.
-- Every statement is guarded by `benchmark_pattern is null`, so any ratio already
-- set (by an earlier migration or by hand) is left alone.

-- Close-grip barbell family: triceps-dominant, typically ~80-90% of flat bench.
update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.85
where benchmark_pattern is null
  and movement_pattern = 'Horizontal Push'
  and name in ('Close Grip Bench Press', 'Decline Close Grip Bench Press', 'Decline Narrow Grip Bench Press');

update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.8
where benchmark_pattern is null
  and movement_pattern = 'Horizontal Push'
  and name in ('Pause Close Grip Bench Press', 'Close Grip Bench Press with Chains');

-- Close-grip dumbbell variants (same ratio the incline dumbbell close-grip uses).
update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.8
where benchmark_pattern is null
  and movement_pattern = 'Horizontal Push'
  and name in ('Close Grip Dumbbell Bench Press', 'Decline Dumbbell Close Grip Bench Press');

-- Other barbell press variants that are lifted lighter than a standard flat bench.
update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.9
where benchmark_pattern is null
  and movement_pattern = 'Horizontal Push'
  and name in ('Pause Bench Press', 'Reverse Grip Bench Press');

update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.85
where benchmark_pattern is null
  and movement_pattern = 'Horizontal Push'
  and name in ('Pin Bench Press');
