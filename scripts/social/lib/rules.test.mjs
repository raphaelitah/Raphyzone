// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { assertFresh } from './repetition.mjs';
import { validatePost } from './validate.mjs';
import { planFor, PLAN } from './rotation.mjs';
import { pickTopic, TIP_TOPICS } from './angles.mjs';

const tags = ['a', 'b', 'c', 'd', 'e'];
const post = (lines) => ({ hook: lines[0], caption: 'Short one.', hashtags: tags, slides: lines.map((title) => ({ title })) });
const old = { hook: 'Chest or legs today', script: { scenes: [{ on_screen_text: 'Chest or legs today' }, { on_screen_text: 'So the bench stays empty' }] } };

describe('repetition', () => {
  it('rejects a used opening, a used ending and the stock lines', () => {
    expect(() => assertFresh(post(['Chest or legs? Again.', 'b', 'Nothing gets done']), [old])).toThrow(/opening/);
    expect(() => assertFresh(post(['Your shoes are on', 'b', 'So the bench stays empty']), [old])).toThrow(/ending/);
    expect(() => assertFresh(post(['Your shoes are on', 'b', 'Raphyzone removes the mental load.']), [])).toThrow(/pitch/);
    expect(() => assertFresh(post(['Your shoes are on', 'b', 'Nothing gets done']), [old])).not.toThrow();
  });
});

describe('format rules', () => {
  it('rejects invented numbers in tips and wrong durations in workouts', () => {
    const tip = { hook: 'Rest', caption: 'c', hashtags: tags, slides: [{ title: 'Rest' }, { title: 'a' }, { title: 'b' }, { title: 'Wait 90 seconds' }] };
    expect(() => validatePost('tip', tip, { topic: TIP_TOPICS[0] })).toThrow(/numbers/);
    expect(() => validatePost('workout', { hook: 'For a 20 minute gap', caption: 'c', hashtags: tags }, { minutes: 30 })).toThrow(/minutes/);
  });
});

describe('rotation', () => {
  it('posts five a week with no story reels, and still knows old slots', () => {
    expect(PLAN.map((p) => p.format)).toEqual(['workout', 'tip', 'app', 'workout', 'tip']);
    expect(planFor(6).format).toBe('workout');
  });
  it('has enough tip topics not to repeat within 8 weeks', () => {
    expect(TIP_TOPICS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(TIP_TOPICS.map((t) => t.id)).size).toBe(TIP_TOPICS.length);
  });
  it('picks an unused tip topic first', () => {
    const recent = TIP_TOPICS.slice(1).map((t) => t.id);
    expect(pickTopic(recent).id).toBe(TIP_TOPICS[0].id);
  });
});
