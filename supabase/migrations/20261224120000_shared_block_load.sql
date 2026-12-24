-- "Same weight throughout": the athlete keeps one pair of dumbbells/kettlebells
-- (or one bar) for the whole block. The client shows the lightest suggestion of
-- the block's movements (src/lib/sharedLoad.js).
alter table public.workout_blocks
  add column if not exists shared_load boolean not null default false;

-- Reviewed list: reports/shared-weight-review.md. Private copies of these
-- workouts (source_workout_id) get the same flag.
with reviewed (id_prefix, labels) as (values
  ('c0e33adc', array['A']), ('84115468', array['A']), ('700a26fc', array['A']),
  ('e24cf39d', array['A','B']), ('1a6601f4', array['A']), ('8832b30f', array['A']),
  ('343dc882', array['E']), ('c327245d', array['A']), ('19621628', array['A']),
  ('549d3051', array['A']), ('ea65e1f7', array['A','C','E','G']), ('a349e7f6', array['A']),
  ('4f4afd56', array['A']), ('28078bd8', array['A']), ('cea8ab06', array['A']),
  ('5b41a4c4', array['A']), ('c53eec66', array['A']), ('b90e9d19', array['C']),
  ('65fb5e65', array['A']), ('54738855', array['A']), ('d1e638e9', array['J','K','L']),
  ('ac59f477', array['A']), ('10d240aa', array['C']), ('934b41d1', array['J','K','L']),
  ('7edc099a', array['B']), ('7002ab22', array['A'])
), targets as (
  select w.workout_id, r.labels
  from reviewed r join public.workouts w on left(w.id::text, 8) = r.id_prefix
), with_copies as (
  select workout_id, labels from targets
  union
  select c.workout_id, t.labels
  from targets t join public.workouts c on c.source_workout_id = t.workout_id
)
update public.workout_blocks b
set shared_load = true
from with_copies t
where b.workout_id = t.workout_id and b.block_label = any (t.labels);

update public.exercises set implement_count = 2 where name = 'Kettlebell Marching Farmer Carry';
