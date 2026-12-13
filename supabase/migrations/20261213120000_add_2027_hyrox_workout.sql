-- Add "2027" - a Hyrox-style for-time workout: five 2km runs with a 20 or 27 rep
-- bodyweight/wall ball station between each, with a 60 minute time cap.
--
-- The catalog has no plain bodyweight "Walking Lunge" (only loaded/implement
-- variants), so add one cloned from "Reverse Lunge" (same pattern, equipment and
-- difficulty). Guarded by name and code so re-running inserts nothing.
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
  'EX02908', 'Walking Lunge', NULL, source, movement_category, body_region,
  movement_pattern, primary_muscle_group, secondary_muscle_group, equipment, equipment_tags,
  modality, laterality, compound_isolation, impact_level, technical_difficulty,
  physical_demand, requires_load, default_prescription_unit, notes,
  author_id, author_name, submission_status, rejection_reason,
  benchmark_pattern, benchmark_ratio, implement_count, dumbbell_substitutable,
  now(), now()
from public.exercises src
where src.exercise_code = 'EX01858'
  and not exists (select 1 from public.exercises e where e.exercise_code = 'EX02908' or e.name = 'Walking Lunge');

insert into workouts (workout_id, name, workout_category, workout_format, format_label, difficulty, est_duration_min, time_cap_sec, equipment, modality, ownership_type, status, notes) values
('W-HYROX2027-1797120000000', '2027', 'Full Body', 'for_time', 'For Time', 'advanced', 60, 3600,
  '["Medicine Ball","Bodyweight"]'::jsonb, 'Mixed Conditioning', 'official', 'approved',
  'For time. Time cap 60 minutes.');

insert into workout_blocks (block_id, workout_id, order_index, block_label, block_type, workout_format, rounds, time_cap_sec) values
('BLK-HYROX2027-1797120000000', 'W-HYROX2027-1797120000000', 1, 'A', 'circuit', 'for_time', 1, 3600);

insert into block_exercises (block_exercise_id, block_id, step_type, exercise_id, exercise_title_raw, order_in_block, prescription_type, prescription_value, notes) values
('BE-HYROX2027-1', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX01914', 'Run', 1, 'distance', '2000m', 'For Time'),
('BE-HYROX2027-2', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX00432', 'Burpee', 2, 'reps', '20', 'For Time'),
('BE-HYROX2027-3', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX02781', 'Wall Ball', 3, 'reps', '27', 'For Time'),
('BE-HYROX2027-4', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX01914', 'Run', 4, 'distance', '2000m', 'For Time'),
('BE-HYROX2027-5', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX00436', 'Burpee Broad Jump', 5, 'reps', '20', 'For Time'),
('BE-HYROX2027-6', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX02908', 'Walking Lunge', 6, 'reps', '27', 'For Time'),
('BE-HYROX2027-7', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX01914', 'Run', 7, 'distance', '2000m', 'For Time'),
('BE-HYROX2027-8', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX01803', 'Push-Up', 8, 'reps', '20', 'For Time'),
('BE-HYROX2027-9', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX00455', 'Butterfly Sit-Up', 9, 'reps', '27', 'For Time'),
('BE-HYROX2027-10', 'BLK-HYROX2027-1797120000000', 'exercise', 'EX01914', 'Run', 10, 'distance', '2000m', 'For Time');
