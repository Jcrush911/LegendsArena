// Reward policy for one successfully completed rewarded-ad view.
// The caller must first receive trusted confirmation from the ad provider;
// this module deliberately does not expose an HTTP grant endpoint.

export type RewardedAdEmberReward = 1 | 2;

/**
 * Roll the Ember amount for one verified rewarded-ad completion.
 * 75% of outcomes grant 1 Ember; 25% grant 2 Embers.
 * The random source is injectable so the distribution is deterministic in tests.
 */
export function rollRewardedAdEmbers(random: () => number = Math.random): RewardedAdEmberReward {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('random source must return a number in [0, 1)');
  }
  return value < 0.75 ? 1 : 2;
}
