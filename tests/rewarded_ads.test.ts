import { describe, expect, it } from 'vitest';
import { rewardedEmberAmount } from '../server/rewarded_ads';
import { ForgeStore } from '../server/forge_store';

describe('rewarded video Ember rewards', () => {
  it('uses the agreed 85/15 boundaries', () => {
    expect(rewardedEmberAmount(0)).toBe(1);
    expect(rewardedEmberAmount(0.849999)).toBe(1);
    expect(rewardedEmberAmount(0.85)).toBe(2);
    expect(rewardedEmberAmount(1)).toBe(2);
  });

  it('rejects invalid random samples', () => {
    expect(() => rewardedEmberAmount(-0.1)).toThrow(RangeError);
    expect(() => rewardedEmberAmount(1.1)).toThrow(RangeError);
  });

  it('credits one account once and rejects replay or another owner', () => {
    const store = new ForgeStore(':memory:');
    try {
      store.issueRewardChallenge(7, 'a'.repeat(48), 10_000, 1_000);
      expect(store.claimRewardChallenge(8, 'a'.repeat(48), 1, 2_000)).toBe(false);
      expect(store.claimRewardChallenge(7, 'a'.repeat(48), 2, 2_000)).toBe(true);
      expect(store.creditBalance(7)).toBe(2);
      expect(store.claimRewardChallenge(7, 'a'.repeat(48), 1, 2_100)).toBe(false);
      expect(store.creditBalance(7)).toBe(2);
    } finally {
      store.close();
    }
  });

  it('rejects expired reward tickets', () => {
    const store = new ForgeStore(':memory:');
    try {
      store.issueRewardChallenge(3, 'b'.repeat(48), 1_500, 1_000);
      expect(store.claimRewardChallenge(3, 'b'.repeat(48), 1, 1_500)).toBe(false);
      expect(store.creditBalance(3)).toBe(0);
    } finally {
      store.close();
    }
  });
});
