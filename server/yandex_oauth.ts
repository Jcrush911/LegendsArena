// Yandex ID OAuth authorization-code flow. The access token is used once
// to retrieve the immutable Yandex user id, then discarded.
const AUTHORIZE = 'https://oauth.yandex.ru/authorize';
const TOKEN = 'https://oauth.yandex.ru/token';
const IDENTITY = 'https://login.yandex.ru/info?format=json';

export const YANDEX_CALLBACK_PATH = '/api/yandex/callback';
export const YANDEX_SCOPE = 'login:info login:email login:avatar';
export const YANDEX_TIMEOUT_MS = 8000;

export interface YandexConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}
export interface YandexIdentity {
  id: string;
  login: string;
  displayName: string;
}

export function yandexConfigFromEnv(
  env: Record<string, string | undefined>,
  origin: string,
): YandexConfig | null {
  const clientId = env.YANDEX_CLIENT_ID?.trim();
  const clientSecret = env.YANDEX_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const explicit = env.YANDEX_REDIRECT_URI?.trim();
  return {
    clientId,
    clientSecret,
    redirectUri: explicit || `${origin.replace(/\\/+$/, '')}${YANDEX_CALLBACK_PATH}`,
  };
}

export function yandexAuthorizeUrl(cfg: YandexConfig, state: string): string {
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    state,
    scope: YANDEX_SCOPE,
  });
  return `${AUTHORIZE}?${q.toString()}`;
}

export function readYandexIdentity(body: unknown): YandexIdentity | null {
  if (typeof body !== 'object' || body === null) return null;
  const raw = body as Record<string, unknown>;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const login = typeof raw.login === 'string' ? raw.login.trim() : '';
  const first = typeof raw.first_name === 'string' ? raw.first_name.trim() : '';
  const last = typeof raw.last_name === 'string' ? raw.last_name.trim() : '';
  const displayName = [first, last].filter(Boolean).join(' ') || login;
  if (!/^\\d{1,32}$/.test(id) || !login || !displayName) return null;
  return { id, login: login.slice(0, 64), displayName: displayName.slice(0, 80) };
}

export class YandexOauth {
  constructor(
    private readonly cfg: YandexConfig,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly tokenUrl = TOKEN,
    private readonly identityUrl = IDENTITY,
  ) {}

  async exchange(code: string): Promise<YandexIdentity | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), YANDEX_TIMEOUT_MS);
    try {
      const form = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.cfg.clientId,
        client_secret: this.cfg.clientSecret,
        redirect_uri: this.cfg.redirectUri,
      });
      const tokenRes = await this.fetchImpl(this.tokenUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: controller.signal,
      });
      if (!tokenRes.ok) {
        console.error(`yandex token exchange refused with ${tokenRes.status}`);
        return null;
      }
      const token = (await tokenRes.json()) as { access_token?: unknown };
      if (typeof token.access_token !== 'string' || !token.access_token) return null;
      const meRes = await this.fetchImpl(this.identityUrl, {
        headers: { authorization: `OAuth ${token.access_token}` },
        signal: controller.signal,
      });
      if (!meRes.ok) {
        console.error(`yandex identity refused with ${meRes.status}`);
        return null;
      }
      return readYandexIdentity(await meRes.json());
    } catch (err) {
      console.error('yandex exchange failed', err);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
