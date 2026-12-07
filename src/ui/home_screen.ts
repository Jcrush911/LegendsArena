// The home (CONTEXT.md: Home): the page a signed-in account lands on. A
// bar to every section, the play tiles, the join line, and the live
// counts at the foot; everything else opens from here, as a page or a
// drawer, and comes back. Same chrome as the landing page (ui/page.ts) on
// purpose: the two used to look like two different products separated by
// one form submit.
//
// It only decides; the entry point owns the flow. Everything here resolves
// the promise with a HomeChoice and takes the page down.

import { updateSettings } from '../game/settings';
import type { ForgedChampionDef } from '../sim/forge/forged_def';
import type { RoyaleVariant } from '../sim/royale/types';
import type { TeamId } from '../sim/types';
import { openAcademy } from './academy';
import { openAccountDrawer } from './account_drawer';
import type { AuthedAccount } from './auth';
import type { DiscordResult } from './discord_entry';
import { buildDiscordWelcome } from './discord_welcome';
import { buildEmailNotice, type ConfirmResult } from './email_status';
import { openForgeEditor } from './forge_editor';
import { openGallery } from './gallery';
import { openGuide } from './guide';
import { openCosmeticShop } from './cosmetic_shop';
import { openInventory } from './inventory';
import { startBackdrop } from './home_backdrop';
import { type HomeSection, mountHomeBar } from './home_bar';
import { buildHomePanels } from './home_panels';
import { PLAY_TILES, type PlayTile } from './home_tiles';
import { type LadderTab, openLadderPage } from './ladder_page';
import { el, ensureMenuCss } from './menu';
import { allNews, isFresh } from './news';
import { openNews } from './news_section';
import { buildPage, ensurePageCss, fetchStats, renderStats } from './page';
import { buildRewardedAdButton } from './rewarded_ad';
import { openSupport, recoverYandexPurchases } from './support';
import { buildJoinLine, buildPlayTiles } from './play_tiles';
import { openRosterBrowser } from './roster_browser';
import { CLASSIC_TITLE, ROYALE_LABEL } from './royale_modes';
import { buildRoyaleTiles, type RoyaleWay } from './royale_tiles';
import { createSectionHost } from './section_host';
import type { Drawer } from './side_drawer';

