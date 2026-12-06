// Russian presentation names for the playable roster. Internal ids and
// balance data stay unchanged; only player-facing labels are localized.
import type { ChampionRole } from '../sim/content/champions';

const NAMES: Readonly<Record<string, string>> = {
  korrath: 'Корат', dain: 'Дейн', sylra: 'Сильра', fenn: 'Фенн',
  elowen: 'Элоуэн', vesk: 'Веск', ashvyn: 'Ашвин', maera: 'Маэра',
  torv: 'Торв', rhoka: 'Рока', nisk: 'Ниск', ostrand: 'Остранд',
  ysmer: 'Исмер',
};

const ROLES: Readonly<Record<ChampionRole, string>> = {
  Tank: 'Танк', Fighter: 'Боец', Mage: 'Маг', Battlemage: 'Боевой маг',
  Assassin: 'Убийца', Marksman: 'Стрелок', Support: 'Поддержка',
  Skirmisher: 'Дуэлянт',
};

// Short play-style descriptions shown on the ranked 5v5 champion cards.
const BLURBS: Readonly<Record<string, string>> = {
  'An immovable frontline anchor who soaks damage and locks enemies down.': 'Несокрушимый защитник передовой: принимает урон и удерживает врагов.',
  'A brawler who wants long trades: attacks build Heat for empowered abilities.': 'Боец затяжных схваток: атаки накапливают жар, усиливающий умения.',
  'A zone-control mage who locks areas down and punishes anyone who stays.': 'Маг контроля территории: перекрывает области и наказывает тех, кто в них остаётся.',
  'A single-target executioner who commits hard and finishes low targets.': 'Убийца одиночных целей: быстро сближается и добивает ослабленных врагов.',
  'A skirmishing mage who bends vision itself and flows between hits.': 'Маг манёвренного боя: искажает обзор и уклоняется между атаками.',
  'Artillery range, immobile and terrifying: punishes anything held still.': 'Дальнобойный артиллерист: малоподвижен, но беспощаден к обездвиженным врагам.',
  'A mobile duelist marksman who weaves in and out of range.': 'Подвижный стрелок-дуэлянт: атакует на расстоянии и быстро меняет позицию.',
  'Sustain and wave-shaped utility: keeps the team standing.': 'Поддержка с лечением и волновыми умениями, помогающими команде выстоять.',
  'The one who starts the fight: engage, disruption, and a protective aura.': 'Инициатор сражения: врывается в бой, нарушает строй врагов и защищает союзников.',
  'A diving brawler who feeds on extended fights and bleeds targets out.': 'Боец для стремительных атак: силён в затяжных схватках и постепенно истощает врагов.',
  'A quick little prankster of the brush: unseen until it strikes, it leaves pods for careless feet.': 'Проворный хитрец из зарослей: остаётся невидимым до атаки и оставляет ловушки для невнимательных.',
  'A duelist who names one enemy and rings the two of them in stone.': 'Дуэлянт, выбирающий одну цель и заключающий её вместе с собой в каменный круг.',
  'A hooded lamplighter who trades places: a friend pulled out, a foe pulled in.': 'Таинственный фонарщик, меняющийся местами: вытаскивает союзника и притягивает врага.',
  'A hooded lapmlighter who trades places: a pulled out, a foe pulled in': 'Фонарщик в капюшоне меняет местами союзников и врагов: вытаскивает союзника из опасности и притягивает противника.',
};

export function championDisplayName(id: string, fallback: string): string {
  return NAMES[id] ?? fallback.split(',')[0] ?? fallback;
}

const BLURBS_BY_ID: Readonly<Record<string, string>> = {
  korrath: 'Несокрушимый защитник передовой: принимает урон и удерживает врагов.',
  dain: 'Боец затяжных схваток: атаки накапливают жар, усиливающий умения.',
  sylra: 'Маг контроля территории: перекрывает области и наказывает тех, кто в них остаётся.',
  fenn: 'Убийца одиночных целей: быстро сближается и добивает ослабленных врагов.',
  elowen: 'Маг манёвренного боя: искажает обзор и уклоняется между атаками.',
  vesk: 'Дальнобойный артиллерист: малоподвижен, но беспощаден к обездвиженным врагам.',
  ashvyn: 'Подвижный стрелок-дуэлянт: атакует на расстоянии и быстро меняет позицию.',
  maera: 'Поддержка с лечением и волновыми умениями, помогающими команде выстоять.',
  torv: 'Инициатор сражения: врывается в бой, нарушает строй врагов и защищает союзников.',
  rhoka: 'Боец для стремительных атак: силён в затяжных схватках и постепенно истощает врагов.',
  nisk: 'Проворный хитрец из зарослей: остаётся невидимым до атаки и оставляет ловушки для невнимательных.',
  ostrand: 'Дуэлянт, выбирающий одну цель и заключающий её вместе с собой в каменный круг.',
  ysmer: 'Фонарщик в капюшоне меняет местами союзников и врагов: вытаскивает союзника из опасности и притягивает противника.',
};

export function championBlurb(text: string, championId?: string): string {
  if (championId && BLURBS_BY_ID[championId]) return BLURBS_BY_ID[championId];
  return BLURBS[text] ?? (text.trim() ? 'Герой с уникальным стилем боя и набором особых умений.' : 'У этого героя пока нет краткого описания.');
}

export function championRoleLabel(role: ChampionRole): string {
  return ROLES[role];
}
