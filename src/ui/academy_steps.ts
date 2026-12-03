// The Academy's steps (CONTEXT.md: Academy): making a bot in order, one
// thing at a time, each step a page of the same bot. The bot itself, then
// its kit and its playbook with the coach beside both, then sparring, then
// sending it to play. Pure data and pure functions, no DOM, so what each
// step says of a bot is pinned by tests; ui/academy.ts draws them.
//
// The steps are a way through, not a wall: every step is open on a bot
// that exists, and the bar jumps anywhere. Only a bot not made yet has one
// step, the first, since nothing else exists to show.

export type StepId = 'bot' | 'kit' | 'playbook' | 'spar' | 'play';

export interface Step {
  id: StepId;
  label: string;
  // One line under the title: what this step is for.
  lead: string;
}

export const STEPS: readonly Step[] = [
  {
    id: 'bot',
    label: 'Бот',
    lead: 'Имя, герой из вашей коллекции, две печати и облик.',
  },
  {
    id: 'kit',
    label: 'Набор умений',
    lead: 'Сборка, приоритет прокачки умений и предпочитаемая линия. Тренер тоже может это изменить.',
  },
  {
    id: 'playbook',
    label: 'Тактика',
    lead: 'Список тактик по порядку. Тренер может изменить его по вашему описанию.',
  },
  {
    id: 'spar',
    label: 'Тренировка',
    lead: 'Матч против встроенных ботов, статистика и повторы.',
  },
  {
    id: 'play',
    label: 'Игра',
    lead: 'Получите рейтинг для Арены и общей очереди, запускайте матчи и смотрите сводку.',
  },
];

export function stepIndex(id: StepId): number {
  return STEPS.findIndex((s) => s.id === id);
}

export function stepOf(id: StepId): Step {
  return STEPS[stepIndex(id)] ?? STEPS[0]!;
}

export function stepBefore(id: StepId): Step | null {
  const i = stepIndex(id);
  return i > 0 ? (STEPS[i - 1] ?? null) : null;
}

export function stepAfter(id: StepId): Step | null {
  const i = stepIndex(id);
  return i >= 0 && i < STEPS.length - 1 ? (STEPS[i + 1] ?? null) : null;
}

// Which steps a reader may open: every one on a bot that exists, the
// first alone on a bot being made.
export function openSteps(hasBot: boolean): readonly StepId[] {
  return hasBot ? STEPS.map((s) => s.id) : ['bot'];
}

// What is known of a bot, as the bar needs it: enough for one line per
// step and nothing the steps themselves draw.
export interface StepFacts {
  // Null while the bot is being made.
  bot: {
    championName: string;
    sigilNames: readonly string[];
    version: number;
    deposited: boolean;
    tally?: { wins: number; losses: number };
  } | null;
  kit: {
    items: number;
    // The build is the role's default rather than the owner's own.
    roleBuild: boolean;
    variants: number;
  };
  plays: { total: number; off: number };
  // The bot's Record, sparring and series only; null until it is read.
  record: { games: number; wins: number } | null;
  dirty: boolean;
}

function n(count: number, one: string, few: string, many: string): string {
  const n10 = count % 10, n100 = count % 100;
  const form = n10 === 1 && n100 !== 11 ? one : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? few : many;
  return `${count} ${form}`;
}

// The line under a step's name. On a bot not made yet only the first step
// has anything to say; the rest wait.
export function stepStatus(id: StepId, f: StepFacts): string {
  if (!f.bot && id !== 'bot') return 'После создания';
  switch (id) {
    case 'bot':
      if (!f.bot) return 'Ещё не создан';
      return `${f.bot.championName}, ${f.bot.sigilNames.join(' и ')}, версия ${f.bot.version}`;
    case 'kit': {
      if (f.kit.items === 0) return 'Сборка не задана: бот использует стандартную';
      const whose = f.kit.roleBuild ? 'стандартная сборка роли' : 'ваша сборка';
      const variants = f.kit.variants > 0 ? `, ${n(f.kit.variants, 'вариант', 'варианта', 'вариантов')}` : '';
      return `${n(f.kit.items, 'предмет', 'предмета', 'предметов')}, ${whose}${variants}`;
    }
    case 'playbook': {
      const off = f.plays.off > 0 ? `, ${f.plays.off} отключено` : '';
      const unsaved = f.dirty ? ', не сохранено' : '';
      return `${n(f.plays.total, 'тактика', 'тактики', 'тактик')}${off}${unsaved}`;
    }
    case 'spar':
      if (f.record === null) return 'Загрузка истории матчей';
      if (f.record.games === 0) return 'Тренировок пока нет';
      return `${n(f.record.games, 'матч', 'матча', 'матчей')}, побед: ${f.record.wins}`;
    case 'play': {
      if (!f.bot?.deposited) return 'Без рейтинга';
      const t = f.bot.tally;
      return t && t.wins + t.losses > 0 ? `Рейтинг: ${t.wins} побед — ${t.losses} поражений` : 'В рейтинге';
    }
  }
}

// A bot carries exactly two sigils, so the grid never asks for a third:
// picking another one puts down the older of the two, and picking one
// already held only makes it the newer, so the next pick spares it.
export function pickSigil(held: readonly [string, string], picked: string): [string, string] {
  const [older, newer] = held;
  if (picked === newer) return [older, newer];
  if (picked === older) return [newer, older];
  return [newer, picked];
}

// What each sigil does, in a line, for the step where they are picked
// (src/sim/content/sigils.ts holds the numbers).
export const SIGIL_BLURBS: Readonly<Record<string, string>> = {
  riftstep: 'Короткий рывок: выйти из боя или быстро вступить в него.',
  zephyr: 'Повышает скорость передвижения себе или союзнику на 6 секунд.',
  mend: 'Лечит себя или ближайшего союзника. С повышением уровня эффект усиливается.',
  sear: 'Поджигает врага и ослабляет его лечение на 3 секунды.',
};
