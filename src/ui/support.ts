import { getYandexPayments, type YandexProduct } from '../platform/yandex_ads';
import { el } from './menu';

const PRODUCT_ID = 'support_50';

const CSS = `
.support-panel { width: min(680px, 100%); margin: 24px auto; padding: 24px; border: 1px solid #35435d; border-radius: 16px; background: rgba(8, 13, 25, .92); color: #e8edf7; }
.support-panel h2 { margin: 0 0 10px; color: #f0dfb0; font: 700 22px Georgia, serif; }
.support-panel p { color: #aebbd0; line-height: 1.55; }
.support-offer { display: flex; align-items: center; gap: 14px; margin: 20px 0; padding: 16px; border: 1px solid #465575; border-radius: 12px; background: rgba(24, 34, 54, .72); }
.support-offer img { width: 52px; height: 52px; object-fit: contain; }
.support-offer-copy { flex: 1; min-width: 0; }
.support-offer-copy strong { display: block; color: #f2e3bc; }
.support-offer-copy small { display: block; margin-top: 5px; color: #9eacc2; }
.support-buy { width: 100%; min-height: 46px; border: 1px solid #9b7943; border-radius: 10px; background: linear-gradient(180deg, #806033, #4d3924); color: #fff2d5; font-weight: 700; cursor: pointer; }
.support-buy:disabled { opacity: .55; cursor: wait; }
.support-status { min-height: 24px; margin-top: 12px; color: #aebbd0; font-size: 13px; }
`;

let cssInstalled = false;
function ensureCss(): void {
  if (cssInstalled) return;
  cssInstalled = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
}

interface ProcessResult {
  ok?: boolean;
  error?: string;
  consumedTokens?: string[];
  embers?: number;
}

async function sendSignature(signature: string): Promise<ProcessResult> {
  const response = await fetch('/api/iap/process', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ signature }),
  });
  const result = await response.json().catch(() => ({})) as ProcessResult;
  if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось подтвердить оплату на сервере.');
  return result;
}

async function consumeConfirmed(
  payments: Awaited<ReturnType<typeof getYandexPayments>>,
  tokens: string[],
): Promise<void> {
  for (const token of tokens) {
    await payments.consumePurchase(token);
  }
}

/** Mandatory launch-time recovery for completed purchases not yet consumed. */
export async function recoverYandexPurchases(onBalanceChanged: () => void): Promise<void> {
  try {
    const payments = await getYandexPayments();
    const pending = await payments.getPurchases();
    if (!pending.signature) return;
    const recovered = await sendSignature(pending.signature);
    const tokens = recovered.consumedTokens ?? [];
    if (!tokens.length) return;
    await consumeConfirmed(payments, tokens);
    onBalanceChanged();
  } catch {
    // Offline, SDK unavailable, or no purchases: retry on the next launch.
  }
}

function renderOffer(host: HTMLElement, product: YandexProduct, onBuy: () => void): void {
  const offer = el('div', 'support-offer');
  if (product.imageURI) {
    const image = el('img', '');
    image.src = product.imageURI;
    image.alt = '';
    offer.appendChild(image);
  }
  const copy = el('div', 'support-offer-copy');
  copy.append(el('strong', '', product.title || 'Поддержка проекта — 100 Эмберов'));
  copy.append(el('small', '', product.description || 'Добровольная поддержка Legends Arena.'));
  offer.appendChild(copy);
  const price = el('strong', '');
  price.textContent = product.price || product.priceValue;
  const currencyIcon = product.getPriceCurrencyImage('small');
  if (currencyIcon) {
    const icon = el('img', '');
    icon.src = currencyIcon;
    icon.alt = product.priceCurrencyCode || '';
    icon.style.width = '18px';
    icon.style.height = '18px';
    icon.style.marginLeft = '6px';
    price.appendChild(icon);
  }
  offer.appendChild(price);
  const buy = el('button', 'support-buy', 'Поддержать проект');
  buy.type = 'button';
  buy.addEventListener('click', onBuy);
  host.append(offer, buy);
}

export function openSupport(host: HTMLElement, onBalanceChanged: () => void): () => void {
  ensureCss();
  const panel = el('section', 'support-panel');
  panel.append(
    el('h2', '', 'Поддержать Legends Arena'),
    el('p', '', 'Поддержка полностью добровольная. За успешную оплату сервер начислит 100 Эмберов.'),
  );
  const status = el('div', 'support-status', 'Загружаем предложение Яндекс Игр…');
  panel.appendChild(status);
  host.appendChild(panel);
  let closed = false;
  let buying = false;

  const setStatus = (message: string): void => {
    if (!closed) status.textContent = message;
  };

  const load = async (): Promise<void> => {
    try {
      const readinessResponse = await fetch('/api/iap/status', { credentials: 'same-origin' });
      const readiness = await readinessResponse.json().catch(() => ({})) as { configured?: boolean };
      if (!readinessResponse.ok || readiness.configured !== true) {
        setStatus('Оплата пока не настроена на сервере. Покупки временно недоступны.');
        return;
      }
      const payments = await getYandexPayments();

      const catalog = await payments.getCatalog();
      const product = catalog.find((item) => item.id === PRODUCT_ID);
      if (!product) {
        setStatus('Предложение временно недоступно. Проверьте, что товар support_50 активен в Консоли Яндекс Игр и покупки подключены.');
        return;
      }
      setStatus('');
      renderOffer(panel, product, async () => {
        if (buying || closed) return;
        buying = true;
        const button = panel.querySelector<HTMLButtonElement>('.support-buy');
        if (button) button.disabled = true;
        setStatus('Открываем безопасное окно оплаты…');
        try {
          const intentResponse = await fetch('/api/iap/intent', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          });
          const intent = await intentResponse.json() as { nonce?: string; error?: string };
          if (!intentResponse.ok || !intent.nonce) throw new Error(intent.error || 'Не удалось начать покупку.');
          const receipt = await payments.purchase({ id: PRODUCT_ID, developerPayload: intent.nonce });
          const processed = await sendSignature(receipt.signature);
          await consumeConfirmed(payments, processed.consumedTokens ?? []);
          onBalanceChanged();
          setStatus('Спасибо за поддержку! 100 Эмберов начислены на ваш аккаунт.');
        } catch (error) {
          setStatus(error instanceof Error ? error.message : 'Покупка не завершена. Если оплата прошла, награда восстановится автоматически при следующем запуске.');
        } finally {
          buying = false;
          if (button?.isConnected) button.disabled = false;
        }
      });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Покупки Яндекс Игр пока недоступны.');
    }
  };

  void load();
  return () => {
    closed = true;
    panel.remove();
  };
}
