// Playbooks in words: the one-line reading of a trigger and of a behavior
// the Academy's play list shows, and the field tables its small forms are
// built from. Pure functions over the data; the validator stays the
// authority on what is legal, these only make it readable and editable.

import { CHAMPION_LIST, CHAMPIONS } from '../sim/content/champions';
import { ITEM_LIST, ITEMS } from '../sim/content/items';
import { CREATURES } from '../sim/content/rings';
import type { PatchOp } from '../sim/playbook/patch';
import type {
  Behavior,
  CreatureName,
  KitDef,
  LaneId,
  SkillKey,
  Trigger,
} from '../sim/playbook/types';
import { laneWords } from './lane_select';
import { championDisplayName } from './champion_localization';
import { t } from './i18n';

export const itemName = (id: string): string => t(ITEMS[id]?.name ?? id);
export const championName = (id: string): string => championDisplayName(id, CHAMPIONS[id]?.name ?? id);
const sideName = (side: 'own' | 'enemy'): string => (side === 'own' ? 'наша команда' : 'команда противника');
const creatureName = (which: CreatureName | undefined): string =>
  which === undefined || which === 'any'
    ? 'существо леса'
    : which === 'ascendant'
      ? 'Вознесённый'
      : t(CREATURES[which].name);
const roleName = (role: string): string => ({
  Tank: 'Танк', Fighter: 'Боец', Mage: 'Маг', Battlemage: 'Боевой маг',
  Assassin: 'Убийца', Marksman: 'Стрелок', Support: 'Поддержка', Skirmisher: 'Дуэлянт',
}[role] ?? role);
const roleCount = (v: { atLeast?: number; atMost?: number }): string => {
  const parts: string[] = [];
  if (v.atLeast !== undefined) parts.push(`не менее ${v.atLeast}`);
  if (v.atMost !== undefined) parts.push(`не более ${v.atMost}`);
  return parts.join(' и ');
};
const pct = (v: number): string => `${Math.round(v * 100)}%`;
function range(v: { below?: number; atLeast?: number }, fmt: (n: number) => string): string {
  const parts: string[] = [];
  if (v.atLeast !== undefined) parts.push(`не менее ${fmt(v.atLeast)}`);
  if (v.below !== undefined) parts.push(`менее ${fmt(v.below)}`);
  return parts.join(', ');
}
function count(v: { within: number; atLeast?: number; atMost?: number }, what: string): string {
  const parts: string[] = [];
  if (v.atLeast !== undefined) parts.push(`не менее ${v.atLeast}`);
  if (v.atMost !== undefined) parts.push(`не более ${v.atMost}`);
  return `${parts.join(', ') || 'любое количество'}: ${what} в радиусе ${v.within}`;
}

