import type { Household } from '../../shared/analyse.js';
import type { RoutineDraftData } from '../../shared/apiSchemas.js';
import type { IndoorSourceId } from '../../shared/assumptions.js';
import type { RoomAssumptions } from '../../shared/indoor.js';
import { SAMPLES, type Place } from '../../shared/samples.js';
import type { Commute } from '../../shared/transport.js';
import type { Activity, Member } from '../../shared/types.js';

export interface State {
  place: Place | null;
  household: Household;
  sampleId: string | null;
}

export type Action =
  | { type: 'loadSample'; id: string }
  | { type: 'setPlace'; place: Place }
  | { type: 'updateMember'; id: string; patch: Partial<Omit<Member, 'id'>> }
  | { type: 'addMember' }
  | { type: 'removeMember'; id: string }
  | { type: 'updateActivity'; id: string; patch: Partial<Omit<Activity, 'id'>> }
  | { type: 'addActivity'; memberId: string }
  | { type: 'removeActivity'; id: string }
  | { type: 'setRoom'; patch: Partial<RoomAssumptions> }
  | { type: 'toggleSource'; source: IndoorSourceId; hour: number }
  | { type: 'setPurifierWhenShut'; value: boolean }
  | { type: 'setCommute'; patch: Partial<Commute> }
  | { type: 'applyDraft'; draft: RoutineDraftData };

const first = SAMPLES[0];
if (!first) throw new Error('No sample households defined');

export const initialState: State = {
  place: first.place,
  household: first.household,
  sampleId: first.id,
};

let counter = 0;
const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

/** Convert a Gemini draft (already validated) into household members and activities. */
export function draftToHousehold(draft: RoutineDraftData, base: Household): Household {
  const members = draft.members.map((m) => ({ ...m, id: newId('m') }));
  const activities = draft.activities.flatMap((a) => {
    const member = members[a.memberIndex];
    if (!member) return [];
    const activity: Activity = {
      id: newId('a'),
      memberId: member.id,
      label: a.label,
      setting: a.setting,
      intensity: a.intensity,
      startHour: a.startHour,
      durationMin: a.durationMin,
      flexible: a.flexible,
    };
    return [activity];
  });
  return { ...base, members, activities, commute: draft.commute ?? base.commute };
}

function withHousehold(state: State, household: Household): State {
  return { ...state, household, sampleId: null };
}

function memberActions(state: State, action: Action): State | null {
  const h = state.household;
  switch (action.type) {
    case 'updateMember':
      return withHousehold(state, {
        ...h,
        members: h.members.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
      });
    case 'addMember':
      return withHousehold(state, {
        ...h,
        members: [
          ...h.members,
          { id: newId('m'), name: 'New member', age: 30, persona: 'commuter' },
        ],
      });
    case 'removeMember':
      return withHousehold(state, {
        ...h,
        members: h.members.filter((m) => m.id !== action.id),
        activities: h.activities.filter((a) => a.memberId !== action.id),
      });
    default:
      return null;
  }
}

function activityActions(state: State, action: Action): State | null {
  const h = state.household;
  switch (action.type) {
    case 'updateActivity':
      return withHousehold(state, {
        ...h,
        activities: h.activities.map((a) => (a.id === action.id ? { ...a, ...action.patch } : a)),
      });
    case 'addActivity': {
      const activity: Activity = {
        id: newId('a'),
        memberId: action.memberId,
        label: 'Walk',
        setting: 'outdoor',
        intensity: 'moderate',
        startHour: 7,
        durationMin: 30,
        flexible: true,
      };
      return withHousehold(state, { ...h, activities: [...h.activities, activity] });
    }
    case 'removeActivity':
      return withHousehold(state, {
        ...h,
        activities: h.activities.filter((a) => a.id !== action.id),
      });
    default:
      return null;
  }
}

function homeActions(state: State, action: Action): State | null {
  const h = state.household;
  switch (action.type) {
    case 'setRoom':
      return withHousehold(state, { ...h, room: { ...h.room, ...action.patch } });
    case 'toggleSource': {
      const exists = h.sources.some((s) => s.source === action.source && s.hour === action.hour);
      const sources = exists
        ? h.sources.filter((s) => !(s.source === action.source && s.hour === action.hour))
        : [...h.sources, { source: action.source, hour: action.hour }];
      return withHousehold(state, { ...h, sources });
    }
    case 'setPurifierWhenShut':
      return withHousehold(state, { ...h, purifierWhenShut: action.value });
    case 'setCommute':
      return withHousehold(state, { ...h, commute: { ...h.commute, ...action.patch } });
    default:
      return null;
  }
}

export function reducer(state: State, action: Action): State {
  if (action.type === 'loadSample') {
    const sample = SAMPLES.find((s) => s.id === action.id);
    return sample
      ? { place: sample.place, household: sample.household, sampleId: sample.id }
      : state;
  }
  if (action.type === 'setPlace') return { ...state, place: action.place };
  if (action.type === 'applyDraft')
    return withHousehold(state, draftToHousehold(action.draft, state.household));
  return (
    memberActions(state, action) ??
    activityActions(state, action) ??
    homeActions(state, action) ??
    state
  );
}
