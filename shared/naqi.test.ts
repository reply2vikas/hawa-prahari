import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { indicativeIndex, subIndex } from './naqi.js';

describe('subIndex', () => {
  it.each([
    [0, 0, 'Good'],
    [30, 50, 'Good'],
    [60, 100, 'Satisfactory'],
    [90, 200, 'Moderate'],
    [120, 300, 'Poor'],
    [250, 400, 'Very Poor'],
    [251, 401, 'Severe'],
  ])('maps PM2.5 %d µg/m³ to index %d (%s) at CPCB band edges', (c, index, category) => {
    expect(subIndex('pm25', c)).toMatchObject({ index, category });
  });

  it('caps the index at 500 far above the Severe threshold', () => {
    expect(subIndex('pm25', 5000).index).toBe(500);
    expect(subIndex('co', 100).category).toBe('Severe');
  });

  it('treats negative concentrations as zero', () => {
    expect(subIndex('no2', -5).index).toBe(0);
  });

  it('is monotonic in concentration for every pollutant (property)', () => {
    const pollutants = ['pm25', 'pm10', 'no2', 'o3', 'so2', 'co'] as const;
    fc.assert(
      fc.property(
        fc.constantFrom(...pollutants),
        fc.double({ min: 0, max: 2000, noNaN: true }),
        fc.double({ min: 0, max: 2000, noNaN: true }),
        (p, a, b) => {
          const [lo, hi] = a <= b ? [a, b] : [b, a];
          expect(subIndex(p, lo).index).toBeLessThanOrEqual(subIndex(p, hi).index);
        },
      ),
    );
  });
});

describe('indicativeIndex', () => {
  it('needs PM2.5 or PM10', () => {
    expect(indicativeIndex({ no2: 50 })).toBeNull();
  });

  it('takes the highest sub-index and never claims to be official', () => {
    const result = indicativeIndex({ pm25: 95, pm10: 120, no2: 30 });
    expect(result).toMatchObject({ dominant: 'pm25', category: 'Poor', official: false });
    expect(result?.subIndices).toHaveLength(3);
  });
});