export function describeTrigger(v: Trigger): string {
  switch (v.kind) {
    case 'always': return 'всегда';
    case 'hp': return `здоровье: ${range(v, pct)}`;
    case 'mana': return `мана: ${range(v, pct)}`;
    case 'level': return `уровень: ${range(v, String)}`;
    case 'gold': return `золото: ${range(v, String)}`;
    case 'time': return `время матча: ${range(v, (n) => `${Math.round(n)} с`)}`;
    case 'enemies': return count(v, 'вражеские герои');
    case 'allies': return count(v, 'союзные герои');
    case 'enemyVisible': return 'вражеский герой в поле зрения';
    case 'struck': return `вражеский герой атаковал меня за последние ${v.within ?? 3} с`;
    case 'atFountain': return 'на базе';
    case 'underTower': return 'под вражеской башней';
    case 'warden':
      if (v.state === 'up') return 'Страж жив';
      if (v.state === 'down') return 'Страж повержен';
      return `Страж появится через ${v.within ?? 20} с`;
    case 'creature': {
      const name = creatureName(v.which);
      if (v.state === 'up') return `${name} появился`;
      if (v.state === 'down') return `${name} повержен`;
      return `${name} появится через ${v.within ?? 20} с`;
    }
    case 'abilityReady': return `умение ${v.key} готово`;
    case 'sigilReady': return `печать «${t(v.id)}» готова`;
    case 'lane': return `назначена линия: ${laneWords(v.is)}`;
    case 'order': return v.is === undefined ? 'тренер отдал приказ' : `тренер приказал: ${v.is}`;
    case 'allyFighting': return `союзник сражается рядом (радиус ${v.within})`;
    case 'numbers': {
      const parts: string[] = [];
      if (v.atLeast !== undefined) parts.push(`не менее ${v.atLeast > 0 ? '+' : ''}${v.atLeast}`);
      if (v.atMost !== undefined) parts.push(`не более ${v.atMost > 0 ? '+' : ''}${v.atMost}`);
      return `перевес сил в радиусе ${v.within}: ${parts.join(', ')}`;
    }
    case 'odds': {
      const parts: string[] = [];
      if (v.below !== undefined) parts.push(`менее ${pct(v.below)}`);
      if (v.atLeast !== undefined) parts.push(`не менее ${pct(v.atLeast)}`);
      return `соотношение сил в радиусе ${v.within ?? 20}: ${parts.join(', ')}`;
    }
    case 'minions': {
      const parts: string[] = [];
      if (v.atLeast !== undefined) parts.push(`не менее ${v.atLeast}`);
      if (v.atMost !== undefined) parts.push(`не более ${v.atMost}`);
      return `${sideName(v.side)}: миньоны в радиусе ${v.within} (${parts.join(', ')})`;
    }
    case 'towerThreatened': return `союзная башня под угрозой в радиусе ${v.within ?? 200}`;
    case 'champion': return `${sideName(v.side)}: герой ${championName(v.is)} участвует в матче`;
    case 'roles': return `${sideName(v.side)}: ${roleCount(v)} — ${roleName(v.role)}`;
    case 'enemyDamage': return `противник наносит преимущественно ${v.mostly === 'magic' ? 'магический' : 'физический'} урон`;
    case 'enemyItem': return `у видимого врага есть предмет «${itemName(v.item)}»`;
    case 'laneOpponent': return `соперник на линии: ${championName(v.is)}`;
    case 'lanePartner': return `союзник на линии: ${championName(v.is)}`;
    case 'not': return `не (${describeTrigger(v.of)})`;
    case 'all': return v.of.map(describeTrigger).join(' и ');
    case 'any': return v.of.map(describeTrigger).join(' или ');
  }
}

export function describeBehavior(v: Behavior): string {
  switch (v.kind) {
    case 'retreat': return 'вернуться на базу';
    case 'hold': return 'стоять на месте';
    case 'shop': return 'купить следующий предмет';
    case 'goShop': return 'вернуться на базу за покупками';
    case 'drink': return 'выпить живительный настой';
    case 'avoidTower': return `выйти из зоны башни (сопровождение: ${v.escortMin ?? 3} миньона или здоровье ниже ${pct(v.hpBelow ?? 0.65)})`;
    case 'finishSanctum': return 'уничтожить Святилище';
    case 'fight': {
      const target = v.target === 'lowest' ? 'герой с наименьшим здоровьем'
        : v.target === 'squishiest' ? 'самый уязвимый герой'
        : v.target === 'order' ? 'цель тренера, иначе ближайший враг' : 'ближайший вражеский герой';
      const stance = v.stance === 'kite' ? ', держать дистанцию'
        : v.stance === 'front' ? ', идти в атаку'
        : v.stance === 'poke' ? ', атаковать издалека' : '';
      const alone = v.alone === 'hold' ? ', не вступать в бой в одиночку' : '';
      const commit = v.commitAt === undefined ? '' : `, вступать в бой при перевесе от ${pct(v.commitAt)}`;
      return `атаковать: ${target}${stance}${alone}${commit}`;
    }
    case 'sell': return `продать предмет «${itemName(v.item)}»`;
    case 'hunt': return `преследовать скрывшегося раненого врага (здоровье выше ${pct(v.hpAbove ?? 0.5)})`;
    case 'answerVanish': return `ответить на исчезновение врага (вступать в бой при здоровье от ${pct(v.hpAtLeast ?? 0.55)})`;
    case 'contestWarden': return `атаковать Стража (здоровье от ${pct(v.hpAtLeast ?? 0.5)}, подготовка за ${v.prepSeconds ?? 20} с, союзников: ${v.partyAtLeast ?? 3}+)`;
    case 'contestCreature': return `атаковать ${creatureName(v.which)} (здоровье от ${pct(v.hpAtLeast ?? 0.5)}, подготовка за ${v.prepSeconds ?? 20} с, радиус ${v.within ?? 40}, союзников: ${v.partyAtLeast ?? (v.which === 'ascendant' ? 3 : 2)}+)`;
    case 'farm': return v.mode === 'lastHit' ? 'добивать миньонов' : 'фармить ближайшую волну';
    case 'manageWave': return v.intent === 'freeze' ? 'удерживать волну перед своей башней' : 'продвигать волну к башне противника';
    case 'takeCamp': return 'зачистить лагерь лесных монстров';
    case 'jungle': return v.side === 'any' ? 'зачистить лагеря в любом лесу' : 'зачистить лагеря в своём лесу';
    case 'siege': return `атаковать строение с поддержкой ${v.escortMin ?? 3} миньонов`;
    case 'obeyOrder': return 'выполнить приказ тренера';
    case 'push': {
      const lane = v.lane === undefined || v.lane === 'assigned' ? 'назначенная линия' : `${laneWords(v.lane)} линия`;
      const regroup = v.regroupAt === null ? ', не перегруппировываться' : `, перегруппироваться в центре через ${v.regroupAt ?? 720} с`;
      return `продвигать волну по линии: ${lane}${regroup}`;
    }
    case 'followAlly': return `следовать за ближайшим союзником (дистанция ${v.keep ?? 3})`;
    case 'joinAlly': return `помочь союзнику в бою (радиус ${v.within ?? 40})`;
    case 'fallBack': return 'отступить под ближайшую башню';
    case 'defendTower': return `защитить союзную башню под угрозой (радиус ${v.within ?? 200})`;
    case 'splitPush': return 'продвигать волну по самой свободной линии';
    case 'holdPosition': return `удерживать позицию: ${Math.round(v.x)}, ${Math.round(v.z)}`;
  }
}

