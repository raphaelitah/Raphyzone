// Rejects model output that breaks a format's rules; a rejection triggers a retry.

const NUM_WORDS = { five: 5, ten: 10, fifteen: 15, twenty: 20, 'twenty-five': 25, thirty: 30, 'thirty-five': 35, forty: 40, 'forty-five': 45, fifty: 50, sixty: 60, ninety: 90 };

// Every "N minutes" the post mentions (digits or words) must be the chosen workout's length.
function wrongDurations(text, minutes) {
  const found = [];
  for (const m of text.matchAll(/(\d+)\s*(?:-|\s)?\s*(?:min|mins|minutes?)\b/gi)) found.push(Number(m[1]));
  for (const m of text.matchAll(/\b(five|ten|fifteen|twenty|twenty[- ]five|thirty|thirty[- ]five|forty|forty[- ]five|fifty|sixty|ninety)[- ]?(?:min|mins|minutes?)\b/gi)) found.push(NUM_WORDS[m[1].toLowerCase().replace(' ', '-')]);
  return found.filter((n) => n !== Math.round(Number(minutes)));
}

export function validatePost(format, out, { minutes, topic } = {}) {
  if (!out.hook || !out.caption) throw new Error('missing hook/caption');
  if (!Array.isArray(out.hashtags) || out.hashtags.length < 5) throw new Error('too few hashtags');
  const max = { workout: 48, app: 44, tip: 70 }[format];
  if (out.hook.length > max) throw new Error(`hook is over ${max} characters`);
  const text = [out.hook, out.caption, ...(out.slides || []).flatMap((s) => [s.title, s.body])].join(' . ').replace(/’/g, "'");
  if (/\b(I|I'm|I've|I'll|I'd|me|my|mine|myself)\b/.test(text)) throw new Error('first person used; write to "you"');
  if (/\b30[- ]?days?\b|free trial/i.test(text)) throw new Error('mentions a number of days / free trial');
  if (minutes) {
    const bad = wrongDurations(text, minutes);
    if (bad.length) throw new Error(`mentions ${bad.join(', ')} minutes but the workout is ${minutes}`);
  }
  if (format === 'tip') {
    if (!Array.isArray(out.slides) || out.slides.length < 4 || out.slides.length > 6) throw new Error('tip carousel needs 4-6 slides');
    if (/raphyzone/i.test(text)) throw new Error('a tip must not mention Raphyzone');
    const allowed = new Set(`${topic.title} ${topic.facts}`.match(/\d+/g) || []);
    const invented = (text.match(/\d+/g) || []).filter((n) => !allowed.has(n));
    if (invented.length) throw new Error(`numbers not in the facts: ${invented.join(', ')}`);
  }
  return out;
}
