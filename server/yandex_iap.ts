import { createHmac, timingSafeEqual } from 'node:crypto';

export interface YandexSignedPurchase {
  token: string;
  productId: string;
  developerPayload: string;
}

interface SignedEnvelope {
  algorithm?: unknown;
  issuedAt?: unknown;
  data?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Verify the exact base64(HMAC-SHA256).base64(JSON) format documented by Yandex. */
export function verifyYandexPurchaseSignature(
  signature: string,
  secret: string,
): YandexSignedPurchase[] | null {
  if (!secret || signature.length > 64_000) return null;
  const dot = signature.indexOf('.');
  if (dot <= 0 || dot !== signature.lastIndexOf('.')) return null;

  const suppliedText = signature.slice(0, dot);
  const encodedPayload = signature.slice(dot + 1);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(suppliedText) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encodedPayload)) return null;

  let payloadText: string;
  let supplied: Buffer;
  try {
    payloadText = Buffer.from(encodedPayload, 'base64').toString('utf8');
    supplied = Buffer.from(suppliedText, 'base64');
  } catch {
    return null;
  }
  const expected = createHmac('sha256', secret).update(payloadText, 'utf8').digest();
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  let envelope: SignedEnvelope;
  try {
    envelope = JSON.parse(payloadText) as SignedEnvelope;
  } catch {
    return null;
  }
  if (!isRecord(envelope) || envelope.algorithm !== 'HMAC-SHA256' ||
      typeof envelope.issuedAt !== 'number' || !Number.isFinite(envelope.issuedAt)) return null;

  // purchase() signs one object; getPurchases() signs an array in data.
  const raw = Array.isArray(envelope.data) ? envelope.data : [envelope.data];
  const purchases: YandexSignedPurchase[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const product = isRecord(item.product) ? item.product : {};
    const token = typeof item.token === 'string' ? item.token :
      typeof item.purchaseToken === 'string' ? item.purchaseToken : '';
    const productId = typeof product.id === 'string' ? product.id :
      typeof item.productID === 'string' ? item.productID : '';
    const developerPayload = typeof item.developerPayload === 'string' ? item.developerPayload : '';
    if (token && token.length <= 512 && productId && productId.length <= 128 &&
        developerPayload.length <= 2048) {
      purchases.push({ token, productId, developerPayload });
    }
  }
  return purchases;
}
