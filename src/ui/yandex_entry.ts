// Yandex ID sign-in door. Tokens never enter the browser; the server
// owns the complete OAuth exchange and returns here with a short result.
import { el, ensureMenuCss } from './menu';

const CSS = `
.ydx-row { margin: 8px 0 0; }
.ydx-btn { display:flex; align-items:center; justify-content:center; gap:8px;
  background:#fff; border-color:#d9d9d9; color:#222; }
.ydx-btn:hover:not(:disabled) { background:#f1f1f1; border-color:#bbb; }
.ydx-said { margin:8px 0 0; font-size:11.5px; color:#8fa2bf; line-height:1.5; }
.ydx-said:empty { display:none; }
`;
let installed = false;
function ensureCss(): void {
  if (installed) return;
  installed = true;
  ensureMenuCss();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
}
export type YandexResult = 'created' | 'signedin' | 'failed' | 'off';
const RESULTS = new Set<string>(['created','signedin','failed','off']);
export function takeYandexResult(loc: Location = window.location): YandexResult | null {
  const params = new URLSearchParams(loc.search);
  const raw = params.get('yandex');
  if (raw === null) return null;
  params.delete('yandex');
  const rest = params.toString();
  window.history.replaceState(null, '', rest ? `${loc.pathname}?${rest}` : loc.pathname);
  return RESULTS.has(raw) ? raw as YandexResult : 'failed';
}
async function configured(): Promise<boolean> {
  try {
    const res = await fetch('/api/yandex/status', { credentials:'same-origin' });
    if (!res.ok) return false;
    const body = await res.json() as { configured?: unknown };
    return body.configured === true;
  } catch { return false; }
}
export function buildYandexEntry(result: YandexResult | null, onDeparture?: () => void): HTMLElement {
  ensureCss();
  const row = el('div','ydx-row');
  row.hidden = true;
  const go = el('button','menu-btn ydx-btn','Войти через Яндекс');
  const said = el('p','ydx-said');
  said.textContent = result === 'failed'
    ? 'Не удалось войти через Яндекс. Попробуйте ещё раз.'
    : '';
  row.append(go,said);
  let popup: Window | null = null;
  const onMessage = (event: MessageEvent): void => {
    if (event.source !== popup || typeof event.data !== 'object' || event.data === null) return;
    const data = event.data as { type?: unknown; ticket?: unknown; result?: unknown };
    if (data.type === 'legends-arena-yandex-result') {
      window.removeEventListener('message', onMessage);
      said.textContent = 'Не удалось войти через Яндекс. Попробуйте ещё раз.';
      go.disabled = false;
      go.textContent = 'Войти через Яндекс';
      popup?.close();
      popup = null;
      return;
    }
    if (data.type !== 'legends-arena-yandex' || typeof data.ticket !== 'string') return;
    window.removeEventListener('message', onMessage);
    void fetch('/api/yandex/complete', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: data.ticket }),
    }).then(async response => {
      if (!response.ok) throw new Error('handoff refused');
      popup?.close();
      window.location.reload();
    }).catch(() => {
      said.textContent = 'Не удалось завершить вход. Попробуйте ещё раз.';
      go.disabled = false;
      go.textContent = 'Войти через Яндекс';
      popup?.close();
      popup = null;
    });
  };
  window.addEventListener('message', onMessage);
  go.addEventListener('click',()=>{
    if (popup && !popup.closed) popup.close();
    popup = window.open('/api/yandex/start', 'legends-arena-yandex', 'popup,width=520,height=720');
    if (!popup) {
      said.textContent = 'Разрешите всплывающие окна для входа через Яндекс.';
      return;
    }
    go.disabled = true;
    go.textContent = 'Ожидаем подтверждение Яндекса...';
    onDeparture?.();
  });
  void configured().then(value => { row.hidden = !value; });
  return row;
}
