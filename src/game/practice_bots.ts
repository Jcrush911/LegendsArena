// Who the opponents' lane seats play in Practice (CONTEXT.md: Practice):
// Gentle, the Gentle player, a newcomer's fair first fight; Normal, the
// house styles drawn from the seed, the bots every other match meets; or
// None, the Range (CONTEXT.md: Range): no bots at all, the champion alone
// in its base with the Strikeposts.
// Chosen on the practice select, Gentle until the viewer says otherwise,
// and remembered in the browser with the other settings
// (src/game/settings.ts). A Forge test drive goes through no select and
// meets Normal: its creator came to see the champion fight.

import { gentleSeats, type HouseSeat } from '../sim/content/bots/house';
import { GENTLE_FROM_LEVEL, GENTLE_FROM_S } from '../sim/content/playbooks/gentle';

export type PracticeBots = 'gentle' | 'normal' | 'range';

// In the order the select shows them.
export const PRACTICE_BOTS: readonly PracticeBots[] = ['gentle', 'normal', 'range'];

export const DEFAULT_PRACTICE_BOTS: PracticeBots = 'gentle';

// What the select's row is called.
export const PRACTICE_BOTS_LABEL = 'Боты противника';

// Any junk from storage in, one of the three out.
export function clampPracticeBots(raw: unknown): PracticeBots {
  return raw === 'normal' || raw === 'range' ? raw : DEFAULT_PRACTICE_BOTS;
}

// What its button says.
export function practiceBotsTitle(bots: PracticeBots): string {
  return bots === 'gentle' ? 'Щадящий режим' : bots === 'normal' ? 'Обычный режим' : 'Без ботов (Полигон)';
}

// What a long look at its button tells, the Gentle player's threshold
// read off its playbook so the two cannot drift apart.
export function practiceBotsHint(bots: PracticeBots): string {
  if (bots === 'normal') return 'Обычный режим: стандартные игровые боты.';
  if (bots === 'range') {
    return (
      'Полигон: ваш герой один на базе и две тренировочные мишени — ' +
      'обычная и бронированная. Они не разрушаются.'
    );
  }
  const at = `${Math.floor(GENTLE_FROM_S / 60)}:${String(GENTLE_FROM_S % 60).padStart(2, '0')}`;
  return (
    'Щадящий режим: боты отвечают на атаки, не заходят под башни и сами не начинают бой ' +
    `до ${at} и ${GENTLE_FROM_LEVEL}-го уровня.`
  );
}

// The opponents' seats for one practice match: Gentle puts the Gentle
// player on every lane seat and keeps the Jungler (gentleSeats); Normal
// keeps the styles the fill drew. Either way the champions, the lanes and
// the seed's stream are the fill's. The Range seats nobody.
export function practiceOpponents(seats: readonly HouseSeat[], bots: PracticeBots): HouseSeat[] {
  if (bots === 'range') return [];
  return bots === 'gentle' ? gentleSeats(seats) : [...seats];
}

// The Range has no lanes: the select holds its lane row, nothing lit, and
// says why in the row's note. Null for every other choice, whose lane row
// works as in any match.
export function practiceLaneNote(bots: PracticeBots | null): string | null {
  return bots === 'range' ? 'На Полигоне нет линий: вы начинаете на своей базе.' : null;
}
