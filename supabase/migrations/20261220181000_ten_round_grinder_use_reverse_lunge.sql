-- "Ten Round Grinder": use "Reverse Lunge" (it has a video) and remove the
-- "Forward Lunge" exercise added for it.
update block_exercises set exercise_id = 'EX01858', exercise_title_raw = 'Reverse Lunge' where block_exercise_id = 'BE-TENROUNDGRINDER-5';
delete from exercises where exercise_code = 'EX02909' and name = 'Forward Lunge';
