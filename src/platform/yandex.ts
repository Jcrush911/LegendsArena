// Yandex Games platform adapter. It is deliberately optional: local browser
// development and self-hosted builds continue to work without the platform SDK.

type YandexSDK = {
  environment?: { i18n?: { lang?: string } };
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
let cloudSyncInstalled = false;
let cloudSaveTimer: number | null = null;
let cloudSaveChain: Promise<void> = Promise.resolve();
const CLOUD_SETTINGS_KEY = 'colSettingsV1';
const LOCAL_SETTINGS_KEY = 'loc-settings';
const LOCAL_SETTINGS_TIME_KEY = 'loc-settings-updated-at';

function isYandexHost(): boolean {
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'yandex.ru' ||
    host.endsWith('.yandex.ru') ||
    host === 'yandex.com' ||
    host.endsWith('.yandex.com') ||
    host === 'yandex.net' ||
    host.endsWith('.yandex.net')
  );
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
      try {
        const player = await Promise.race([
          sdk.getPlayer?.() ?? Promise.resolve(null),
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2_500)),
        ]);
        if (player) await installYandexCloudSettings(player);
      } catch (error) {
        console.warn('Yandex Player API unavailable:', error);
      }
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

type CloudSettingsEnvelope = {
  schema: 1;
  updatedAt: number;
  settings: Record<string, unknown>;
};

function readLocalSettings(): { settings: Record<string, unknown>; updatedAt: number } | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return null;
    const settings: unknown = JSON.parse(raw);
    if (typeof settings !== 'object' || settings === null || Array.isArray(settings)) return null;
    const storedAt = Number(window.localStorage.getItem(LOCAL_SETTINGS_TIME_KEY) ?? 0);
    return {
      settings: settings as Record<string, unknown>,
      updatedAt: Number.isFinite(storedAt) && storedAt > 0 ? storedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function cloudEnvelopeOf(value: unknown): CloudSettingsEnvelope | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const candidate = value as Partial<CloudSettingsEnvelope>;
  if (
    candidate.schema !== 1 ||
    typeof candidate.updatedAt !== 'number' ||
    !Number.isFinite(candidate.updatedAt) ||
    candidate.updatedAt <= 0 ||
    typeof candidate.settings !== 'object' ||
    candidate.settings === null ||
    Array.isArray(candidate.settings)
  )
    return null;
  return candidate as CloudSettingsEnvelope;
}

async function saveLocalSettingsToCloud(player: YandexPlayer, flush = false): Promise<void> {
  if (!player.setData) return;
  const local = readLocalSettings();
  if (!local) return;
  const envelope: CloudSettingsEnvelope = {
    schema: 1,
    updatedAt: local.updatedAt,
    settings: local.settings,
  };
  try {
    await player.setData({ [CLOUD_SETTINGS_KEY]: envelope }, flush);
  } catch (error) {
    console.warn('Yandex cloud save failed:', error);
  }
}

async function installYandexCloudSettings(player: YandexPlayer): Promise<void> {
  if (!player.getData || !player.setData) return;
  try {
    const data = await Promise.race([
      player.getData([CLOUD_SETTINGS_KEY]),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2_500)),
    ]);
    if (!data) return;
    const cloud = cloudEnvelopeOf(data[CLOUD_SETTINGS_KEY]);
    const local = readLocalSettings();

    // The newest complete settings snapshot wins. Career points, purchases,
    // match results and account data remain authoritative on the game server.
    if (cloud && (!local || cloud.updatedAt > local.updatedAt)) {
      window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(cloud.settings));
      window.localStorage.setItem(LOCAL_SETTINGS_TIME_KEY, String(cloud.updatedAt));
    } else if (local) {
      if (!window.localStorage.getItem(LOCAL_SETTINGS_TIME_KEY)) {
        window.localStorage.setItem(LOCAL_SETTINGS_TIME_KEY, String(local.updatedAt));
      }
      void saveLocalSettingsToCloud(player, true);
    }
  } catch (error) {
    console.warn('Yandex cloud settings initialization failed:', error);
    return;
  }

  if (cloudSyncInstalled) return;
  cloudSyncInstalled = true;
  const queueSave = (): void => {
    if (cloudSaveTimer !== null) window.clearTimeout(cloudSaveTimer);
    cloudSaveTimer = window.setTimeout(() => {
      cloudSaveTimer = null;
      cloudSaveChain = cloudSaveChain.then(() => saveLocalSettingsToCloud(player));
    }, 1_500);
  };
  window.addEventListener('loc-settings-updated', queueSave);
  window.addEventListener('pagehide', () => {
    if (cloudSaveTimer !== null) {
      window.clearTimeout(cloudSaveTimer);
      cloudSaveTimer = null;
    }
    cloudSaveChain = cloudSaveChain.then(() => saveLocalSettingsToCloud(player, true));
  });
}

export function yandexGameLanguage(): string | null {
  return sdk?.environment?.i18n?.lang ?? null;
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

