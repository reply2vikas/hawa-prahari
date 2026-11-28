import type { Dispatch } from 'react';
import type { Activity, Intensity, Member, Persona, Setting } from '../../../shared/types.js';
import { INTENSITY_LABEL, PERSONA_LABEL, SETTING_LABEL } from '../labels.js';
import type { Action } from '../state.js';

interface Props {
  members: readonly Member[];
  activities: readonly Activity[];
  dispatch: Dispatch<Action>;
}

const num = (value: string, min: number, max: number): number =>
  Math.min(max, Math.max(min, Math.round(Number(value) || 0)));

type UpdateActivity = (patch: Partial<Omit<Activity, 'id'>>) => void;

function ActivityKind({
  activity,
  base,
  update,
}: {
  activity: Activity;
  base: string;
  update: UpdateActivity;
}) {
  return (
    <>
      <label htmlFor={`${base}-label`}>Activity</label>
      <input
        id={`${base}-label`}
        value={activity.label}
        maxLength={40}
        onChange={(e) => {
          update({ label: e.target.value });
        }}
      />
      <label htmlFor={`${base}-setting`}>Where</label>
      <select
        id={`${base}-setting`}
        value={activity.setting}
        onChange={(e) => {
          update({ setting: e.target.value as Setting });
        }}
      >
        {Object.entries(SETTING_LABEL).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <label htmlFor={`${base}-intensity`}>Effort</label>
      <select
        id={`${base}-intensity`}
        value={activity.intensity}
        onChange={(e) => {
          update({ intensity: e.target.value as Intensity });
        }}
      >
        {Object.entries(INTENSITY_LABEL).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </>
  );
}

function ActivityTime({
  activity,
  base,
  update,
}: {
  activity: Activity;
  base: string;
  update: UpdateActivity;
}) {
  return (
    <>
      <label htmlFor={`${base}-start`}>Starts (hour)</label>
      <input
        id={`${base}-start`}
        type="number"
        min={0}
        max={23}
        value={activity.startHour}
        onChange={(e) => {
          update({ startHour: num(e.target.value, 0, 23) });
        }}
      />
      <label htmlFor={`${base}-dur`}>Minutes</label>
      <input
        id={`${base}-dur`}
        type="number"
        min={10}
        max={720}
        step={5}
        value={activity.durationMin}
        onChange={(e) => {
          update({ durationMin: num(e.target.value, 10, 720) });
        }}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={activity.flexible}
          onChange={(e) => {
            update({ flexible: e.target.checked });
          }}
        />{' '}
        Time can change
      </label>
    </>
  );
}

function ActivityRow({ activity, dispatch }: { activity: Activity; dispatch: Dispatch<Action> }) {
  const update: UpdateActivity = (patch) => {
    dispatch({ type: 'updateActivity', id: activity.id, patch });
  };
  const base = `act-${activity.id}`;
  return (
    <fieldset className="activity">
      <legend className="visually-hidden">{activity.label}</legend>
      <ActivityKind activity={activity} base={base} update={update} />
      <ActivityTime activity={activity} base={base} update={update} />
      <button
        type="button"
        className="secondary"
        aria-label={`Remove ${activity.label}`}
        onClick={() => {
          dispatch({ type: 'removeActivity', id: activity.id });
        }}
      >
        Remove
      </button>
    </fieldset>
  );
}

function MemberBlock({
  member,
  activities,
  dispatch,
}: {
  member: Member;
  activities: readonly Activity[];
  dispatch: Dispatch<Action>;
}) {
  const update = (patch: Partial<Omit<Member, 'id'>>) => {
    dispatch({ type: 'updateMember', id: member.id, patch });
  };
  const base = `mem-${member.id}`;
  return (
    <li className="member">
      <div className="row">
        <label htmlFor={`${base}-name`}>Name</label>
        <input
          id={`${base}-name`}
          value={member.name}
          maxLength={24}
          onChange={(e) => {
            update({ name: e.target.value });
          }}
        />
        <label htmlFor={`${base}-age`}>Age</label>
        <input
          id={`${base}-age`}
          type="number"
          min={0}
          max={110}
          value={member.age}
          onChange={(e) => {
            update({ age: num(e.target.value, 0, 110) });
          }}
        />
        <label htmlFor={`${base}-persona`}>Who</label>
        <select
          id={`${base}-persona`}
          value={member.persona}
          onChange={(e) => {
            update({ persona: e.target.value as Persona });
          }}
        >
          {Object.entries(PERSONA_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="secondary"
          aria-label={`Remove ${member.name}`}
          onClick={() => {
            dispatch({ type: 'removeMember', id: member.id });
          }}
        >
          Remove
        </button>
      </div>
      {activities.map((a) => (
        <ActivityRow key={a.id} activity={a} dispatch={dispatch} />
      ))}
      <button
        type="button"
        className="link"
        onClick={() => {
          dispatch({ type: 'addActivity', memberId: member.id });
        }}
      >
        + Add an activity for {member.name}
      </button>
    </li>
  );
}

export function HouseholdEditor({ members, activities, dispatch }: Props) {
  return (
    <details className="editor">
      <summary>Edit household and activities by hand</summary>
      <ul className="members">
        {members.map((m) => (
          <MemberBlock
            key={m.id}
            member={m}
            activities={activities.filter((a) => a.memberId === m.id)}
            dispatch={dispatch}
          />
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          dispatch({ type: 'addMember' });
        }}
        disabled={members.length >= 6}
      >
        + Add a family member
      </button>
    </details>
  );
}