// --- the forms ------------------------------------------------------------

export interface NumSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  // Shown as a percentage of 1 (health fractions).
  pct?: boolean;
}

export interface ChoiceSpec {
  key: string;
  label: string;
  options: readonly string[];
  // What each option reads as, when the value itself is not readable.
  labels?: readonly string[];
}

export interface KindForm {
  label: string;
  nums?: readonly NumSpec[];
  choices?: readonly ChoiceSpec[];
}

const HP: NumSpec[] = [
  { key: 'below', label: 'below', min: 0, max: 1, step: 0.05, pct: true },
  { key: 'atLeast', label: 'at least', min: 0, max: 1, step: 0.05, pct: true },
];

const SIDE_CHOICE: ChoiceSpec = {
  key: 'side',
  label: 'side',
  options: ['own', 'enemy'],
  labels: ['my team', 'the enemy'],
};
const CHAMPION_CHOICE: ChoiceSpec = {
  key: 'is',
  label: 'champion',
  options: CHAMPION_LIST.map((c) => c.id),
  labels: CHAMPION_LIST.map((c) => championName(c.id)),
};

export const TRIGGER_FORMS: Readonly<Record<Trigger['kind'], KindForm>> = {
  always: { label: 'always' },
  hp: { label: 'health', nums: HP },
  mana: { label: 'mana', nums: HP },
  level: {
    label: 'level',
    nums: [
      { key: 'below', label: 'below', min: 1, max: 18, step: 1 },
      { key: 'atLeast', label: 'at least', min: 1, max: 18, step: 1 },
    ],
  },
  gold: {
    label: 'gold',
    nums: [
      { key: 'below', label: 'below', min: 0, max: 20000, step: 50 },
      { key: 'atLeast', label: 'at least', min: 0, max: 20000, step: 50 },
    ],
  },
  time: {
    label: 'match time (s)',
    nums: [
      { key: 'below', label: 'before', min: 0, max: 3600, step: 30 },
      { key: 'atLeast', label: 'after', min: 0, max: 3600, step: 30 },
    ],
  },
  enemies: {
    label: 'enemy champions near',
    nums: [
      { key: 'within', label: 'within', min: 0, max: 200, step: 1 },
      { key: 'atLeast', label: 'at least', min: 0, max: 10, step: 1 },
      { key: 'atMost', label: 'at most', min: 0, max: 10, step: 1 },
    ],
  },
  allies: {
    label: 'allied champions near',
    nums: [
      { key: 'within', label: 'within', min: 0, max: 200, step: 1 },
      { key: 'atLeast', label: 'at least', min: 0, max: 10, step: 1 },
      { key: 'atMost', label: 'at most', min: 0, max: 10, step: 1 },
    ],
  },
  enemyVisible: { label: 'an enemy champion is in sight' },
  struck: {
    label: 'an enemy champion hit me',
    nums: [{ key: 'within', label: 'within (s)', min: 0, max: 60, step: 1 }],
  },
  atFountain: { label: 'at the fountain' },
  underTower: { label: 'under an enemy tower' },
  warden: {
    label: 'the Warden',
    choices: [{ key: 'state', label: 'is', options: ['up', 'spawning', 'down'] }],
    nums: [
      { key: 'within', label: 'spawning within (s)', min: 0, max: 600, step: 5 },
      { key: 'hpAtMost', label: 'up with health at most', min: 0, max: 1, step: 0.05, pct: true },
      { key: 'near', label: 'up within (units of me)', min: 0, max: 200, step: 5 },
    ],
  },
  creature: {
    label: 'a ring creature',
    choices: [
      {
        key: 'which',
        label: 'which',
        options: ['any', 'pyrefang', 'voidmaul', 'ascendant'],
        labels: [
          'any',
          'the Pyrefang (bot ring)',
          'the Voidmaul (top ring)',
          'the Ascendant (either ring)',
        ],
      },
      { key: 'state', label: 'is', options: ['up', 'spawning', 'down'] },
    ],
    nums: [
      { key: 'within', label: 'rising within (s)', min: 0, max: 600, step: 5 },
      { key: 'hpAtMost', label: 'up with health at most', min: 0, max: 1, step: 0.05, pct: true },
      { key: 'near', label: 'up within (units of me)', min: 0, max: 200, step: 5 },
    ],
  },
  abilityReady: {
    label: 'an ability is ready',
    choices: [{ key: 'key', label: 'key', options: ['Q', 'W', 'E', 'R'] }],
  },
  sigilReady: {
    label: 'a sigil is ready',
    choices: [{ key: 'id', label: 'sigil', options: ['riftstep', 'zephyr', 'mend', 'sear'] }],
  },
  lane: {
    label: 'assigned lane',
    choices: [
      {
        key: 'is',
        label: 'is',
        options: ['top', 'mid', 'bot', 'jungle'],
        labels: ['top lane', 'mid lane', 'bot lane', 'the forest'],
      },
    ],
  },
  order: {
    label: 'the coach gave an order',
    choices: [
      {
        key: 'is',
        label: 'of kind',
        options: ['goto', 'warden', 'creature', 'focus', 'back', 'group', 'hold'],
      },
    ],
  },
  allyFighting: {
    label: 'an ally is fighting',
    nums: [{ key: 'within', label: 'within', min: 0, max: 200, step: 1 }],
  },
  numbers: {
    label: 'the numbers (allies with me, minus enemies)',
    nums: [
      { key: 'within', label: 'within', min: 0, max: 200, step: 1 },
      { key: 'atLeast', label: 'at least', min: -10, max: 10, step: 1 },
      { key: 'atMost', label: 'at most', min: -10, max: 10, step: 1 },
    ],
  },
  odds: {
    label: 'the odds of the fight (my side over both)',
    nums: [
      { key: 'within', label: 'within', min: 0, max: 200, step: 1 },
      { key: 'below', label: 'below', min: 0, max: 1, step: 0.05, pct: true },
      { key: 'atLeast', label: 'at least', min: 0, max: 1, step: 0.05, pct: true },
    ],
  },
  minions: {
    label: 'minions near (the wave here)',
    choices: [SIDE_CHOICE],
    nums: [
      { key: 'within', label: 'within', min: 0, max: 200, step: 1 },
      { key: 'atLeast', label: 'at least', min: 0, max: 30, step: 1 },
      { key: 'atMost', label: 'at most', min: 0, max: 30, step: 1 },
    ],
  },
  towerThreatened: {
    label: 'an allied tower is under threat',
    nums: [{ key: 'within', label: 'within', min: 0, max: 200, step: 5 }],
  },
  champion: {
    label: 'a champion is in the match',
    choices: [SIDE_CHOICE, CHAMPION_CHOICE],
  },
  roles: {
    label: 'a side fields a role',
    choices: [
      SIDE_CHOICE,
      {
        key: 'role',
        label: 'role',
        options: [
          'Tank',
          'Fighter',
          'Mage',
          'Battlemage',
          'Assassin',
          'Marksman',
          'Support',
          'Skirmisher',
        ],
      },
    ],
    nums: [
      { key: 'atLeast', label: 'at least', min: 0, max: 5, step: 1 },
      { key: 'atMost', label: 'at most', min: 0, max: 5, step: 1 },
    ],
  },
  enemyDamage: {
    label: 'the enemy deals mostly',
    choices: [{ key: 'mostly', label: 'damage', options: ['magic', 'physical'] }],
  },
  enemyItem: {
    label: 'a visible enemy wears',
    choices: [
      {
        key: 'item',
        label: 'item',
        options: ITEM_LIST.map((i) => i.id),
        labels: ITEM_LIST.map((i) => i.name),
      },
    ],
  },
  laneOpponent: { label: 'the lane opponent is', choices: [CHAMPION_CHOICE] },
  lanePartner: { label: 'the lane partner is', choices: [CHAMPION_CHOICE] },
  not: { label: 'not' },
  all: { label: 'all of' },
  any: { label: 'any of' },
};

