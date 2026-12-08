// Yandex Games sticky-banner integration. The platform SDK is optional
// outside Yandex Games, so failure to load it never blocks the game.
interface StickyBannerStatus {
  stickyAdvIsShowing: boolean;
  reason?: 'ADV_IS_NOT_CONNECTED' | 'UNKNOWN';
}

export interface RewardedVideoCallbacks {
  onOpen?: () => void;
  onRewarded?: () => void;
  onClose?: (wasShown: boolean) => void;
  onError?: (error: object) => void;
}

interface YandexAds {
  getBannerAdvStatus(): Promise<StickyBannerStatus>;
  showBannerAdv(): Promise<StickyBannerStatus>;
  hideBannerAdv(): Promise<StickyBannerStatus>;
  showRewardedVideo(options?: { callbacks?: RewardedVideoCallbacks }): void;
}

export interface YandexProduct {
  id: string;
  title: string;
  description: string;
  imageURI: string;
  price: string;
  priceValue: string;
  priceCurrencyCode: string;
  getPriceCurrencyImage(size: 'small' | 'medium' | 'svg'): string;
}

export interface YandexPayments {
  getCatalog(): Promise<YandexProduct[]>;
  getPurchases(): Promise<{ signature: string }>;
  purchase(data: { id: string; developerPayload?: string }): Promise<{ signature: string }>;
  consumePurchase(purchaseToken: string): Promise<void>;
}

interface YandexSdk {
  adv: YandexAds;
  payments: YandexPayments;
}

interface YandexGamesGlobal {
  init(options?: { signed?: boolean }): Promise<YandexSdk>;
}

let sdkPromise: Promise<YandexSdk | null> | null = null;
let wantedVisible = true;
let appliedVisible: boolean | null = null;
let syncing = false;

export function yandexSdkScriptUrl(hostname: string): string {
  const onYandexHost = /(^|\\.)yandex\\.(ru|com|net|kz|by|uz)$/.test(hostname);
  return onYandexHost ? '/sdk.js' : 'https://sdk.games.s3.yandex.net/sdk.js';
}

function loadSdkScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const src = yandexSdkScriptUrl(window.location.hostname);
  const existing = document.querySelector<HTMLScriptElement>('script[data-yandex-games-sdk]');
  if (existing) {
    if ((window as Window & { YaGames?: YandexGamesGlobal }).YaGames) return Promise.resolve();
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Yandex Games SDK failed to load')), { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.yandexGamesSdk = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Yandex Games SDK failed to load'));
    document.head.appendChild(script);
  });
}

function syncBanner(): void {
  if (!sdkPromise || syncing || appliedVisible === wantedVisible) return;
  syncing = true;
  void sdkPromise
    .then(async (sdk) => {
      if (!sdk) {
        appliedVisible = wantedVisible;
        return;
      }
      // Read the latest desired state after SDK initialization; a match may
      // have started while the SDK script was still loading.
      const visible = wantedVisible;
      if (visible) await sdk.adv.showBannerAdv();
      else await sdk.adv.hideBannerAdv();
      // Record the attempted state even when the platform has no fill; this
      // prevents a retry loop while still allowing the next state change.
      appliedVisible = visible;
    })
    .catch(() => {
      // Ad availability is controlled by the platform; never interrupt play.
      appliedVisible = wantedVisible;
    })
    .finally(() => {
      syncing = false;
      if (appliedVisible !== wantedVisible) syncBanner();
    });
}

function initializeYandexSdk(): void {
  if (sdkPromise || typeof window === 'undefined') return;
  sdkPromise = loadSdkScript()
    .then(() => {
      const YaGames = (window as Window & { YaGames?: YandexGamesGlobal }).YaGames;
      if (!YaGames) return null;
      return YaGames.init({ signed: true }).then((sdk) => {
        return sdk;
      });
    })
    .catch(() => null);
  void sdkPromise.then((sdk) => {
    if (!sdk) return;
    appliedVisible = null;
    syncBanner();
  });
}

/** Show the banner in menus, lobbies and results; hide it during 3D play. */
export function setStickyBannerVisible(visible: boolean): void {
  wantedVisible = visible;
  syncBanner();
}

/** Open a user-requested rewarded video; the caller grants nothing until onRewarded. */
export async function showRewardedVideo(callbacks: RewardedVideoCallbacks): Promise<void> {
  const sdk = await sdkPromise;
  if (!sdk) throw new Error('SDK Яндекс Игр недоступен.');
  // Yandex Games expects event handlers inside the callbacks property.
  sdk.adv.showRewardedVideo({ callbacks });
}

/** Return the SDK payments object, initialized with signed server-side receipts. */
export async function getYandexPayments(): Promise<YandexPayments> {
  const sdk = await sdkPromise;
  if (!sdk?.payments) throw new Error('Покупки Яндекс Игр недоступны.');
  return sdk.payments;
}

initializeYandexSdk();
