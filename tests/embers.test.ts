// Ember pricing, legacy balance migration, and explicit spending/refunds.
// New accounts receive no automatic weekly or welcome credits.

import { describe, expect, it } from 'vitest';
import {
  bakePrice,
  CREATION_IN_EMBERS,
  EMBER_PRICES,
  IMAGE_PRICE_RESOLD,
} from '../server/embers';
import {
  type ForgeDeps,
  migrateCreations,
  refundEmbers,
  spendEmbers,
} from '../server/forge';
import { ForgeStore } from '../server/forge_store';

function rig(now: () => number): ForgeDeps {
  return { store: new ForgeStore(':memory:'), now };
}

describe('the ember prices', () => {
  it('prices a bake by its clips', () => {
    expect(bakePrice(5)).toBe(30);
    expect(bakePrice(1)).toBe(10);
    expect(bakePrice(0)).toBe(0);
  });

  it('keeps the champion creation price unchanged', () => {
    expect(CREATION_IN_EMBERS).toBe(115);
    expect(IMAGE_PRICE_RESOLD * 7 + CREATION_IN_EMBERS).toBe(185);
    expect(EMBER_PRICES.image * 7 + CREATION_IN_EMBERS).toBe(143);
  });
});

describe('the Ember ledger', () => {
  it('does not create credits just by visiting the Forge', () => {
    const deps = rig(() => 1);
    try {
      migrateCreations(deps, 1, 1);
      expect(deps.store.creditBalance(1)).toBe(0);
      migrateCreations(deps, 1, 2);
      expect(deps.store.creditBalance(1)).toBe(0);
      // Time passing beyond a weekly cycle must not issue any automatic grant.
      migrateCreations(deps, 1, 8 * 24 * 60 * 60 * 1000);
      expect(deps.store.creditBalance(1)).toBe(0);
    } finally {
      deps.store.close();
    }
  });

  it('carries a legacy creation balance across exactly once', () => {
    const deps = rig(() => 1);
    try {
      deps.store.addCreditEntry({ accountId: 1, delta: 3, reason: 'weekly_grant', at: 0 });
      deps.store.addCreditEntry({ accountId: 1, delta: -1, reason: 'finalize', ref: 'x', at: 0 });
      migrateCreations(deps, 1, 1);
      expect(deps.store.creditBalance(1)).toBe(2 * CREATION_IN_EMBERS);
      migrateCreations(deps, 1, 2);
      expect(deps.store.creditBalance(1)).toBe(2 * CREATION_IN_EMBERS);
    } finally {
      deps.store.close();
    }
  });

  it('spends, refuses overdraw, and refunds whole', () => {
    const deps = rig(() => 5);
    try {
      deps.store.addCreditEntry({ accountId: 1, delta: 50, reason: 'ad_reward', at: 1 });
      // This is already an Ember-denominated balance, not a legacy creation count.
      deps.store.addCreditEntry({ accountId: 1, delta: 0, reason: 'ember_migration', at: 1 });
      const ok = spendEmbers(deps, 1, EMBER_PRICES.model, 'forged_x');
      expect(ok).toEqual({ ok: true, spent: 30, left: 20 });
      const no = spendEmbers(deps, 1, 300, 'forged_x');
      expect(no).toMatchObject({ ok: false });
      expect(deps.store.creditBalance(1)).toBe(20);
      refundEmbers(deps, 1, EMBER_PRICES.model, 'forged_x');
      expect(deps.store.creditBalance(1)).toBe(50);
    } finally {
      deps.store.close();
    }
  });
});
