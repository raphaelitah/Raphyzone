-- Add "Ten Round Grinder": 10 rounds for time (KB swings, box jumps, push-ups, row, forward lunges), 50 minute cap.
--
-- The catalog has no plain bodyweight "Forward Lunge", so add one cloned from
-- "Reverse Lunge". Guarded by name and code so re-running inserts nothing.
insert into public.exercises (
  exercise_code, name, video_url, source, movement_category, body_region,
  movement_pattern, primary_muscle_group, secondary_muscle_group, equipment, equipment_tags,
  modality, laterality, compound_isolation, impact_level, technical_difficulty,
  physical_demand, requires_load, default_prescription_unit, notes,
  author_id, author_name, submission_status, rejection_reason,
  benchmark_pattern, benchmark_ratio, implement_count, dumbbell_substitutable,
  created_date, updated_date
)
select
  'EX02909', 'Forward Lunge', NULL, source, movement_category, body_region,
  movement_pattern, primary_muscle_group, secondary_muscle_group, equipment, equipment_tags,
  modality, laterality, compound_isolation, impact_level, technical_difficulty,
  physical_demand, requires_load, default_prescription_unit, notes,
  author_id, author_name, submission_status, rejection_reason,
  benchmark_pattern, benchmark_ratio, implement_count, dumbbell_substitutable,
  now(), now()
from public.exercises src
where src.exercise_code = 'EX01858'
  and not exists (select 1 from public.exercises e where e.exercise_code = 'EX02909' or e.name = 'Forward Lunge');

insert into workouts (workout_id, name, workout_category, workout_format, format_label, difficulty, est_duration_min, time_cap_sec, equipment, modality, ownership_type, status, notes) values
('W-TENROUNDGRINDER-1797724800000', 'Ten Round Grinder', 'Full Body', 'for_time', 'For Time', 'advanced', 50, 3000,
  '["Kettlebell","Bench / Box","Rower","Bodyweight"]'::jsonb, 'Mixed Conditioning', 'official', 'approved',
  '10 rounds for time. Time cap 50 minutes. KB 32/24 kg, box 24/20 in. Scaled: KB 24/16 kg, lower box if needed, push-ups on knees.');

insert into workout_blocks (block_id, workout_id, order_index, block_label, block_type, workout_format, rounds, time_cap_sec) values
('BLK-TENROUNDGRINDER-1797724800000', 'W-TENROUNDGRINDER-1797724800000', 1, 'A', 'circuit', 'for_time', 10, 3000);

insert into block_exercises (block_exercise_id, block_id, step_type, exercise_id, exercise_title_raw, order_in_block, prescription_type, prescription_value, notes) values
('BE-TENROUNDGRINDER-1', 'BLK-TENROUNDGRINDER-1797724800000', 'exercise', 'EX00089', 'American Kettlebell Swing', 1, 'reps', '10', 'For Time - KB 32/24 kg (scaled 24/16 kg)'),
('BE-TENROUNDGRINDER-2', 'BLK-TENROUNDGRINDER-1797724800000', 'exercise', 'EX00416', 'Box Jump Step Down', 2, 'reps', '15', 'For Time - box 24/20 in (lower if needed)'),
('BE-TENROUNDGRINDER-3', 'BLK-TENROUNDGRINDER-1797724800000', 'exercise', 'EX01803', 'Push-Up', 3, 'reps', '20', 'For Time - knees if needed'),
('BE-TENROUNDGRINDER-4', 'BLK-TENROUNDGRINDER-1797724800000', 'exercise', 'EX01910', 'Row', 4, 'distance', '250m', 'For Time'),
('BE-TENROUNDGRINDER-5', 'BLK-TENROUNDGRINDER-1797724800000', 'exercise', 'EX02909', 'Forward Lunge', 5, 'reps', '30', 'For Time');
