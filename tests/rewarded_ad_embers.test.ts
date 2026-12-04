import { describe, expect, it } from 'vitest';
import { rollRewardedAdEmbers } from '../server/rewarded_ad_embers';

describe('rewarded-ad Ember rewards', () => {
  it('grants 1 Ember for the 75% outcome range', () => {
    expect(rollRewardedAdEmbers(() => 0)).toBe(1);
    expect(rollRewardedAdEmbers(() => 0.749999)).toBe(1);
  });

  it('grants 2 Embers for the 25% outcome range', () => {
    expect(rollRewardedAdEmbers(() => 0.75)).toBe(2);
    expect(rollRewardedAdEmbers(() => 0.999999)).toBe(2);
  });

  it('rejects an invalid random source result', () => {
    expect(() => rollRewardedAdEmbers(() => -0.01)).toThrow(RangeError);
    expect(() => rollRewardedAdEmbers(() => 1)).toThrow(RangeError);
    expect(() => rollRewardedAdEmbers(() => Number.NaN)).toThrow(RangeError);
  });
});