// Only what this page adds to the shared chrome: one column under the
// bar, the tiles' width and centered on anything wider, so a wide window
// does not leave everything hugging its left edge. The tiles stand first,
// the panels under them, the foot at the bottom of whatever is left; the
// page scrolls once the panels need it to.
const CSS = `
.pg.home .pg-inner { padding-bottom: 16px; }
.home-col { flex: 1; display: flex; flex-direction: column; width: 100%; max-width: 1180px;
  margin: 0 auto; }
.pg.home .home-main { display: flex; flex-direction: column; padding: 18px 0 0; }
.home-kicker { font-family: Cinzel, Georgia, serif; font-size: 13px; font-weight: 800;
  letter-spacing: 3.5px; text-transform: uppercase; color: #9fb4d2; margin: 0 0 12px; }
.home-foot { display: flex; align-items: baseline; gap: 26px; flex-wrap: wrap;
  margin-top: auto; padding-top: 26px; }
.home-foot .pg-stats { margin: 0; }
.home-foot .pg-stat b { font-size: 15px; }
.home-shop-entry { display:flex; align-items:center; justify-content:space-between; gap:14px;
  width:100%; margin:0 0 18px; padding:14px 18px; border:1px solid #9a7c3b;
  border-radius:12px; color:#f5dda0; text-align:left; cursor:pointer;
  background:linear-gradient(105deg,rgba(92,67,24,.55),rgba(20,32,56,.92));
  box-shadow:0 8px 24px rgba(0,0,0,.22); }
.home-shop-entry:hover { border-color:#f0d78e; filter:brightness(1.12); }
.home-feedback-entry { display:inline-flex; align-items:center; justify-content:center; flex:none;
  padding:7px 11px; border:1px solid #8a6d2c; border-radius:8px; color:#f0dfae;
  background:linear-gradient(180deg,#3b3218,#211b0d); font-size:12px; font-weight:700;
  text-decoration:none; white-space:nowrap; }
.home-feedback-entry:hover { border-color:#e2bf64; color:#fff0c4; }
.home-feedback-entry[hidden] { display:none; }
.home-shop-entry strong { display:block; font-size:16px; letter-spacing:.4px; }
.home-shop-entry small { display:block; margin-top:3px; color:#c4b17e; font-size:12px; }
.home-shop-entry .home-shop-gem { font-size:27px; flex:none; }
.forge-lock-panel { max-width:760px; margin:28px auto; padding:28px; border:1px solid #765d9b;
  border-radius:16px; background:linear-gradient(135deg,rgba(42,30,66,.94),rgba(12,20,38,.97));
  color:#eee5ff; text-align:center; box-shadow:0 12px 36px rgba(0,0,0,.3); }
.forge-lock-panel h2 { margin:0 0 12px; font-family:Cinzel,Georgia,serif; color:#e5caff; }
.forge-lock-panel p { margin:8px 0; color:#c8bddb; line-height:1.55; }
.forge-lock-panel .forge-lock-balance { margin-top:18px; color:#fff; font-weight:800; font-size:20px; }
.forge-lock-panel .forge-lock-progress { height:9px; margin-top:12px; overflow:hidden; border-radius:99px; background:#493b5a; }
.forge-lock-panel .forge-lock-progress > span { display:block; height:100%; border-radius:99px; background:#bd83f3; }
@media(max-width:560px){.home-shop-entry{margin-bottom:14px;padding:12px 14px}.home-shop-entry strong{font-size:15px}}
`;

let cssInstalled = false;
function ensureCss(): void {
  if (cssInstalled) return;
  cssInstalled = true;
  ensureMenuCss();
  ensurePageCss();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
}

// The sections of the bar, which are also their addresses (#ladder): the
// entry point reads the one a reload or a shared link names.
export const HOME_SECTION_KEYS = [
  'news',
  'guide',
  'ladder',
  'academy',
  'forge',
  'gallery',
  'champions',
  'shop',
  'support',
] as const;
export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export interface HomeChoice {
  name: string;
  // 'forge-queue' is the Forge's own public queue (plan-forge phase 6):
  // same flow as 'queue', a separate ladder, forged champions in select.
  // 'royale' is the battle royale (ADR 0031), on the rule set `royale` names;
  // 'thornfray' a Thornfray on the same planet (ADR 0035).
  mode:
    | 'practice'
    | 'queue'
    | 'forge-queue'
    | 'create'
    | 'join'
    | 'replay'
    | 'spectate'
    | 'royale'
    | 'thornfray';
  code?: string;
  royale?: RoyaleVariant;
  // For mode 'replay': the saved replay to watch, and the tick to open it
  // at when a Match sheet asked for one (a death, a few seconds before).
  replayId?: number;
  replayAt?: number;
  // The unit the replay follows (the Record's bot): the picks alone
  // cannot say which seat that is when both versions of one bot played
  // (src/game/replay_seat.ts).
  replayFollow?: number;
  // For a replay opened from the Academy: the bot to reopen it on when
  // the replay ends.
  academy?: { botId: string };
  // For mode 'spectate': the live match to watch, and from whose side.
  matchId?: number;
  team?: TeamId;
  // For mode 'practice': a Forge draft to test drive as the picked champion.
  forged?: ForgedChampionDef;
}

