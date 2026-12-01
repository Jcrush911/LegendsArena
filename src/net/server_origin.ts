// Optional separately hosted authoritative server. With no build-time URL,
// local development and the original same-origin deployment are unchanged.
const configuredServer = (import.meta.env.VITE_GAME_SERVER_URL ?? '').trim().replace(/\/$/, '');

export function gameServerUrl(path: string): string {
  if (!configuredServer) return path;
  return new URL(path, `${configuredServer}/`).toString();
}

export function gameSocketUrl(path = '/ws'): string {
  const base = configuredServer ? new URL(configuredServer) : new URL(window.location.href);
  const protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${base.host}${path}`;
}

// Keep the existing API call sites small: every relative /api request is
// routed to the configured authoritative server. Credentials remain
// same-origin only; guest WebSocket tickets carry the game socket identity.
let installed = false;

export function installGameServerOrigin(): void {
  if (installed || !configuredServer || typeof window === 'undefined') return;
  installed = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return nativeFetch(gameServerUrl(input), init);
    }
    if (
      input instanceof URL &&
      input.origin === window.location.origin &&
      input.pathname.startsWith('/api/')
    ) {
      return nativeFetch(gameServerUrl(`${input.pathname}${input.search}`), init);
    }
    if (input instanceof Request && input.url.startsWith(window.location.origin + '/api/')) {
      const url = new URL(input.url);
      return nativeFetch(new Request(gameServerUrl(`${url.pathname}${url.search}`), input), init);
    }
    return nativeFetch(input, init);
  }) as typeof window.fetch;
}
