import type { Dispatch } from 'react';
import {
  MODES,
  monthlyCo2Kg,
  type Commute,
  type Mode,
  type SwapResult,
} from '../../../shared/transport.js';
import type { Action } from '../state.js';

interface Props {
  commute: Commute;
  swaps: readonly SwapResult[];
  dispatch: Dispatch<Action>;
}

export function Alternatives({ commute, swaps, dispatch }: Props) {
  const set = (patch: Partial<Commute>) => {
    dispatch({ type: 'setCommute', patch });
  };
  return (
    <section aria-labelledby="alt-heading" className="card">
      <h2 id="alt-heading">6. Cleaner ways to get around</h2>
      <div className="row">
        <label htmlFor="commute-mode">Usual commute</label>
        <select
          id="commute-mode"
          value={commute.mode}
          onChange={(e) => {
            set({ mode: e.target.value as Mode });
          }}
        >
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <option key={m} value={m}>
              {MODES[m].label}
            </option>
          ))}
        </select>
        <label htmlFor="commute-km">One way (km)</label>
        <input
          id="commute-km"
          type="number"
          min={0}
          max={100}
          value={commute.oneWayKm}
          onChange={(e) => {
            set({ oneWayKm: Math.max(0, Number(e.target.value) || 0) });
          }}
        />
        <label htmlFor="commute-days">Days a week</label>
        <input
          id="commute-days"
          type="number"
          min={0}
          max={7}
          value={commute.daysPerWeek}
          onChange={(e) => {
            set({ daysPerWeek: Math.min(7, Math.max(0, Math.round(Number(e.target.value) || 0))) });
          }}
        />
      </div>
      <p>
        Now: about <strong>{monthlyCo2Kg(commute).toFixed(1)} kg CO2</strong> a month.
      </p>
      <table>
        <caption className="visually-hidden">
          Monthly CO2 if you switched mode for the same trips
        </caption>
        <thead>
          <tr>
            <th scope="col">Switch to</th>
            <th scope="col">kg CO2 / month</th>
            <th scope="col">Saved</th>
          </tr>
        </thead>
        <tbody>
          {swaps.map((s) => (
            <tr key={s.mode}>
              <th scope="row">{MODES[s.mode].label}</th>
              <td>{s.monthlyCo2Kg.toFixed(1)}</td>
              <td>{s.savedKg > 0 ? `${s.savedKg.toFixed(1)} kg` : 'none'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Per-passenger factors from TERI&apos;s 2023 Delhi study, used as an estimate for other
        cities. These figures estimate commute CO2 only; they do not calculate local PM2.5,
        street-level exhaust, or personal exposure. Walking and cycling have zero tailpipe CO2 in
        this comparison, but can involve more outdoor exertion, so time them with the day plan.
      </p>
    </section>
  );
}
