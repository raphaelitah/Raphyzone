// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { assertFresh } from './repetition.mjs';
import { validatePost } from './validate.mjs';
import { planFor, isTravelWeek, PLAN } from './rotation.mjs';
import { pickTopic, TIP_TOPICS } from './angles.mjs';

const tags = ['a', 'b', 'c', 'd', 'e'];
const story = (lines, seconds = 3) => ({ hook: lines[0], caption: 'Short one.', hashtags: tags, scenes: lines.map((t) => ({ on_screen_text: t, seconds })) });
const old = { hook: 'Chest or legs today', script: { scenes: [{ on_screen_text: 'Chest or legs today' }, { on_screen_text: 'So the bench stays empty' }] } };

describe('repetition', () => {
  it('rejects a used opening, a used ending and the stock lines', () => {
    expect(() => assertFresh(story(['Chest or legs? Again.', 'b', 'Nothing gets done']), [old])).toThrow(/opening/);
    expect(() => assertFresh(story(['Your shoes are on', 'b', 'So the bench stays empty']), [old])).toThrow(/ending/);
    expect(() => assertFresh(story(['Your shoes are on', 'b', 'Raphyzone removes the mental load.']), [])).toThrow(/pitch/);
    expect(() => assertFresh(story(['Your shoes are on', 'b', 'Nothing gets done']), [old])).not.toThrow();
  });
});

describe('format rules', () => {
  it('keeps story reels within 15 seconds with the end card', () => {
    expect(() => validatePost('story', story(['One', 'Two', 'Three']))).not.toThrow();
    expect(() => validatePost('story', story(['One', 'Two', 'Three', 'Four'], 4))).toThrow(/over 13/);
  });
  it('rejects invented numbers in tips and wrong durations in workouts', () => {
    const tip = { hook: 'Rest', caption: 'c', hashtags: tags, slides: [{ title: 'Rest' }, { title: 'a' }, { title: 'b' }, { title: 'Wait 90 seconds' }] };
    expect(() => validatePost('tip', tip, { topic: TIP_TOPICS[0] })).toThrow(/numbers/);
    expect(() => validatePost('workout', { hook: 'For a 20 minute gap', caption: 'c', hashtags: tags }, { minutes: 30 })).toThrow(/minutes/);
  });
});

describe('rotation', () => {
  it('posts four a week, travel every other week, and still knows old slots', () => {
    expect(PLAN.map((p) => p.format)).toEqual(['workout', 'app', 'tip', 'story']);
    expect(isTravelWeek('2026-12-28')).toBe(true);
    expect(isTravelWeek('2027-01-04')).toBe(false);
    expect(planFor(6).format).toBe('workout');
  });
  it('picks an unused tip topic first', () => {
    const recent = TIP_TOPICS.slice(1).map((t) => t.id);
    expect(pickTopic(recent).id).toBe(TIP_TOPICS[0].id);
  });
});