export const BEHAVIOR_FORMS: Readonly<Record<Behavior['kind'], KindForm>> = {
  retreat: { label: 'run home' },
  hold: { label: 'hold still' },
  shop: { label: 'buy the next item' },
  goShop: { label: 'go home to shop' },
  drink: { label: 'drink a Sapdraught' },
  avoidTower: {
    label: 'step out of tower reach',
    nums: [
      { key: 'escortMin', label: 'unless escorted by', min: 0, max: 10, step: 1 },
      { key: 'hpBelow', label: 'or health below', min: 0, max: 1, step: 0.05, pct: true },
    ],
  },
  finishSanctum: { label: 'finish the Sanctum' },
  fight: {
    label: 'fight an enemy champion',
    choices: [
      {
        key: 'stance',
        label: 'stance',
        options: ['auto', 'kite', 'front', 'poke'],
        labels: ['auto (kite when ranged)', 'kite', 'walk in', 'poke'],
      },
      {
        key: 'target',
        label: 'target',
        options: ['nearest', 'lowest', 'squishiest', 'order'],
        labels: ['the nearest', 'the lowest', 'the squishiest', "the coach's focus"],
      },
      {
        key: 'alone',
        label: 'alone',
        options: ['engage', 'hold'],
        labels: ['engage anyway', 'hold, strike only in reach'],
      },
    ],
    nums: [
      {
        key: 'commitAt',
        label: 'walk in only when the odds are at least',
        min: 0,
        max: 1,
        step: 0.05,
        pct: true,
      },
    ],
  },
  sell: {
    label: 'sell an item',
    choices: [
      {
        key: 'item',
        label: 'item',
        options: ITEM_LIST.map((i) => i.id),
        labels: ITEM_LIST.map((i) => `${i.name} (${i.cost})`),
      },
    ],
  },
  hunt: {
    label: 'hunt a dying enemy out of sight',
    nums: [{ key: 'hpAbove', label: 'when health above', min: 0, max: 1, step: 0.05, pct: true }],
  },
  answerVanish: {
    label: 'answer a vanished enemy',
    nums: [
      {
        key: 'hpAtLeast',
        label: 'walk in when health at least',
        min: 0,
        max: 1,
        step: 0.05,
        pct: true,
      },
    ],
  },
  contestWarden: {
    label: 'contest the Warden',
    nums: [
      { key: 'hpAtLeast', label: 'when health at least', min: 0, max: 1, step: 0.05, pct: true },
      { key: 'prepSeconds', label: 'prepare (s) before spawn', min: 0, max: 300, step: 5 },
      {
        key: 'partyAtLeast',
        label: 'fight it with at least (allies, you included)',
        min: 1,
        max: 5,
        step: 1,
      },
    ],
  },
  contestCreature: {
    label: 'contest a ring creature',
    choices: [
      {
        key: 'which',
        label: 'which',
        options: ['any', 'pyrefang', 'voidmaul', 'ascendant'],
        labels: [
          'any',
          'the Pyrefang (bot ring)',
          'the Voidmaul (top ring)',
          'the Ascendant (either ring)',
        ],
      },
    ],
    nums: [
      { key: 'hpAtLeast', label: 'when health at least', min: 0, max: 1, step: 0.05, pct: true },
      { key: 'prepSeconds', label: 'prepare (s) before it rises', min: 0, max: 300, step: 5 },
      { key: 'within', label: 'walk to it within', min: 0, max: 200, step: 5 },
      {
        key: 'partyAtLeast',
        label: 'fight it with at least (allies, you included)',
        min: 1,
        max: 5,
        step: 1,
      },
    ],
  },
  farm: {
    label: 'farm the wave',
    choices: [
      {
        key: 'mode',
        label: 'mode',
        options: ['shove', 'lastHit'],
        labels: ['hit the nearest minion', 'last hits only'],
      },
    ],
  },
  manageWave: {
    label: 'manage the wave',
    choices: [
      {
        key: 'intent',
        label: 'intent',
        options: ['freeze', 'shove'],
        labels: ['freeze it in front of my tower', 'shove it at the enemy tower'],
      },
    ],
  },
  takeCamp: { label: 'take a jungle camp' },
  jungle: {
    label: 'clear the camps',
    choices: [
      {
        key: 'side',
        label: 'forest',
        options: ['own', 'any'],
        labels: ['my forest', 'either forest'],
      },
    ],
  },
  siege: {
    label: 'siege a structure',
    nums: [{ key: 'escortMin', label: 'with minions', min: 0, max: 10, step: 1 }],
  },
  obeyOrder: { label: 'do what the coach ordered' },
  push: {
    label: 'push a lane',
    choices: [
      {
        key: 'lane',
        label: 'lane',
        options: ['assigned', 'top', 'mid', 'bot'],
        labels: ['the assigned lane', 'top lane', 'mid lane', 'bot lane'],
      },
    ],
    nums: [{ key: 'regroupAt', label: 'regroup mid after (s)', min: 0, max: 7200, step: 30 }],
  },
  followAlly: {
    label: 'follow the nearest ally',
    nums: [{ key: 'keep', label: 'stay within', min: 0, max: 50, step: 1 }],
  },
  joinAlly: {
    label: 'join an ally in a fight',
    nums: [{ key: 'within', label: 'within', min: 0, max: 200, step: 5 }],
  },
  fallBack: { label: 'fall back under the nearest tower' },
  defendTower: {
    label: 'collapse on a threatened tower',
    nums: [{ key: 'within', label: 'within', min: 0, max: 200, step: 5 }],
  },
  splitPush: { label: 'split push the quietest lane' },
  holdPosition: {
    label: 'hold a position',
    nums: [
      { key: 'x', label: 'x', min: 0, max: 400, step: 1 },
      { key: 'z', label: 'z', min: 0, max: 400, step: 1 },
      { key: 'within', label: 'within', min: 0, max: 50, step: 1 },
    ],
  },
};

