import { describe, expect, it } from 'vitest';
import {
  readYandexIdentity,
  yandexAuthorizeUrl,
  yandexConfigFromEnv,
  YandexOauth,
  YANDEX_CALLBACK_PATH,
} from '../server/yandex_oauth';

const CFG = {
  clientId: 'client-id',
  clientSecret: 'secret',
  redirectUri: `https://game.example${YANDEX_CALLBACK_PATH}`,
};

describe('Yandex ID OAuth', () => {
  it('is disabled unless both credentials are configured', () => {
    expect(yandexConfigFromEnv({}, 'https://game.example')).toBeNull();
    expect(yandexConfigFromEnv({ YANDEX_CLIENT_ID: 'id' }, 'https://game.example')).toBeNull();
    expect(yandexConfigFromEnv({ YANDEX_CLIENT_SECRET: 'secret' }, 'https://game.example')).toBeNull();
  });

  it('uses the configured callback and keeps the secret out of the authorize URL', () => {
    const cfg = yandexConfigFromEnv(
      { YANDEX_CLIENT_ID: 'id', YANDEX_CLIENT_SECRET: 'secret' },
      'https://game.example/',
    );
    expect(cfg?.redirectUri).toBe(CFG.redirectUri);
    const url = new URL(yandexAuthorizeUrl(CFG, 'random-state'));
    expect(url.origin + url.pathname).toBe('https://oauth.yandex.ru/authorize');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('state')).toBe('random-state');
    expect(url.searchParams.get('client_id')).toBe('client-id');
    expect(url.search).not.toContain('secret');
  });

  it('accepts only a bounded numeric Yandex id and a login', () => {
    expect(readYandexIdentity({ id: '12345', login: 'player', first_name: 'Alex' })).toEqual({
      id: '12345',
      login: 'player',
      displayName: 'Alex',
    });
    expect(readYandexIdentity(null)).toBeNull();
    expect(readYandexIdentity({ id: 'x', login: 'player' })).toBeNull();
    expect(readYandexIdentity({ id: '123', login: '' })).toBeNull();
  });

  it('exchanges the code and fetches identity with the OAuth header', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/token')) {
        return new Response(JSON.stringify({ access_token: 'access-token' }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: '42', login: 'hero' }), { status: 200 });
    }) as typeof fetch;
    const identity = await new YandexOauth(CFG, fakeFetch).exchange('one-time-code');
    expect(identity?.id).toBe('42');
    expect(calls).toHaveLength(2);
    expect(calls[0]?.init?.method).toBe('POST');
    expect(String(calls[0]?.init?.body)).toContain('grant_type=authorization_code');
    const headers = calls[1]?.init?.headers as Record<string, string> | undefined;
    expect(headers?.authorization).toBe('OAuth access-token');
  });
});
