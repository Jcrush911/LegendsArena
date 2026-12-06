import { setStickyBannerVisible, showRewardedVideo } from '../platform/yandex_ads';

const CSS = `
.rewarded-ad { display:flex; flex-direction:column; gap:6px; margin:0 0 18px; }
.rewarded-ad-button { width:100%; padding:13px 18px; border:1px solid #b18b43; border-radius:12px;
  color:#ffe7a5; background:linear-gradient(105deg,rgba(94,65,20,.82),rgba(31,37,55,.96));
  box-shadow:0 7px 20px rgba(0,0,0,.2); font:700 15px system-ui,sans-serif; cursor:pointer; }
.rewarded-ad-button:hover:not(:disabled) { border-color:#f4d68d; filter:brightness(1.12); }
.rewarded-ad-button:disabled { opacity:.65; cursor:wait; }
.rewarded-ad-odds { color:#c4b17e; font:12px system-ui,sans-serif; text-align:center; }
.rewarded-ad-status { min-height:16px; color:#c9d8ae; font:12px system-ui,sans-serif; text-align:center; }
`;
let cssInstalled = false;
function ensureCss(): void {
  if (cssInstalled) return;
  cssInstalled = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
}

export function buildRewardedAdButton(onBalanceChanged: () => void): HTMLElement {
  ensureCss();
  const root = document.createElement('section');
  root.className = 'rewarded-ad';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'rewarded-ad-button';
  button.textContent = '🎬 Смотреть рекламу — получить Эмберы';
  const odds = document.createElement('div');
  odds.className = 'rewarded-ad-odds';
  odds.textContent = 'Награда случайная: 1 Эмбер — 85% · 2 Эмбера — 15%';
  const status = document.createElement('div');
  status.className = 'rewarded-ad-status';
  status.setAttribute('role', 'status');
  root.append(button, odds, status);

  let busy = false;
  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    button.textContent = 'Подготовка рекламы…';
    status.textContent = '';
    try {
      const ticketResponse = await fetch('/api/ads/rewarded/challenge', {
        method: 'POST',
        credentials: 'same-origin',
      });
      const ticket = await ticketResponse.json() as { challenge?: string; error?: string };
      if (!ticketResponse.ok || typeof ticket.challenge !== 'string') {
        throw new Error(ticket.error ?? 'Не удалось подготовить награду.');
      }

      let rewarded = false;
      let closed = false;
      let claimPending = false;
      let finished = false;
      const finish = (): void => {
        if (!closed || claimPending || finished) return;
        finished = true;
        busy = false;
        button.disabled = false;
        button.textContent = '🎬 Смотреть рекламу — получить Эмберы';
      };
      await showRewardedVideo({
        onOpen: () => {
          setStickyBannerVisible(false);
          button.textContent = 'Реклама идёт…';
          status.textContent = 'Досмотри ролик до момента засчитанного просмотра.';
        },
        onRewarded: () => {
          if (rewarded) return;
          rewarded = true;
          claimPending = true;
          status.textContent = 'Просмотр засчитан. Сервер сохраняет награду…';
          void fetch('/api/ads/rewarded/claim', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ challenge: ticket.challenge }),
          })
            .then(async (response) => {
              const result = await response.json() as { reward?: number; embers?: number; error?: string };
              if (!response.ok || (result.reward !== 1 && result.reward !== 2)) {
                throw new Error(result.error ?? 'Сервер не подтвердил награду.');
              }
              status.textContent = `Начислено ${result.reward} Эмбер(а). Баланс: ${result.embers ?? 'обновляется'}.`;
              onBalanceChanged();
            })
            .catch((error: unknown) => {
              status.textContent = error instanceof Error ? error.message : 'Не удалось сохранить награду.';
            })
            .finally(() => {
              claimPending = false;
              finish();
            });
        },
        onClose: (wasShown) => {
          setStickyBannerVisible(true);
          closed = true;
          if (!rewarded) {
            status.textContent = wasShown
              ? 'Просмотр не был засчитан — награда не начислена.'
              : 'Реклама сейчас недоступна. Попробуй позже.';
          }
          finish();
        },
        onError: () => {
          setStickyBannerVisible(true);
          closed = true;
          status.textContent = rewarded
            ? 'Реклама закрыта; проверяем сохранение награды.'
            : 'Не удалось загрузить рекламу. Попробуй позже.';
          finish();
        },
      });
    } catch (error) {
      setStickyBannerVisible(true);
      status.textContent = error instanceof Error ? error.message : 'Реклама временно недоступна.';
      busy = false;
      button.disabled = false;
      button.textContent = '🎬 Смотреть рекламу — получить Эмберы';
    }
  });
  return root;
}
