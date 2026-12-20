// Situations and tip topics for the weekly writer. Each post gets one, rotated
// least-recently-used first, so weeks do not retell the same idea.
// Add new entries freely.

// Story reels: something that happens in a gym.
const GYM = [
  { id: 'no_idea', text: 'Ready to train, shoes on, and no idea what to do today, so you drift between machines.' },
  { id: 'tired_choosing', text: 'You decide things all day at work, and one more decision at the gym is too much.' },
  { id: 'bored', text: 'The same few exercises for months. None of it excites you any more.' },
  { id: 'one_thing', text: 'You only know what you do NOT want: not legs, no running, no burpees. That is not a plan.' },
  { id: 'lost_coach', text: 'Someone used to tell you what to do. Now you train alone.' },
  { id: 'cant_build', text: 'You do not know how many sets or what to swap when the gear is taken, and you fear doing it wrong.' },
  { id: 'wrong_workout', text: 'The workout you saved needs a rack, a sled and far more time than you have.' },
  { id: 'comeback', text: 'First session after a long break, and you do not know how hard to go.' },
  { id: 'gym_buddy_cancelled', text: 'The training partner who always had the plan cancels on you.' },
  { id: 'new_gym', text: 'A gym you do not know: you spend ten minutes just walking around.' },
  { id: 'peak_hour_crowd', text: 'Your whole plan needed the one rack that is taken.' },
  { id: 'friend_advice', text: 'Three people give you three opposite pieces of training advice.' },
  { id: 'scroll_loop', text: 'You search for a workout the evening before and end up watching something else entirely.' },
  { id: 'dumbbell_staring', text: 'A staring contest with the dumbbell rack until someone needs the space.' },
  { id: 'start_monday', text: 'A brand new plan every Monday that lasts until Wednesday.' },
  { id: 'same_three', text: 'You reorder the same three exercises and call it a new programme.' },
];

// Story reels away from home. Used every other week, so travel is at most one post a week.
const TRAVEL = [
  { id: 'free_slot', text: 'One free gap in a packed day away, a bit of floor, and nothing else.' },
  { id: 'no_gear_no_idea', text: 'No equipment, so you do a few push-ups and call it a day.' },
  { id: 'thin_walls', text: 'You want to move without waking the room next door.' },
  { id: 'hotel_floor_space', text: 'The only space is the strip of floor between the bed and the desk.' },
  { id: 'wrong_hour', text: 'Wide awake at the wrong hour after a long flight.' },
  { id: 'broken_streak', text: 'You promised to keep training on this trip and have not started.' },
];

// One useful thing per tip carousel. `facts` is everything the writer may state; any
// number it uses must appear here. General, widely accepted training guidance only.
export const TIP_TOPICS = [
  { id: 'log_feel', title: 'Log how a set felt, not only the weight', facts: 'The same weight can feel easy one day and nearly break you another. Writing down how it felt tells you when to add weight.' },
  { id: 'small_jumps', title: 'When to add weight', facts: 'Add weight when the same weight has felt easy more than once. Keep the jump small. If it feels hard or you fail, go down instead.' },
  { id: 'warmup_sets', title: 'Warm up for the lift you are about to do', facts: 'Do a few lighter sets of your first exercise before the working sets, adding weight gradually. It lets you practise the movement and notice anything that feels off.' },
  { id: 'rest_between', title: 'How long to rest between sets', facts: 'For heavy compound lifts rest about 2 to 3 minutes. For lighter accessory moves about 1 minute is usually enough. Cutting rest too short on heavy lifts costs you reps.' },
  { id: 'emom', title: 'What EMOM means', facts: 'Every minute on the minute: start the round at the top of each minute and rest whatever is left of it. If you have no rest left, do fewer reps.' },
  { id: 'amrap', title: 'How to pace an AMRAP', facts: 'As many rounds as possible before the clock stops. Start slower than feels necessary, keep a pace you can repeat, and count your rounds to beat next time.' },
  { id: 'busy_gym', title: 'What to do when the equipment is taken', facts: 'Swap for a move that trains the same pattern: a dumbbell press for a barbell press, a goblet squat for a back squat, a one-arm dumbbell row for a cable row.' },
  { id: 'push_pull_legs', title: 'Push, pull, legs without overthinking', facts: 'Push days train chest, shoulders and triceps. Pull days train back and biceps. Leg days train quads, hamstrings and glutes. Rotating them spreads the work and leaves each area time to recover.' },
  { id: 'comeback', title: 'Your first session back after a break', facts: 'Do less than you think you can: lighter weights and fewer sets than before. The goal of the first session is to want to come back for the second.' },
  { id: 'no_gear', title: 'Make bodyweight moves harder', facts: 'With no weights, slow the lowering part, add a pause at the hardest point, or move to a harder version such as a split squat instead of a squat.' },
  { id: 'short_session', title: 'A short session still counts', facts: 'Pick two or three big movements, do them in a circuit and keep the rest short. A short session you actually do beats a long one you skip.' },
  { id: 'form_first', title: 'When to stop a set', facts: 'Stop when your form changes, not when you can barely move. Leaving a rep or two in reserve on most sets is a sensible default.' },
];

function lru(pool, recent, rng) {
  const age = (a) => { const i = recent.indexOf(a.id); return i === -1 ? Infinity : i; };
  const best = Math.max(...pool.map(age));
  const ties = pool.filter((a) => age(a) === best);
  return ties[Math.floor(rng() * ties.length)];
}

// recent: ids already used, most recent first.
export const pickAngle = (travel, recent, rng = Math.random) => lru(travel ? TRAVEL : GYM, recent, rng);
export const pickTopic = (recent, rng = Math.random) => lru(TIP_TOPICS, recent, rng);
