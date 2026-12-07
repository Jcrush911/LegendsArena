import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { ForgeStore } from '../server/forge_store';
import { verifyYandexPurchaseSignature } from '../server/yandex_iap';

function signed(data: unknown, secret = 'test-secret'): string {
  const payload = JSON.stringify({ algorithm: 'HMAC-SHA256', issuedAt: 1_700_000_000, data });
  const mac = createHmac('sha256', secret).update(payload).digest('base64');
  return `${mac}.${Buffer.from(payload).toString('base64')}`;
}

describe('Yandex signed purchase receipts', () => {
  it('verifies a single purchase signature', () => {
    const result = verifyYandexPurchaseSignature(signed({
      token: 'token-1',
      product: { id: 'support_50' },
      developerPayload: 'a'.repeat(64),
    }), 'test-secret');
    expect(result).toEqual([{
      token: 'token-1',
      productId: 'support_50',
      developerPayload: 'a'.repeat(64),
    }]);
  });

  it('reads the purchase array returned by getPurchases', () => {
    const result = verifyYandexPurchaseSignature(signed([{
      token: 'token-2',
      product: { id: 'support_50' },
      developerPayload: 'b'.repeat(64),
    }]), 'test-secret');
    expect(result?.[0]?.token).toBe('token-2');
  });

  it('rejects a changed payload and a wrong secret', () => {
    const receipt = signed({ token: 'token-3', product: { id: 'support_50' } });
    expect(verifyYandexPurchaseSignature(receipt, 'wrong-secret')).toBeNull();
    const [mac, payload] = receipt.split('.');
    const changed = `${mac}.${Buffer.from(Buffer.from(payload!, 'base64').toString() + ' ').toString('base64')}`;
    expect(verifyYandexPurchaseSignature(changed, 'test-secret')).toBeNull();
  });
});

describe('Yandex purchase ledger', () => {
  let store: ForgeStore | null = null;
  afterEach(() => {
    store?.close();
    store = null;
  });

  it('credits once and binds the receipt to the account intent', () => {
    store = new ForgeStore(':memory:');
    store.createYandexIapIntent(7, 'nonce-1', 100, 10_000);
    expect(store.applyYandexIapPurchase(7, 'token-1', 'support_50', 'nonce-1', 100, 200)).toBe(true);
    expect(store.creditBalance(7)).toBe(100);
    expect(store.applyYandexIapPurchase(7, 'token-1', 'support_50', 'nonce-1', 100, 300)).toBe(true);
    expect(store.creditBalance(7)).toBe(100);
    expect(store.applyYandexIapPurchase(8, 'token-1', 'support_50', 'nonce-1', 100, 300)).toBe(false);
    expect(store.applyYandexIapPurchase(7, 'token-2', 'support_50', 'nonce-1', 100, 300)).toBe(false);
    expect(store.creditBalance(7)).toBe(100);
  });

  it('rejects expired intents', () => {
    store = new ForgeStore(':memory:');
    store.createYandexIapIntent(7, 'nonce-expired', 100, 200);
    expect(store.applyYandexIapPurchase(7, 'token-expired', 'support_50', 'nonce-expired', 100, 201)).toBe(false);
    expect(store.creditBalance(7)).toBe(0);
  });
});
