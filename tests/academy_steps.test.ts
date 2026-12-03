// The Academy's steps (ui/academy_steps.ts): their order, the way between
// them, which are open on a bot being made, and the line each says of a
// bot.

import { describe, expect, it } from 'vitest';
import { SIGIL_LIST } from '../src/sim/content/sigils';
import {
  openSteps,
  pickSigil,
  SIGIL_BLURBS,
  STEPS,
  type StepFacts,
  stepAfter,
  stepBefore,
  stepIndex,
  stepOf,
  stepStatus,
} from '../src/ui/academy_steps';

const facts = (over: Partial<StepFacts> = {}): StepFacts => ({
  bot: {
    championName: 'Torv',
    sigilNames: ['Riftstep', 'Mend'],
    version: 3,
    deposited: false,
  },
  kit: { items: 7, roleBuild: true, variants: 0 },
  plays: { total: 16, off: 0 },
  record: { games: 0, wins: 0 },
  dirty: false,
  ...over,
});

describe('the Academy steps', () => {
  it('go from the bot to play, one way through', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['bot', 'kit', 'playbook', 'spar', 'play']);
    expect(STEPS.map((s) => s.label)).toEqual([
      'Бот',
      'Набор умений',
      'Тактика',
      'Тренировка',
      'Игра',
    ]);
    for (const s of STEPS) expect(s.lead.length).toBeGreaterThan(20);
    expect(stepIndex('bot')).toBe(0);
    expect(stepIndex('play')).toBe(4);
    expect(stepOf('kit').label).toBe('Набор умений');
  });

  it('knows the step before and after, and none past either end', () => {
    expect(stepBefore('bot')).toBeNull();
    expect(stepAfter('bot')?.id).toBe('kit');
    expect(stepBefore('playbook')?.id).toBe('kit');
    expect(stepAfter('playbook')?.id).toBe('spar');
    expect(stepAfter('play')).toBeNull();
    expect(stepBefore('play')?.id).toBe('spar');
  });

  it('opens every step on a bot that exists and the first alone before', () => {
    expect(openSteps(true)).toEqual(['bot', 'kit', 'playbook', 'spar', 'play']);
    expect(openSteps(false)).toEqual(['bot']);
  });

  it('says what the bot is, and that the other steps wait for it', () => {
    expect(stepStatus('bot', facts())).toBe('Torv, Riftstep и Mend, версия 3');
    expect(stepStatus('bot', facts({ bot: null }))).toBe('Ещё не создан');
    for (const id of ['kit', 'playbook', 'spar', 'play'] as const) {
      expect(stepStatus(id, facts({ bot: null }))).toBe('После создания');
    }
  });

  it('says whose build it is and how many items', () => {
    expect(stepStatus('kit', facts())).toBe('7 предметов, стандартная сборка роли');
    expect(stepStatus('kit', facts({ kit: { items: 6, roleBuild: false, variants: 2 } }))).toBe(
      '6 предметов, ваша сборка, 2 варианта',
    );
    expect(stepStatus('kit', facts({ kit: { items: 1, roleBuild: false, variants: 1 } }))).toBe(
      '1 предмет, ваша сборка, 1 вариант',
    );
    expect(stepStatus('kit', facts({ kit: { items: 0, roleBuild: false, variants: 0 } }))).toBe(
      'Сборка не задана: бот использует стандартную',
    );
  });

  it('counts the plays, the ones off, and an unsaved edit', () => {
    expect(stepStatus('playbook', facts())).toBe('16 тактик');
    expect(stepStatus('playbook', facts({ plays: { total: 9, off: 2 }, dirty: true }))).toBe(
      '9 тактик, 2 отключено, не сохранено',
    );
    expect(stepStatus('playbook', facts({ plays: { total: 1, off: 0 } }))).toBe('1 тактика');
  });

  it('reads the Record for the sparring step', () => {
    expect(stepStatus('spar', facts({ record: null }))).toBe('Загрузка истории матчей');
    expect(stepStatus('spar', facts())).toBe('Тренировок пока нет');
    expect(stepStatus('spar', facts({ record: { games: 1, wins: 1 } }))).toBe('1 матч, побед: 1');
    expect(stepStatus('spar', facts({ record: { games: 6, wins: 4 } }))).toBe('6 матчей, побед: 4');
  });

  it('says whether the bot is ranked, and how it has done', () => {
    expect(stepStatus('play', facts())).toBe('Без рейтинга');
    const ranked = facts();
    ranked.bot = { ...ranked.bot!, deposited: true };
    expect(stepStatus('play', ranked)).toBe('В рейтинге');
    ranked.bot = { ...ranked.bot, tally: { wins: 7, losses: 3 } };
    expect(stepStatus('play', ranked)).toBe('Рейтинг: 7 побед — 3 поражений');
  });

  it('keeps exactly two sigils, the older one giving way', () => {
    expect(pickSigil(['riftstep', 'mend'], 'sear')).toEqual(['mend', 'sear']);
    expect(pickSigil(['mend', 'sear'], 'zephyr')).toEqual(['sear', 'zephyr']);
    // Picking one already held only makes it the newer of the two.
    expect(pickSigil(['riftstep', 'mend'], 'mend')).toEqual(['riftstep', 'mend']);
    expect(pickSigil(['riftstep', 'mend'], 'riftstep')).toEqual(['mend', 'riftstep']);
    // Never the same sigil twice, whatever the sequence.
    let held: [string, string] = ['riftstep', 'mend'];
    for (const id of ['sear', 'sear', 'riftstep', 'zephyr', 'zephyr', 'mend']) {
      held = pickSigil(held, id);
      expect(new Set(held).size).toBe(2);
    }
    expect(held).toEqual(['zephyr', 'mend']);
  });

  it('describes every sigil in the pool, and no other', () => {
    expect(Object.keys(SIGIL_BLURBS).sort()).toEqual(SIGIL_LIST.map((s) => s.id).sort());
    for (const s of SIGIL_LIST) expect(SIGIL_BLURBS[s.id]?.length).toBeGreaterThan(20);
  });
});
