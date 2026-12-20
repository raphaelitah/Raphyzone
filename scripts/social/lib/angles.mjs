// Tip topics for the weekly writer, rotated least-recently-used first, so weeks do
// not retell the same idea. At two tips a week keep at least 20, or topics come back
// inside the 8-week repetition window. Add new entries freely.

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
  { id: 'soreness', title: 'Sore does not mean it worked', facts: 'Muscle soreness is common after new or unfamiliar exercises. It is not a reliable measure of how good a session was. Getting stronger or doing more reps over time is a better sign.' },
  { id: 'consistency', title: 'The plan you repeat beats the perfect one', facts: 'Progress comes from training regularly for months. A simple plan you actually follow beats a detailed one you drop. Missing one session does not undo anything: just do the next one.' },
  { id: 'tempo', title: 'Slow down the lowering', facts: 'Lowering the weight under control, about 2 to 3 seconds, keeps tension on the muscle and makes it harder to cheat with momentum.' },
  { id: 'brace', title: 'Brace before you lift', facts: 'Before a heavy squat or deadlift, take a breath into your belly and tighten your midsection as if someone were about to poke it. Keep it tight through the rep.' },
  { id: 'one_more', title: 'Add a rep before you add weight', facts: 'Pick a rep range. Keep the same weight until you reach the top of the range with good form, then add a little weight and start again at the bottom.' },
  { id: 'order', title: 'What to do first in a session', facts: 'Do the big lifts that use several joints first, while you are fresh, then the smaller accessory moves. Keep core work for later so your midsection is not tired under a heavy bar.' },
  { id: 'for_time', title: 'How to get through a For Time workout', facts: 'For time means finishing the listed work as fast as you can with good form. Break big numbers into small sets before you have to, and keep rests short and planned.' },
  { id: 'tabata', title: 'What a Tabata is', facts: 'Short bursts: 20 seconds of work, 10 seconds of rest, repeated. Choose a simple move you can do well when tired.' },
  { id: 'hinge', title: 'Squat or hinge', facts: 'In a squat your knees and hips bend together. In a hinge your hips go back and your knees bend only a little, as in a Romanian deadlift. Hinges train hamstrings and glutes.' },
  { id: 'grip', title: 'When your grip gives out first', facts: 'If your hands fail before your back does, finish your grip-heavy sets first, hold the last rep for a few seconds now and then, and use straps on the heaviest pulls if you want to.' },
  { id: 'track', title: 'Write down three things', facts: 'Note the exercise, the weight and the reps after each session. Next time you know exactly what to beat.' },
  { id: 'easy_day', title: 'Not every day is a hard day', facts: 'Mixing hard sessions with easier ones leaves room to recover. On a tired day, lighter weights and clean reps are a useful session.' },
];

function lru(pool, recent, rng) {
  const age = (a) => { const i = recent.indexOf(a.id); return i === -1 ? Infinity : i; };
  const best = Math.max(...pool.map(age));
  const ties = pool.filter((a) => age(a) === best);
  return ties[Math.floor(rng() * ties.length)];
}

// recent: ids already used, most recent first.
export const pickTopic = (recent, rng = Math.random) => lru(TIP_TOPICS, recent, rng);
