// Yandex Games platform adapter. It is deliberately optional: local browser
// development and self-hosted builds continue to work without the platform SDK.

type YandexSDK = {
  features?: {
    LoadingAPI?: { ready?: () => void };
    GameplayAPI?: { start?: () => void; stop?: () => void };
  };
  adv?: {
    showFullscreenAdv?: (options: {
      callbacks?: {
        onClose?: (wasShown: boolean) => void;
        onError?: (error: unknown) => void;
      };
    }) => void;
  };
  on?: (event: string, callback: () => void) => void;
  getPlayer?: (options?: { scopes?: boolean }) => Promise<YandexPlayer>;
};

type YandexPlayer = {
  getData?: (keys?: string[]) => Promise<Record<string, unknown>>;
  setData?: (data: Record<string, unknown>, flush?: boolean) => Promise<void>;
  getName?: () => string;
  getUniqueID?: () => string;
};

declare global {
  interface Window {
    YaGames?: { init: () => Promise<YandexSDK> };
  }
}

let sdk: YandexSDK | null = null;
let initPromise: Promise<YandexSDK | null> | null = null;
let readySent = false;
let gameplayActive = false;
let gameplayWanted = false;
let pauseHooksInstalled = false;

function isYandexHost(): boolean {
  const host = window.location.hostname.toLowerCase();
  return host === 'yandex.ru' || host.endsWith('.yandex.ru') ||
    host === 'yandex.com' || host.endsWith('.yandex.com') ||
    host === 'yandex.net' || host.endsWith('.yandex.net');
}

async function loadSdkScript(): Promise<void> {
  if (window.YaGames) return;
  if (!isYandexHost()) return;
  await new Promise<void>((resolve) => {
    const script = document.createElement('script');
    script.src = '/sdk.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    // The SDK must never hold the game boot hostage if the platform loader
    // is blocked by a browser extension or a transient network failure.
    window.setTimeout(resolve, 8_000);
    document.head.appendChild(script);
  });
}

export function initYandexGames(): Promise<YandexSDK | null> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      await loadSdkScript();
      if (!window.YaGames) return null;
      sdk = await window.YaGames.init();
      if (!pauseHooksInstalled) {
        pauseHooksInstalled = true;
        sdk.on?.('game_api_pause', () => {
          if (gameplayActive) {
            gameplayActive = false;
            sdk?.features?.GameplayAPI?.stop?.();
          }
        });
        sdk.on?.('game_api_resume', () => {
          if (gameplayWanted && !gameplayActive) {
            gameplayActive = true;
            sdk?.features?.GameplayAPI?.start?.();
          }
        });
      }
      return sdk;
    } catch (error) {
      console.warn('Yandex Games SDK initialization failed:', error);
      return null;
    }
  })();
  return initPromise;
}

export function yandexGameReady(): void {
  if (readySent) return;
  readySent = true;
  sdk?.features?.LoadingAPI?.ready?.();
}

export function startYandexGameplay(): void {
  gameplayWanted = true;
  if (gameplayActive) return;
  gameplayActive = true;
  sdk?.features?.GameplayAPI?.start?.();
}

export function stopYandexGameplay(): void {
  gameplayWanted = false;
  if (!gameplayActive) return;
  gameplayActive = false;
  sdk?.features?.GameplayAPI?.stop?.();
}

// Call only between matches or from a non-combat menu, never during a fight.
export async function showYandexInterstitial(): Promise<void> {
  if (!sdk?.adv?.showFullscreenAdv) return;
  stopYandexGameplay();
  await new Promise<void>((resolve) => {
    let settled = false;
    const done = (): void => {
      if (settled) return;
      settled = true;
      resolve();
    };
    try {
      sdk?.adv?.showFullscreenAdv?.({
        callbacks: {
          onClose: () => done(),
          onError: () => done(),
        },
      });
      // Some platform/SDK failure paths may omit callbacks. Do not leave the
      // menu transition waiting forever for a callback that never arrives.
      window.setTimeout(done, 15_000);
    } catch {
      done();
    }
  });
}

export async function loadYandexPlayer(): Promise<YandexPlayer | null> {
  try {
    return sdk?.getPlayer ? await sdk.getPlayer() : null;
  } catch {
    return null;
  }
}

export {};
