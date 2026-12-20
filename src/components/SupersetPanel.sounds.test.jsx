import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react';

const events = [];
vi.mock('@/lib/timerSounds', () => ({
  playCountdownBeep: () => events.push('tick'),
  playGoBeep: () => events.push('go'),
  primeTimerAudio: () => {},
  isTimerAudioMuted: () => false,
  setTimerAudioMuted: () => {},
}));

import SupersetPanel from './SupersetPanel';

beforeEach(() => { events.length = 0; vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); cleanup(); });

const exercises = [{ key: 'a', exercise_name: 'Push-up' }];
const sec = (n) => { for (let i = 0; i < n; i++) act(() => { vi.advanceTimersByTime(1000); }); };
const click = (name) => act(() => { fireEvent.click(screen.getByRole('button', { name })); });

describe('SupersetPanel / solo sets / ladders / circuits', () => {
  it('lead-in beeps 3-2-1 then Go', () => {
    render(<SupersetPanel exercises={exercises} rounds={2} restSec={30} />);
    click(/start set/i);
    sec(10);
    expect(events).toEqual(['tick', 'tick', 'tick', 'go']);
  });

  it.each([30, 10, 5, 4])('rest of %is beeps 3-2-1 then Go', (rest) => {
    render(<SupersetPanel exercises={exercises} rounds={2} restSec={rest} />);
    click(/start set/i);
    sec(10);
    events.length = 0;
    click(/done/i);
    sec(rest);
    expect(events).toEqual(['tick', 'tick', 'tick', 'go']);
  });
});

describe('SupersetPanel timed sets', () => {
  const hold = (sides = 1) => [{ key: 'h', exercise_name: 'Hollow Hold', timed: { seconds: 30, sides } }];
  const start = (props) => {
    render(<SupersetPanel rounds={2} restSec={60} {...props} />);
    click(/start set/i);
    sec(10);
    events.length = 0;
  };

  it('counts down from the target, beeps 3-2-1 Go, then finishes the set and rests', () => {
    const onExerciseElapsed = vi.fn();
    start({ exercises: hold(), onExerciseElapsed });
    expect(screen.getByText('00:30')).not.toBeNull();
    sec(10);
    expect(screen.getByText('00:20')).not.toBeNull();
    sec(20);
    expect(events).toEqual(['tick', 'tick', 'tick', 'go']);
    expect(screen.getByText('Rest')).not.toBeNull();
    expect(onExerciseElapsed).toHaveBeenCalledWith('h', 30);
  });

  it('runs both sides of an "each side" hold', () => {
    const onExerciseElapsed = vi.fn();
    start({ exercises: hold(2), onExerciseElapsed });
    sec(30);
    expect(screen.getByText('Side 2 of 2')).not.toBeNull();
    expect(screen.getByText('00:30')).not.toBeNull();
    sec(30);
    expect(events).toEqual(['tick', 'tick', 'tick', 'go', 'tick', 'tick', 'tick', 'go']);
    expect(onExerciseElapsed).toHaveBeenCalledWith('h', 60);
  });

  it('records only the target when a restored set ran out in the background', () => {
    const onExerciseElapsed = vi.fn();
    render(<SupersetPanel exercises={hold()} rounds={1} restSec={0} onExerciseElapsed={onExerciseElapsed}
      initialState={{ phase: 'running', startAt: Date.now() - 300000, hasStartedBlock: true }} />);
    sec(1);
    expect(onExerciseElapsed).toHaveBeenCalledWith('h', 30);
  });
});
