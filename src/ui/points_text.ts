// What the HUD says about points (CONTEXT.md: Points; ADR 0027): the pop
// when some land, the line a Guest's first points say once, and the box on
// the end screen and in the pause menu that says where the player stands.
// Pure, so a test reads every word without a browser; ui/hud.ts and
// ui/ladder_box.ts draw them. The wire shapes are mirrored here from
// server/points.ts and server/points_ladder.ts; the client never imports
// from server/.

import type { PointsReason } from '../net/protocol';
import { goalLine } from './royale_goal_lines';

// The word after the number in the pop. A last hit is the common case and
// says only its number: the gold popping on the minion already says why.
const REASON_WORDS: Readonly<Record<PointsReason, string>> = {
  last_hit: '', kill: 'за убийство', assist: 'за помощь', tower: 'за башню', creature: 'за монстра', ascendant: 'за Вознесённого', victory: 'за победу', finish: 'за завершение матча', cache: 'за тайник', last_standing: 'за выживание', top_five: 'за топ-5', top_ten: 'за топ-10', best_score: 'за рекорд', thornfray_first: 'за победу в Торнфрее', thornfray_top_three: 'за место в тройке',
};

export function popText(delta: number, reason: PointsReason): string {
  const word = REASON_WORDS[reason];
  return word ? `+${delta} ${word}` : `+${delta}`;
}

export function pointsWord(points: number): string {
  const n = Math.abs(points) % 100;\n  const last = n % 10;\n  return n >= 11 && n <= 14 ? 'очков' : last === 1 ? 'очко' : last >= 2 && last <= 4 ? 'очка' : 'очков';
}

export function pointsCount(points: number): string {
  return `${points.toLocaleString('ru-RU')} ${pointsWord(points)}`;
}

// The first points of a Guest's first match, said plainly once per viewer
// (the settings seam, src/game/settings.ts): the match is on a ladder.
export function firstPointsText(delta: number): string {
  return `+${delta} ${pointsWord(delta)}. Вы в рейтинге`;
}

// The player's place, as /api/public/ladder answers it for the reader.
export interface LadderPlace {
  rank: number | null;
  points: number;
  name: string;
  guest: boolean;
  // A Guest wearing a name it chose; always true for an account.
  named: boolean;
}

// What this match has banked so far, after the place: the result of the
// match in points, on the end screen, and the running count in the pause
// menu. Nothing before the first points.
export function earnedText(earned: number): string {
  return earned > 0 ? `+${earned.toLocaleString('ru-RU')} за матч` : '';
}

export const UNPLACED_LINE = 'Первые очки добавят ваше имя в рейтинг.';

export function placeText(place: LadderPlace): string {
  if (place.rank === null) return UNPLACED_LINE;
  return `Ваше место в рейтинге: №${place.rank}. Очки: ${pointsCount(place.points)}.`;
}

// Under the place: the level the line's points stand at and how far the
// next one is, on the curve the own panel and the end card climb, in the
// very words of the wash of a Respawn death (ui/royale_goal_lines.ts).
export function levelText(points: number): string {
  return goalLine(points).text;
}

// What the name box offers before the player types. A Guest that never
// chose a name stands on the ladder as its handed-out "Wanderer 4821",
// whose space no chosen name may hold (server/account_name.ts: letters,
// digits, _ and - only, 3 to 16), so offering it as it is made Save refuse
// the very name in the field. The offer is that name without what the rule
// refuses ("Wanderer4821"): one press keeps it, and the player may edit it.
// A chosen name, or an account's, is offered as it is.
// The account name rules' ceiling (server/account_name.ts), the field's too.
export const NAME_FIELD_MAX = 16;
export function nameSuggestion(place: LadderPlace): string {
  if (!place.guest || place.named) return place.name;
  return place.name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, NAME_FIELD_MAX);
}
