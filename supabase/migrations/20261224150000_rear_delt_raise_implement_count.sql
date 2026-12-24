-- Both raises use a dumbbell in each hand but were at implement_count = 1, so
-- they were loaded from the combined calibration total.
update public.exercises set implement_count = 2
where implement_count = 1
  and name in ('Bent Over Lateral Raise', 'Chest Supported Incline Rear Delt Raise');
