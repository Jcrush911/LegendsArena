import { describe, expect, it } from 'vitest';
import { FORGE_UNLOCK_EMBERS, forgeUnlocked } from '../server/forge_access';

describe('Forge Ember unlock', () => {
  it('stays locked below 20,000 Embers', () => {
    expect(forgeUnlocked(0)).toBe(false);
    expect(forgeUnlocked(19_999)).toBe(false);
  });

  it('unlocks at 20,000 Embers and remains unlocked above it', () => {
    expect(FORGE_UNLOCK_EMBERS).toBe(20_000);
    expect(forgeUnlocked(20_000)).toBe(true);
    expect(forgeUnlocked(20_001)).toBe(true);
  });

  it('rejects invalid balances', () => {
    expect(forgeUnlocked(Number.NaN)).toBe(false);
    expect(forgeUnlocked(Number.POSITIVE_INFINITY)).toBe(false);
  });
});
