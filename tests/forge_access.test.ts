import { describe, expect, it } from 'vitest';
import { FORGE_UNLOCK_EMBERS, forgeUnlocked } from '../server/forge_access';

describe('Forge Ember unlock', () => {
  it('keeps the Forge closed below 20,000 Embers', () => {
    expect(forgeUnlocked(0)).toBe(false);
    expect(forgeUnlocked(19_999)).toBe(false);
  });

  it('opens the Forge at exactly 20,000 Embers and above', () => {
    expect(FORGE_UNLOCK_EMBERS).toBe(20_000);
    expect(forgeUnlocked(20_000)).toBe(true);
    expect(forgeUnlocked(25_000)).toBe(true);
  });

  it('does not unlock on an invalid balance', () => {
    expect(forgeUnlocked(Number.NaN)).toBe(false);
    expect(forgeUnlocked(Number.POSITIVE_INFINITY)).toBe(false);
  });
});
