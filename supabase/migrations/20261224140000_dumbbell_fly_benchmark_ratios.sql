-- Dumbbell and kettlebell flies are filed as Horizontal Push with no benchmark
-- override, so they were loaded like a dumbbell press. A fly is a long-lever
-- movement lifted far lighter; half the press is a coaching estimate.
update public.exercises set benchmark_pattern = 'horizontal_push', benchmark_ratio = 0.5
where benchmark_pattern is null
  and exercise_code in ('EX00186', 'EX00629', 'EX00753', 'EX01332', 'EX01754', 'EX02469', 'EX02645');

-- Kettlebell Fly uses a bell in each hand.
update public.exercises set implement_count = 2
where exercise_code = 'EX01332' and implement_count = 1;
