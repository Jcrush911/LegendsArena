// The own panel's words (src/ui/own_panel.ts, CONTEXT.md: Own panel): who
// the visitor is, its place, level and best, the next thing within reach
// and the week's three, read for the four states the landing answers.

import { describe, expect, it } from 'vitest';
import { validateName } from '../server/account_name';
import type { LandingOwn, LandingWeek } from '../src/net/landing';
import * as words from '../src/ui/own_panel';
import {
  bestTile,
  editValue,
  kept,
  ladderTile,
  levelTile,
  monthDay,
  nameShapeError,
  nextLine,
  ownSub,
  weekLine,
} from '../src/ui/own_panel';

const OCT_6 = Date.UTC(2026, 9, 6, 15, 30);
const SEP_12 = Date.UTC(2026, 8, 12, 2, 0);

// The four states server/landing_page.ts answers.
const FRESH: LandingOwn = {
  name: 'Wanderer 0421',
  named: false,
  account: false,
  rank: null,
  points: 0,
  level: { level: 1, from: 0, to: 50 },
  best: 0,
  above: null,
  since: OCT_6,
};
const HANDED: LandingOwn = {
  ...FRESH,
  rank: 31,
  points: 85,
  level: { level: 2, from: 50, to: 125 },
  best: 3,
  above: { rank: 30, name: 'Wanderer 7710', points: 90, gap: 6 },
};
const THORNWICK: LandingOwn = {
  name: 'Thornwick',
  named: true,
  account: false,
  rank: 12,
  points: 340,
  level: { level: 4, from: 225, to: 350 },
  best: 9,
  above: { rank: 11, name: 'Quillon', points: 352, gap: 13 },
  since: OCT_6,
};
const MARROW: LandingOwn = {
  name: 'Marrow',
  named: true,
  account: true,
  rank: 3,
  points: 1240,
  level: { level: 9, from: 1100, to: 1350 },
  best: 14,
  above: { rank: 2, name: 'Quillon', points: 1302, gap: 63 },
  since: SEP_12,
};

describe('who the visitor is', () => {
  it('says the day in UTC, the month short', () => {
    expect(monthDay(OCT_6)).toBe('окт. 6');
    expect(monthDay(SEP_12)).toBe('сент. 12');
    // Late on the 6th west of Greenwich is the 7th in UTC.
    expect(monthDay(Date.UTC(2026, 9, 7, 1, 0))).toBe('окт. 7');
    expect(monthDay(Date.UTC(2026, 0, 1))).toBe('янв. 1');
  });

  it('keeps a Guest that holds points or a name of its own, never an account', () => {
    expect(kept(FRESH)).toBe(false);
    expect(kept(HANDED)).toBe(true);
    expect(kept({ ...FRESH, named: true, name: 'Thornwick' })).toBe(true);
    expect(kept(THORNWICK)).toBe(true);
    expect(kept(MARROW)).toBe(false);
  });

  it('says what the name is and what keeps it', () => {
    expect(ownSub(FRESH)).toBe(
      'Ваше имя гостя. Регистрация не нужна: сыграйте матч или выберите собственное имя.',
    );
    expect(ownSub(HANDED)).toBe('Гость с окт. 6, сохранён в этом браузере.');
    expect(ownSub(THORNWICK)).toBe('Гость с окт. 6, сохранён в этом браузере.');
    expect(ownSub(MARROW)).toBe('Аккаунт с сент. 12.');
  });
});

describe('the three tiles', () => {
  it('the ladder: not yet, or the place and the points', () => {
    expect(ladderTile(FRESH)).toEqual({
      label: 'Рейтинг',
      value: 'Пока нет',
      line: 'Один матч добавит вас в рейтинг',
    });
    expect(ladderTile(HANDED)).toEqual({ label: 'Рейтинг', value: '#31', line: '85 очков' });
    expect(ladderTile(THORNWICK)).toEqual({ label: 'Рейтинг', value: '#12', line: '340 очков' });
    expect(ladderTile(MARROW)).toEqual({ label: 'Рейтинг', value: '#3', line: '1\u00a0240 очков' });
    expect(ladderTile({ ...HANDED, points: 1 }).line).toBe('1 очко');
  });

  it('the level: its number, what the next asks, and the bar on the end card curve', () => {
    expect(levelTile(FRESH)).toEqual({
      label: 'Уровень',
      value: '1',
      line: '50 очков до уровня 2',
      share: 0.2,
    });
    expect(levelTile(HANDED).line).toBe('40 очков до уровня 3');
    const thorn = levelTile(THORNWICK);
    expect(thorn.value).toBe('4');
    expect(thorn.line).toBe('10 очков до уровня 5');
    expect(thorn.share).toBeCloseTo(0.92, 10);
    expect(levelTile(MARROW).line).toBe('110 очков до уровня 10');
    expect(levelTile({ ...THORNWICK, points: 349 }).line).toBe('1 очко до уровня 5');
  });

  it('the best: none yet, one takedown, or many', () => {
    expect(bestTile(FRESH)).toEqual({ label: 'Рекорд', value: '0', line: 'Установите рекорд в режиме «Возрождение»' });
    expect(bestTile({ ...FRESH, best: 1 })).toEqual({
      label: 'Рекорд',
      value: '1',
      line: 'Устранение за один матч «Возрождение»',
    });
    expect(bestTile(HANDED)).toEqual({
      label: 'Рекорд',
      value: '3',
      line: 'Устранений за один матч «Возрождение»',
    });
    expect(bestTile(THORNWICK).value).toBe('9');
    expect(bestTile(MARROW).value).toBe('14');
  });
});