// A fresh, valid instance of each kind, for the "add" menus.
export function freshTrigger(kind: Trigger['kind']): Trigger {
  switch (kind) {
    case 'hp':
    case 'mana':
      return { kind, below: 0.5 };
    case 'level':
      return { kind, atLeast: 6 };
    case 'gold':
      return { kind, atLeast: 1000 };
    case 'time':
      return { kind, atLeast: 600 };
    case 'enemies':
      return { kind, within: 15, atLeast: 1 };
    case 'allies':
      return { kind, within: 15, atLeast: 1 };
    case 'warden':
    case 'creature':
      return { kind, state: 'up' };
    case 'abilityReady':
      return { kind, key: 'R' };
    case 'sigilReady':
      return { kind, id: 'mend' };
    case 'lane':
      return { kind, is: 'mid' };
    case 'allyFighting':
      return { kind, within: 40 };
    case 'numbers':
      return { kind, within: 20, atLeast: 0 };
    case 'odds':
      return { kind, within: 20, atLeast: 0.5 };
    case 'minions':
      return { kind, side: 'enemy', within: 12, atLeast: 4 };
    case 'champion':
      return { kind, side: 'enemy', is: 'vesk' };
    case 'roles':
      return { kind, side: 'enemy', role: 'Mage', atLeast: 1 };
    case 'enemyDamage':
      return { kind, mostly: 'magic' };
    case 'enemyItem':
      return { kind, item: 'warbrand' };
    case 'laneOpponent':
    case 'lanePartner':
      return { kind, is: 'vesk' };
    case 'not':
      return { kind, of: { kind: 'enemyVisible' } };
    case 'all':
    case 'any':
      return { kind, of: [{ kind: 'enemyVisible' }] };
    default:
      return { kind };
  }
}

