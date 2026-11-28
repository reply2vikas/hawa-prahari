import type { Pollutant } from './types.js';

/** CPCB category names, in order of increasing severity. */
export const NAQI_CATEGORIES = [
  'Good',
  'Satisfactory',
  'Moderate',
  'Poor',
  'Very Poor',
  'Severe',
] as const;
export type NaqiCategory = (typeof NAQI_CATEGORIES)[number];

/** Upper concentration of each CPCB band (Good … Very Poor). Above the last value is Severe. */
const BAND_UPPER: Record<Pollutant, readonly [number, number, number, number, number]> = {
  pm25: [30, 60, 90, 120, 250], // µg/m³, 24-h
  pm10: [50, 100, 250, 350, 430], // µg/m³, 24-h
  no2: [40, 80, 180, 280, 400], // µg/m³, 24-h
  o3: [50, 100, 168, 208, 748], // µg/m³, 8-h
  so2: [40, 80, 380, 800, 1600], // µg/m³, 24-h
  co: [1, 2, 10, 17, 34], // mg/m³, 8-h
};

const INDEX_UPPER = [50, 100, 200, 300, 400] as const;
const MAX_INDEX = 500;

export interface SubIndex {
  pollutant: Pollutant;
  index: number;
  category: NaqiCategory;
}

/**
 * CPCB sub-index by linear interpolation inside the concentration band.
 * The Severe band has no published upper concentration, so Hawa Prahari interpolates it up to
 * twice the Severe threshold and caps the index at 500 (documented in METHODOLOGY.md).
 */
export function subIndex(pollutant: Pollutant, concentration: number): SubIndex {
  const c = Math.max(0, concentration);
  const b = bandOf(BAND_UPPER[pollutant], c);
  const fraction = b.highC === b.lowC ? 1 : (c - b.lowC) / (b.highC - b.lowC);
  const index = Math.min(MAX_INDEX, Math.round(b.lowI + fraction * (b.highI - b.lowI)));
  return { pollutant, index, category: NAQI_CATEGORIES[b.band] ?? 'Severe' };
}

/** Concentration and index range of the band containing c. Severe extends to twice its threshold. */
function bandOf(uppers: readonly number[], c: number) {
  let band = uppers.findIndex((upper) => c <= upper);
  if (band === -1) band = uppers.length;
  const lowC = band === 0 ? 0 : (uppers[band - 1] ?? 0);
  const highC = uppers[band] ?? lowC * 2;
  const lowI = band === 0 ? 0 : (INDEX_UPPER[band - 1] ?? 0) + 1;
  const highI = INDEX_UPPER[band] ?? MAX_INDEX;
  return { band, lowC, highC, lowI, highI };
}

export interface IndicativeIndex {
  index: number;
  category: NaqiCategory;
  dominant: Pollutant;
  subIndices: SubIndex[];
  /** Always false: a live reading never meets CPCB's averaging and completeness rules. */
  official: false;
}

/**
 * Indicative index = highest available sub-index. Returns null without PM2.5 or PM10,
 * because CPCB requires one of them for any overall index.
 */
export function indicativeIndex(
  readings: Partial<Record<Pollutant, number>>,
): IndicativeIndex | null {
  if (readings.pm25 === undefined && readings.pm10 === undefined) return null;
  const subIndices = (Object.keys(readings) as Pollutant[]).flatMap((p) => {
    const value = readings[p];
    return value === undefined ? [] : [subIndex(p, value)];
  });
  const top = subIndices.reduce((best, s) => (s.index > best.index ? s : best));
  return {
    index: top.index,
    category: top.category,
    dominant: top.pollutant,
    subIndices,
    official: false,
  };
}
