import { describe, expect, it } from 'vitest';
import {
  bakePrice, CREATION_IN_EMBERS, EMBER_PRICES, EMBERS_PER_WEEK,
  FIRST_CHAMPION_IN_EMBERS, FIRST_CHAMPION_MAX_IN_EMBERS,
  IMAGE_PRICE_RESOLD, LEGACY_CREATION_IN_EMBERS, WELCOME_FLOOR, welcomeTopUp,
} from '../server/embers';
import { migrateCreations, refreshWeeklyGrant, spendEmbers, refundEmbers } from '../server/forge';
import { ForgeStore } from '../server/forge_store';

describe('Ember prices', () => {
  it('keeps the scaled Forge price table', () => {
    expect(bakePrice(5)).toBe(3246);
    expect(bakePrice(1)).toBe(1082);
    expect(bakePrice(0)).toBe(0);
    expect(CREATION_IN_EMBERS).toBe(12433);
    expect(FIRST_CHAMPION_IN_EMBERS).toBe(15457);
    expect(FIRST_CHAMPION_MAX_IN_EMBERS).toBe(20000);
    expect(EMBER_PRICES.image * 7 + CREATION_IN_EMBERS).toBe(15457);
    expect(IMAGE_PRICE_RESOLD * 7 + CREATION_IN_EMBERS).toBe(20000);
  });
});

describe('Ember ledger', () => {
  it('never grants Embers automatically to new or existing accounts', () => {
    const store = new ForgeStore(':memory:');
    try {
      const deps = { store, now: () => 1000 };
      refreshWeeklyGrant(deps, 1);
      refreshWeeklyGrant(deps, 1);
      expect(store.creditBalance(1)).toBe(0);
      expect(EMBERS_PER_WEEK).toBe(0);
      expect(WELCOME_FLOOR).toBe(0);
      expect(welcomeTopUp(0)).toBe(0);
      expect(welcomeTopUp(5000)).toBe(0);

      store.addCreditEntry({ accountId: 2, delta: 500, reason: 'existing_balance', at: 1 });
      // This balance is already denominated in Embers; do not run the one-time legacy conversion.
      store.addCreditEntry({ accountId: 2, delta: 0, reason: 'ember_migration', at: 1 });
      refreshWeeklyGrant(deps, 2);
      expect(store.creditBalance(2)).toBe(500);
    } finally {
      store.close();
    }
  });

  it('preserves legacy balances without granting anything new', () => {
    const store = new ForgeStore(':memory:');
    try {
      const deps = { store, now: () => 1 };
      store.addCreditEntry({ accountId: 3, delta: 3, reason: 'legacy_balance', at: 0 });
      migrateCreations(deps, 3, 1);
      expect(store.creditBalance(3)).toBe(3 * LEGACY_CREATION_IN_EMBERS);
      refreshWeeklyGrant(deps, 3);
      expect(store.creditBalance(3)).toBe(3 * LEGACY_CREATION_IN_EMBERS);
    } finally {
      store.close();
    }
  });

  it('still spends and refunds Embers normally', () => {
    const store = new ForgeStore(':memory:');
    try {
      const deps = { store, now: () => 5 };
      store.addCreditEntry({ accountId: 4, delta: 5000, reason: 'donation', at: 1 });
      store.addCreditEntry({ accountId: 4, delta: 0, reason: 'ember_migration', at: 1 });
      const spent = spendEmbers(deps, 4, EMBER_PRICES.model, 'forged_x');
      expect(spent).toEqual({ ok: true, spent: EMBER_PRICES.model, left: 5000 - EMBER_PRICES.model });
      refundEmbers(deps, 4, EMBER_PRICES.model, 'forged_x');
      expect(store.creditBalance(4)).toBe(5000);
    } finally {
      store.close();
    }
  });
});