export function showHome(
  container: HTMLElement,
  account: AuthedAccount,
  prefillCode?: string,
  // Set only on the page load a confirmation link redirected back to.
  justConfirmed: ConfirmResult | null = null,
  // Set only on the page load a round trip through Discord came back on
  // (ADR 0009); 'created' is the one that earns a welcome.
  discordResult: DiscordResult | null = null,
  // Open the Academy on this bot at once: the way back from a replay it
  // handed over.
  reopen: { botId: string } | null = null,
  // Open this section at once: the one the page's address named at boot.
  startSection: HomeSectionKey | null = null,
): Promise<HomeChoice> {
  ensureCss();
  const accountName = account.name;
  return new Promise((resolve) => {
    const { root, inner, bar } = buildPage('home', false);
    const stopBackdrop = startBackdrop(root);
    container.appendChild(root);

    // Keep the visual equipment cache in step with the signed-in account,
    // including when the player returns on another device.
    void fetch('/api/cosmetics', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() as Promise<{ equippedAccessories?: unknown; equippedAccessory?: unknown }> : null)
      .then((cosmetics) => {
        if (!cosmetics) return;
        const equipped = Array.isArray(cosmetics.equippedAccessories)
          ? cosmetics.equippedAccessories.filter((id): id is string => typeof id === 'string')
          : typeof cosmetics.equippedAccessory === 'string' ? [cosmetics.equippedAccessory] : [];
        try {
          localStorage.setItem('la-equipped-crystal-charms', JSON.stringify(equipped));
        } catch {
          // The server remains authoritative; local storage is only a render cache.
        }
      })
      .catch(() => undefined);

    // A drawer open when the page leaves would keep its Escape listener.
    const drawers = new Set<Drawer>();
    const openDrawer = (open: () => Drawer): void => {
      for (const d of drawers) d.close();
      drawers.clear();
      drawers.add(open());
    };

    // The sections open under the bar, which stays live above them, so one
    // click goes from any section to the next (ui/section_host.ts).
    const sections = createSectionHost(root, bar.root, (key) => {
      homeBar.setActive(key);
      // Back on the tiles: the section may have moved a number the
      // panels show (a champion sealed, an Arena match played).
      if (key === null) panels.refresh();
    });

    // --- teardown, shared by every way off this page ---
    const leave = (): void => {
      window.removeEventListener('loc:replay', onWatchReplay);
      window.removeEventListener('loc:spectate', onSpectate);
      window.removeEventListener('loc:forge-test', onForgeTest);
      for (const d of drawers) d.close();
      sections.destroy();
      stopBackdrop();
      root.remove();
    };
    const done = (mode: HomeChoice['mode'], code?: string): void => {
      leave();
      resolve({ name: accountName, mode, code });
    };

    // A Watch button on a career or ladder panel fires these; this page
    // owns the flow, so it is the one that resolves.
    // A bare id, or the Academy's form: the id, the tick to open at, and
    // the bot to come back to.
    function onWatchReplay(e: Event): void {
      const detail = (
        e as CustomEvent<number | { id: number; tick?: number; botId?: string; follow?: number }>
      ).detail;
      const id = typeof detail === 'number' ? detail : detail?.id;
      if (typeof id !== 'number') return;
      leave();
      resolve({
        name: accountName,
        mode: 'replay',
        replayId: id,
        ...(typeof detail === 'object' && typeof detail.tick === 'number'
          ? { replayAt: detail.tick }
          : {}),
        ...(typeof detail === 'object' && typeof detail.follow === 'number'
          ? { replayFollow: detail.follow }
          : {}),
        ...(typeof detail === 'object' && typeof detail.botId === 'string'
          ? { academy: { botId: detail.botId } }
          : {}),
      });
    }
    // Nothing on the page fires this since Live left the bar: it is the
    // seam scripts/e2e_spectate.mjs drives, and the door a Live section
    // would use if it came back.
    function onSpectate(e: Event): void {
      const detail = (e as CustomEvent<{ matchId: number; team: TeamId }>).detail;
      if (typeof detail?.matchId !== 'number') return;
      leave();
      resolve({
        name: accountName,
        mode: 'spectate',
        matchId: detail.matchId,
        team: detail.team === 1 ? 1 : 0,
      });
    }
    // The Forge editor's test drive: straight into an offline practice
    // match with the draft as the picked champion.
    function onForgeTest(e: Event): void {
      const def = (e as CustomEvent<ForgedChampionDef>).detail;
      if (typeof def !== 'object' || def === null) return;
      leave();
      resolve({ name: accountName, mode: 'practice', forged: def });
    }
    window.addEventListener('loc:replay', onWatchReplay);
    window.addEventListener('loc:spectate', onSpectate);
    window.addEventListener('loc:forge-test', onForgeTest);

    // --- the bar: the sections and the account's own drawer ---
    // The Academy, on a bot and a step when the caller has one (the way
    // back from a replay lands on Sparring); its Play step queues.
    const showAcademy = (botId?: string, step?: 'spar'): void =>
      sections.open('academy', (host) =>
        openAcademy(host, {
          ...(botId ? { botId } : {}),
          ...(step ? { step } : {}),
          onPlay: () => done('queue'),
        }),
      );
    const onWatch = (id: number, follow?: number): void => {
      window.dispatchEvent(
        new CustomEvent('loc:replay', {
          detail: { id, ...(follow !== undefined ? { follow } : {}) },
        }),
      );
    };
    // The points ladder of every human first (ADR 0027); a panel asks for a way.
    const showLadder = (way: LadderTab = 'points'): void =>
      sections.open('ladder', (host) =>
        openLadderPage(
          host,
          {
            onPlay: (mode) => done(mode),
            onWatch,
            openAcademy: () => showAcademy(),
          },
          way,
        ),
      );
    const showGallery = (pick?: string): void =>
      sections.open('gallery', (host) => openGallery(host, pick ? { pick } : {}));
    // The two sections that spend leave the bar's balances behind them, so
    // the bar asks the account sheet again on the way out rather than
    // being told from inside: a section that has just spent knows its own
    // number, not both, and the bar carries both.
    const spending = (open: (host: HTMLElement) => () => void) => (host: HTMLElement) => {
      const close = open(host);
      return (): void => {
        close();
        homeBar.refreshBalances();
      };
    };
    const showForge = (): void => {
      void fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => (r.ok ? (r.json() as Promise<{ embers?: number }>) : null))
        .then((me) => {
          if (!me || typeof me.embers !== 'number') {
            sections.open('forge', (host) => {
              const panel = el('section', 'forge-lock-panel');
              panel.append(el('h2', '', 'Не удалось проверить доступ к кузне'),
                el('p', '', 'Обнови страницу и попробуй ещё раз.'));
              host.appendChild(panel);
              return () => panel.remove();
            });
            return;
          }
          const embers = me.embers;
          if (embers >= 20_000) {
            sections.open('forge', spending(openForgeEditor));
            return;
          }
          sections.open('forge', (host) => {
            const panel = el('section', 'forge-lock-panel');
            const title = el('h2', '', 'Кузня пока закрыта');
            const description = el('p', '', 'Кузня откроется автоматически, когда на твоём аккаунте будет 20 000 Эмберов.');
            const sources = el('p', '', 'Эмберы учитываются независимо от источника: реклама или пожертвования.');
            const balance = el('p', 'forge-lock-balance', `${embers.toLocaleString('ru-RU')} / 20 000 Эмберов`);
            const progress = el('div', 'forge-lock-progress');
            const fill = el('span', '');
            fill.style.width = `${Math.min(100, Math.max(0, embers / 20_000 * 100))}%`;
            progress.appendChild(fill);
            panel.append(title, description, sources, balance, progress);
            host.appendChild(panel);
            return () => panel.remove();
          });
        })
        .catch(() => {
          sections.open('forge', (host) => {
            const panel = el('section', 'forge-lock-panel');
            panel.append(el('h2', '', 'Не удалось проверить доступ к кузне'),
              el('p', '', 'Проверь соединение и попробуй ещё раз.'));
            host.appendChild(panel);
            return () => panel.remove();
          });
        });
    };
    // The news (CONTEXT.md: News): first in the bar, with a dot while the
    // newest entry is under a week old. A link in an entry goes where the
    // entry talks about, on this page.
    const showNews = (): void =>
      sections.open('news', (host) =>
        openNews(host, {
          onLink: (to) => {
            if (to === 'play') sections.close();
            else if (to === 'forge') showForge();
            else if (to === 'academy') showAcademy();
            else if (to === 'ladder') showLadder();
            else if (to === 'gallery') showGallery();
            else sections.open('champions', spending(openRosterBrowser));
          },
        }),
      );
    const barSections: HomeSection[] = [
      { key: 'news', label: 'News', description: 'Свежие новости игры, обновления и важные объявления.', mark: isFresh(allNews(), Date.now()), open: showNews },
      { key: 'guide', label: 'Как играть', description: 'Руководство для новичков: режимы, управление, цели и награды.', open: () => sections.open('guide', (host) => openGuide(host)) },
      { key: 'ladder', label: 'Ladder', description: 'Твой рейтинг, место в таблице лидеров и результаты других игроков.', open: () => showLadder() },
      { key: 'academy', label: 'Academy', description: 'Создавай и настраивай тренировочных ботов, проверяй их и готовь к боям.', open: () => showAcademy() },
      { key: 'forge', label: 'Кузня', description: 'Создавай собственных героев. Доступ открывается при накоплении 20 000 Эмберов.', open: showForge },
      { key: 'gallery', label: 'Gallery', description: 'Просматривай героев, созданных игроками и добавленных в общую галерею.', open: () => showGallery() },
      {
        key: 'champions',
        label: 'Champions',
        description: 'Смотри список игровых героев, их роли и умения; открывай новых героев.',
        open: () => sections.open('champions', spending(openRosterBrowser)),
      },
      {
        key: 'inventory',
        label: 'Инвентарь',
        description: 'Все купленные рамки и аксессуары. Надевай и снимай их в любое время.',
        open: () => sections.open('inventory', (host) => openInventory(host)),
      },
      {
        key: 'shop',
        label: 'Shop',
        description: 'Покупай доступные украшения и косметические предметы за игровую валюту.',
        open: () => sections.open('shop', spending(openCosmeticShop)),
      },
      {
        key: 'support',
        label: 'Поддержать проект',
        description: 'Добровольная поддержка Legends Arena. За оплату начисляются Эмберы.',
        open: () => sections.open('support', (host) => openSupport(host, () => homeBar.refreshBalances())),
      },
    ];
    const showAccount = (): void =>
      openDrawer(() =>
        openAccountDrawer(container, {
          name: accountName,
          openLadder: () => {
            sections.close();
            showLadder();
          },
        }),
      );
    const homeBar = mountHomeBar(bar, {
      name: accountName,
      sections: barSections,
      onAccount: showAccount,
      onHome: () => sections.close(),
    });

    // The owner's private feedback inbox is linked from the signed-in home,
    // never shown to ordinary players. The server makes the access decision.
    const feedbackLink = el('a', 'home-feedback-entry', 'Мои отзывы');
    feedbackLink.href = '/admin/feedback';
    feedbackLink.hidden = true;
    bar.right.appendChild(feedbackLink);
    void fetch('/api/admin/feedback/access', { credentials: 'same-origin', cache: 'no-store' })
      .then((response) => {
        if (response.ok && feedbackLink.isConnected) feedbackLink.hidden = false;
      })
      .catch(() => undefined);

    // Yandex requires checking for purchases left unprocessed by a previous
    // offline session as soon as the signed-in game opens.
    void recoverYandexPurchases(() => homeBar.refreshBalances());

    // Everything under the bar stands in one column (the CSS above), so
    // hiding the column is hiding the page while a section is open.
    const col = el('div', 'home-col');
    inner.appendChild(col);

    // Between the bar and the tiles: read on the way past, never in the
    // way of the tile somebody came here to press.
    const notice = buildEmailNotice(account, justConfirmed);
    if (notice) col.appendChild(notice);
    const welcome = buildDiscordWelcome(discordResult);
    if (welcome) col.appendChild(welcome);

    // --- play ---
    const onTile = (tile: PlayTile): void => {
      if (tile.goes.to === 'mode') done(tile.goes.mode);
      else if (tile.goes.key === 'academy') showAcademy();
    };
    // The battle royale first (ADR 0031), its two rule sets and the
    // Thornfray (ADR 0035) in a row of their own, then the 5v5's tiles
    // under the name the landing gives it.
    const onRoyale = (way: RoyaleWay): void => {
      leave();
      resolve(
        way === 'thornfray'
          ? { name: accountName, mode: 'thornfray' }
          : { name: accountName, mode: 'royale', royale: way },
      );
    };
    const royaleTiles = buildRoyaleTiles(onRoyale);
    const main = el('section', 'home-main');
    const shopEntry = el('button', 'home-shop-entry');
    shopEntry.type = 'button';
    shopEntry.innerHTML = '<span><strong>Магазин кристаллов</strong><small>Рамки профиля и украшения за Кристаллы Арены</small></span><span class="home-shop-gem" aria-hidden="true">💎</span>';
    shopEntry.addEventListener('click', () =>
      sections.open('shop', spending(openCosmeticShop)),
    );
    const supportEntry = el('button', 'home-shop-entry');
    supportEntry.type = 'button';
    supportEntry.innerHTML = '<span><strong>Поддержать проект</strong><small>Добровольная помощь Legends Arena — 100 Эмберов за оплату</small></span><span class="home-shop-gem" aria-hidden="true">❤</span>';
    supportEntry.addEventListener('click', () =>
      sections.open('support', (host) => openSupport(host, () => homeBar.refreshBalances())),
    );
    const rewardedAd = buildRewardedAdButton(() => homeBar.refreshBalances());
    main.append(
      shopEntry,
      supportEntry,
      rewardedAd,
      el('h2', 'home-kicker', ROYALE_LABEL),
      royaleTiles.root,
      el('h2', 'home-kicker', CLASSIC_TITLE),
      buildPlayTiles(PLAY_TILES, onTile),
      buildJoinLine(prefillCode, (code) => done('join', code)),
    );
    col.appendChild(main);

    // --- the panels: the reader, the ladder, the bots, the Forge ---
    const panels = buildHomePanels({
      name: accountName,
      openLadder: showLadder,
      openAcademy: () => showAcademy(),
      openForge: showForge,
      openGallery: showGallery,
      openCareer: showAccount,
      onWatch,
      // The account's line: Respawn's card greets with its level, and the
      // browser keeps its copy, which a match reads before its first
      // points (ui/royale_goal.ts), as the landing's own panel keeps it.
      onLine: (line) => {
        if (line) updateSettings({ royaleGoal: line.points, royaleBest: line.best });
        royaleTiles.showLine(line);
      },
    });
    col.appendChild(panels.root);

    // --- the foot: the counts ---
    const foot = el('footer', 'home-foot');
    const stats = el('div', 'pg-stats');
    foot.appendChild(stats);
    col.appendChild(foot);
    void fetchStats().then((s) => {
      if (!s || !stats.isConnected) return;
      renderStats(stats, s);
    });

    // The way back from a replay reopens the Academy on Sparring; failing
    // that, an address in the URL (#ladder) opens its section on load.
    if (reopen) showAcademy(reopen.botId, 'spar');
    else if (startSection) barSections.find((s) => s.key === startSection)?.open();
  });
}
