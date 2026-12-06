// The server-owned odds for a rewarded-video Ember grant.
export function rewardedEmberAmount(sample = Math.random()): 1 | 2 {
  if (!Number.isFinite(sample) || sample < 0 || sample > 1) {
    throw new RangeError('Reward sample must be between 0 and 1.');
  }
  return sample < 0.85 ? 1 : 2;
}