export function freshBehavior(kind: Behavior['kind']): Behavior {
  switch (kind) {
    case 'holdPosition':
      return { kind, x: 100, z: 100 };
    case 'sell':
      return { kind, item: 'heart_gem' };
    case 'push':
      return { kind, lane: 'assigned' as LaneId | 'assigned' };
    case 'manageWave':
      return { kind, intent: 'freeze' };
    default:
      return { kind } as Behavior;
  }
}

export const TRIGGER_KINDS = Object.keys(TRIGGER_FORMS) as Trigger['kind'][];
export const BEHAVIOR_KINDS = Object.keys(BEHAVIOR_FORMS) as Behavior['kind'][];

// A patch operation in words, for the Briefing's proposal.
export function describeOp(op: PatchOp): string {
  switch (op.op) {
    case 'add': {
      const where = op.before ? ` перед «${op.before}»` : ' в конец';
      return `Добавить «${op.play.id}»${where}: если ${describeTrigger(op.play.when)}, ${describeBehavior(op.play.do)}`;
    }
    case 'remove':
      return `Удалить «${op.id}»`;
    case 'move':
      return op.before === null
        ? `Переместить «${op.id}» в конец`
        : `Переместить «${op.id}» перед «${op.before}»`;
    case 'set': {
      const parts: string[] = [];
      if (op.play.when) parts.push(`если ${describeTrigger(op.play.when)}`);
      if (op.play.do) parts.push(describeBehavior(op.play.do));
      if (op.play.enabled !== undefined) parts.push(op.play.enabled ? 'включено' : 'отключено');
      return `Изменить «${op.id}»: ${parts.join(', ') || 'без изменений'}`;
    }
    case 'kit': {
      const parts: string[] = [];
      const k = op.kit;
      if (k.build === null) parts.push('вернуть стандартную сборку роли');
      else if (k.build) parts.push(`сборка: ${k.build.map(itemName).join(', ')}`);
      if (k.skills === null) parts.push('вернуть порядок прокачки Q, W, E');
      else if (k.skills) parts.push(`прокачивать: ${k.skills.join(' → ')}`);
      if (k.variants === null) parts.push('без вариантов');
      else if (k.variants) parts.push(`вариантов: ${k.variants.length}`);
      return `Набор умений: ${parts.join('; ') || 'без изменений'}`;
    }
    case 'lanes':
      return op.lanes && op.lanes.length > 0
        ? `Предпочитаемые линии: ${op.lanes.map(laneWords).join(', затем ')}`
        : 'Предпочтения по линиям сброшены: домашняя линия';
    case 'replace':
      return `Полностью заменить тактику (тактик: ${op.playbook.plays.length})`;
  }
}

// The kit in words: what the bot works toward, for the Briefing and the
// rail. Absent parts read as the engine's defaults.
export function describeKit(kit: KitDef | undefined, roleBuild: readonly string[]): string {
  const build = kit?.build ?? roleBuild;
  const skills: readonly SkillKey[] = kit?.skills ?? ['Q', 'W', 'E'];
  const parts = [
    `сборка: ${build.map(itemName).join(', ')}${kit?.build ? '' : ' (стандартная сборка роли)'}`,
    `прокачка: ${skills.join(' → ')}`,
  ];
  const n = kit?.variants?.length ?? 0;
  if (n > 0) parts.push(`вариантов: ${n}`);
  return parts.join('; ');
}
