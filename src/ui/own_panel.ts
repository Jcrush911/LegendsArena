// The own panel's words (CONTEXT.md: Own panel, ADR 0033): who the visitor
// is in the game from the first page, its name, its place and points on the
// ladder, its level and the bar to the next, its best, the next thing within
// reach, and the week's three. Pure, so a test reads every word without a
// browser; ui/own_panel_view.ts draws them. The wire shapes are
// src/net/landing.ts's.

import type { LandingOwn, LandingWeek } from '../net/landing';
import { CHAMPION_LIST } from '../sim/content/champions';
import { NAME_FIELD_MAX, nameSuggestion } from './points_text';
import { goalShare } from './royale_goal';
import { t } from './i18n';
import { championDisplayName } from './champion_localization';

export const OWN_CHANGE = 'Изменить';
export const OWN_CHANGE_LABEL = 'Изменить имя';
export const OWN_SAVE = 'Сохранить';
export const OWN_CANCEL = 'Отмена';
export const OWN_SAVED = 'Сохранено.';
export const OWN_FIELD_LABEL = 'Ваше имя в рейтинге';
export const OWN_FIELD_HINT = 'От 3 до 16 символов: латинские буквы, цифры, _ или -.';
export const OWN_KEEP = 'Сохранить на всех устройствах';
export const OWN_HOME = 'На главную';

// A Guest holding something the server keeps for it: points, or a name of
// its own. An account is not a Guest, and a fresh Guest holds nothing yet.
export function kept(own: LandingOwn): boolean {
  return !own.account && (own.points > 0 || own.named);
}

const MONTHS = ['янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июня', 'июля', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'];

// A day as the month's short name and the day, in UTC: 'Oct 6'.
export function monthDay(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()] ?? ''} ${d.getUTCDate()}`;
}

// The line under the name: what the name is, and what keeps it.
export function ownSub(own: LandingOwn): string {
  if (own.account) return `Аккаунт с ${monthDay(own.since)}.`;
  if (kept(own)) return `Гость с ${monthDay(own.since)}, сохранён в этом браузере.`;
  return t('Your Guest name. No sign-up: one match or a name of your own keeps it.');
}

export interface OwnTile {
  label: string;
  value: string;
  line: string;
}

export interface OwnLevelTile extends OwnTile {
  // How full the bar stands, 0 to 1, on the end card's curve.
  share: number;
}

function count(n: number): string {
  return n.toLocaleString('ru-RU');
}

function pointsCount(n: number): string {
  const value = Math.abs(n) % 100;
  const last = value % 10;
  const word = value >= 11 && value <= 14 ? 'очков' : last === 1 ? 'очко' : last >= 2 && last <= 4 ? 'очка' : 'очков';
  return `${count(n)} ${word}`;
}

export function ladderTile(own: LandingOwn): OwnTile {
  if (own.rank === null) {
    return { label: t('Ladder'), value: t('Not yet'), line: t('One match puts you on it') };
  }
  return { label: t('Ladder'), value: `#${count(own.rank)}`, line: pointsCount(own.points) };
}

function left(own: LandingOwn): number {
  return Math.max(0, own.level.to - own.points);
}

export function levelTile(own: LandingOwn): OwnLevelTile {
  const next = own.level.level + 1;
  return {
    label: t('Level'),
    value: String(own.level.level),
    line: `${pointsCount(left(own))} до уровня ${t(next)}`, 
    share: goalShare(own.points, own.level),
  };
}

export function bestTile(own: LandingOwn): OwnTile {
  if (own.best === 0) return { label: t('Best'), value: '0', line: 'Сыграйте матч в режиме «Возрождение»' };
  return {
    label: t('Best'),
    value: count(own.best),
    line: `${own.best === 1 ? 'Устранение' : 'Устранений'} за один матч «Возрождение»`,
  };
}

// The nearest thing within reach, said in one line: the ladder for a line
// not on it yet; the next level, and the line above when there is one,
// whichever is nearer first and the level first on a tie.
export function nextLine(own: LandingOwn): string {
  if (own.rank === null) return `Далее: один матч добавит игрока ${own.name} в рейтинг.`;
  const toLevel = left(own);
  const level = own.level.level + 1;
  if (own.rank === 1)
    return `Далее: ${pointsCount(toLevel)} до уровня ${level}. Вы возглавляете рейтинг.`;
  const above = own.above;
  if (above === null) return `Далее: ${pointsCount(toLevel)} до уровня ${level}.`;
  const pass = `обойти ${above.name} (№${count(above.rank)})`;
  if (above.gap < toLevel) {
    return `Далее: ${pointsCount(above.gap)}, чтобы ${pass}; ${count(toLevel)} до уровня ${level}.`;
  }
  return `Далее: ${pointsCount(toLevel)} до уровня ${level}; ${count(above.gap)}, чтобы ${pass}.`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// A roster champion's short name, the part before the comma ('Korrath');
// an id the roster does not know, capitalized.
function championName(id: string): string {
  const def = CHAMPION_LIST.find((c) => c.id === id);
  if (def) return championDisplayName(def.id, def.name);
  return id.charAt(0).toUpperCase() + id.slice(1);
}

function listed(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}`;
}

// The week's rotation, the champions any player may pick this week, and how
// long it stays: '' when there is none.
export function weekLine(week: LandingWeek, now: number): string {
  if (week.rotation.length === 0) return '';
  const names = listed(week.rotation.map(championName));
  const days = Math.floor((week.turnsAt - now) / DAY_MS);
  const until = days >= 2 ? `ещё ${days} дн` : days === 1 ? 'ещё 1 день' : 'ещё несколько часов';
  return `На этой неделе: ${names}, ${until}.`;
}

// What the name field offers: a handed-out name without what the account
// name rules refuse ('Wanderer 0421' offers 'Wanderer0421'), a chosen one as
// it is (ui/points_text.ts nameSuggestion).
export function editValue(own: LandingOwn): string {
  return nameSuggestion({
    rank: own.rank,
    points: own.points,
    name: own.name,
    guest: !own.account,
    named: own.named,
  });
}

const NAME_MIN = 3;
const ALLOWED = /^[A-Za-z0-9_-]+$/;

// The account name rules' shape (server/account_name.ts validateName), in
// its own words, said before any request: null when the shape is right. The
// word filter and a name already taken stay the server's to say; the client
// never ships a word list.
export function nameShapeError(name: string): string | null {
  if (name.length > NAME_FIELD_MAX) return `Имя должно содержать не более ${NAME_FIELD_MAX} символов.`;
  if (!ALLOWED.test(name)) return 'В имени разрешены только латинские буквы, цифры, подчёркивание и дефис.';
  if (name.length < NAME_MIN || name.replace(/[_-]/g, '').length < NAME_MIN) {
    return `Имя должно содержать не менее ${NAME_MIN} букв или цифр.`;
  }
  return null;
}
