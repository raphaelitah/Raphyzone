-- Farmer Barnaby: one 40-minute clock for the whole workout. Block A is the
-- buy-in (done once), block B is an AMRAP in whatever time remains, so it has
-- no fixed cap of its own (it was a made-up 19:20). The 40 min lives on the workout.
update workouts
set time_cap_sec = 2400,
    notes = '40-minute clock for the whole workout. Complete the buy-in ONCE: 800m Dumbbell Farmer Carry, 31 Butterfly Sit-Ups, 31 Burpees, 31 Goblet Squats, 600m Dumbbell Farmer Carry, 31 Butterfly Sit-Ups, 31 Dual Dumbbell Power Cleans. Then AMRAP until the 40:00 mark: 5 Dual Dumbbell Power Cleans, 5 Burpees, on repeat.',
    updated_date = now()
where workout_id = '6a8b5ff82f65fc56923ecca9';

update workout_blocks
set time_cap_sec = null, updated_date = now()
where block_id = 'BLK-BARNABY-B';

update block_exercises set notes = 'Buy-in (do once)', updated_date = now() where block_id = 'BLK00147';
update block_exercises set notes = 'AMRAP until the 40:00 mark', updated_date = now() where block_id = 'BLK-BARNABY-B';