describe('the next thing within reach', () => {
  it('puts a line not on the ladder yet on it, by its own name', () => {
    expect(nextLine(FRESH)).toBe('Далее: один матч добавит игрока Wanderer 0421 в рейтинг.');
  });

  it('says the level alone to the line that leads the ladder', () => {
    expect(nextLine({ ...HANDED, rank: 1, above: null })).toBe(
      'Далее: 40 очков до уровня 3. Вы возглавляете рейтинг.',
    );
  });

  it('says the nearer first', () => {
    // The line above is nearer than the level.
    expect(nextLine(HANDED)).toBe('Далее: 6 очков, чтобы обойти Wanderer 7710 (№30); 40 до уровня 3.');
    // The level is nearer than the line above.
    expect(nextLine(THORNWICK)).toBe('Далее: 10 очков до уровня 5; 13, чтобы обойти Quillon (№11).');
    expect(nextLine(MARROW)).toBe('Далее: 63 очка, чтобы обойти Quillon (№2); 110 до уровня 10.');
  });

  it('says the level first on a tie', () => {
    const tie = { ...THORNWICK, above: { rank: 11, name: 'Quillon', points: 350, gap: 10 } };
    expect(nextLine(tie)).toBe('Далее: 10 очков до уровня 5; 10, чтобы обойти Quillon (№11).');
  });

  it('says one point, singular, on the first number', () => {
    const one = { ...HANDED, above: { rank: 30, name: 'Wanderer 7710', points: 85, gap: 1 } };
    expect(nextLine(one)).toBe('Далее: 1 очко, чтобы обойти Wanderer 7710 (№30); 40 до уровня 3.');
    expect(nextLine({ ...THORNWICK, points: 349 })).toBe(
      'Далее: 1 очко до уровня 5; 13, чтобы обойти Quillon (№11).',
    );
    expect(nextLine({ ...HANDED, rank: 1, above: null, points: 124 })).toBe(
      'Далее: 1 очко до уровня 3. Вы возглавляете рейтинг.',
    );
  });
});

describe("the week's three", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.UTC(2026, 9, 9, 12);
  const week = (days: number, rotation = ['korrath', 'vesk', 'maera']): LandingWeek => ({
    rotation,
    starters: ['torv', 'fenn', 'ashvyn', 'sylra'],
    turnsAt: now + days,
  });

  it('names them short, with the days left', () => {
    expect(weekLine(week(5 * DAY + 3600_000), now)).toBe(
      'На этой неделе: Корат, Веск и Маэра, ещё 5 дн.',
    );
    expect(weekLine(week(DAY + 60_000), now)).toBe(
      'На этой неделе: Корат, Веск и Маэра, ещё 1 день.',
    );
    expect(weekLine(week(DAY - 1), now)).toBe(
      'На этой неделе: Корат, Веск и Маэра, ещё несколько часов.',
    );
  });

  it('shows an id the roster does not know capitalized, and nothing for no rotation', () => {
    expect(weekLine(week(3 * DAY, ['korrath', 'quillback', 'nisk']), now)).toBe(
      'На этой неделе: Корат, Quillback и Ниск, ещё 3 дн.',
    );
    expect(weekLine(week(3 * DAY, []), now)).toBe('');
  });
});

describe('the name field', () => {
  it('offers a handed-out name without its space, and a chosen one as it is', () => {
    expect(editValue(FRESH)).toBe('Wanderer0421');
    expect(editValue(THORNWICK)).toBe('Thornwick');
    expect(editValue(MARROW)).toBe('Marrow');
  });

  it("says the server's own words for a name of the wrong shape, before any request", () => {
    const names = [
      '',
      'ab',
      '___',
      'abc',
      'a-b-c',
      'Wanderer 0421',
      'Wanderer0421',
      'x'.repeat(17),
      'Zoë',
      'Thornwick',
    ];
    for (const name of names) {
      const err = validateName(name);
      expect(nameShapeError(name) === null, name).toBe(err === null);
      if (err !== null) expect(nameShapeError(name)).toMatch(/^Имя должно|^В имени разрешены/);
    }
    expect(nameShapeError('ab')).toBe('Имя должно содержать не менее 3 букв или цифр.');
    expect(nameShapeError('Bad name')).toBe(
      'В имени разрешены только латинские буквы, цифры, подчёркивание и дефис.',
    );
    expect(nameShapeError('x'.repeat(17))).toBe('Имя должно содержать не более 16 символов.');
  });
});

describe('every word on the panel', () => {
  it('has no en or em dash', () => {
    const said: string[] = [];
    for (const value of Object.values(words)) if (typeof value === 'string') said.push(value);
    for (const own of [FRESH, HANDED, THORNWICK, MARROW]) {
      said.push(ownSub(own), nextLine(own));
      for (const tile of [ladderTile(own), levelTile(own), bestTile(own)]) {
        said.push(tile.label, tile.value, tile.line);
      }
    }
    expect(said.length).toBeGreaterThan(20);
    for (const s of said) {
      for (const ch of s) {
        expect(ch.charCodeAt(0)).not.toBe(8211);
        expect(ch.charCodeAt(0)).not.toBe(8212);
      }
    }
  });

  it('names the controls', () => {
    expect(words.OWN_CHANGE).toBe('Изменить');
    expect(words.OWN_CHANGE_LABEL).toBe('Изменить имя');
    expect(words.OWN_SAVE).toBe('Сохранить');
    expect(words.OWN_CANCEL).toBe('Отмена');
    expect(words.OWN_SAVED).toBe('Сохранено.');
    expect(words.OWN_FIELD_LABEL).toBe('Ваше имя в рейтинге');
    expect(words.OWN_FIELD_HINT).toBe('От 3 до 16 символов: латинские буквы, цифры, _ или -.');
    expect(words.OWN_KEEP).toBe('Сохранить на всех устройствах');
    expect(words.OWN_HOME).toBe('На главную');
  });
});
