import { describe, expect, it } from 'vitest';
import { SAMPLES } from '../../shared/samples';
import { initialState, reducer } from './state';

describe('reducer', () => {
  it('loads a sample with its place and household', () => {
    const s = reducer(initialState, { type: 'loadSample', id: 'bengaluru-student' });
    expect(s.place?.name).toBe('Bengaluru');
    expect(s.sampleId).toBe('bengaluru-student');
  });

  it('ignores unknown samples', () => {
    expect(reducer(initialState, { type: 'loadSample', id: 'nope' })).toBe(initialState);
  });

  it('editing marks the household as custom and removing a member removes their activities', () => {
    const s = reducer(initialState, { type: 'removeMember', id: 'm2' });
    expect(s.sampleId).toBeNull();
    expect(s.household.activities.some((a) => a.memberId === 'm2')).toBe(false);
  });

  it('adds and updates members and activities', () => {
    let s = reducer(initialState, { type: 'addMember' });
    const added = s.household.members.at(-1)!;
    s = reducer(s, { type: 'updateMember', id: added.id, patch: { age: 70, persona: 'senior' } });
    s = reducer(s, { type: 'addActivity', memberId: added.id });
    const activity = s.household.activities.at(-1)!;
    s = reducer(s, { type: 'updateActivity', id: activity.id, patch: { startHour: 15 } });
    expect(s.household.members.at(-1)).toMatchObject({ age: 70, persona: 'senior' });
    expect(s.household.activities.at(-1)?.startHour).toBe(15);
    s = reducer(s, { type: 'removeActivity', id: activity.id });
    expect(s.household.activities.some((a) => a.id === activity.id)).toBe(false);
  });

  it('toggles indoor sources on and off', () => {
    const on = reducer(initialState, { type: 'toggleSource', source: 'coil', hour: 21 });
    expect(on.household.sources).toContainEqual({ source: 'coil', hour: 21 });
    const off = reducer(on, { type: 'toggleSource', source: 'coil', hour: 21 });
    expect(off.household.sources).not.toContainEqual({ source: 'coil', hour: 21 });
  });

  it('updates the room, purifier switch and commute', () => {
    let s = reducer(initialState, { type: 'setRoom', patch: { purifierCadr: 300 } });
    s = reducer(s, { type: 'setPurifierWhenShut', value: true });
    s = reducer(s, { type: 'setCommute', patch: { mode: 'metro' } });
    expect(s.household.room.purifierCadr).toBe(300);
    expect(s.household.purifierWhenShut).toBe(true);
    expect(s.household.commute.mode).toBe('metro');
  });

  it('applies a draft, linking activities to new members and keeping the commute when none is given', () => {
    const s = reducer(initialState, {
      type: 'applyDraft',
      draft: {
        members: [{ name: 'Neha', age: 15, persona: 'student' }],
        activities: [
          {
            memberIndex: 0,
            label: 'Football',
            setting: 'outdoor',
            intensity: 'high',
            startHour: 7,
            durationMin: 60,
            flexible: true,
          },
          {
            memberIndex: 3,
            label: 'Orphan',
            setting: 'home',
            intensity: 'light',
            startHour: 9,
            durationMin: 30,
            flexible: false,
          },
        ],
        commute: null,
      },
    });
    expect(s.household.members).toHaveLength(1);
    expect(s.household.activities).toHaveLength(1);
    expect(s.household.activities[0]?.memberId).toBe(s.household.members[0]?.id);
    expect(s.household.commute).toEqual(SAMPLES[0]!.household.commute);
  });

  it('sets a searched place without touching the household', () => {
    const place = { name: 'Pune', region: 'Maharashtra', latitude: 18.52, longitude: 73.86 };
    const s = reducer(initialState, { type: 'setPlace', place });
    expect(s.place).toBe(place);
    expect(s.household).toBe(initialState.household);
  });
});
