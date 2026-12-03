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

export function championDisplayName(id: string, fallback: string): string {
  return NAMES[id] ?? fallback.split(',')[0] ?? fallback;
}

export function championRoleLabel(role: ChampionRole): string {
  return ROLES[role];
}
