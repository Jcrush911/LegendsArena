// What a Thornfray's HUD says over a bout (CONTEXT.md: Thornfray, Bout,
// Final, Bushel; ADR 0035; docs/design/thornfray.md, The HUD and the
// phone): the top line's count ("Lastwick · 0:41 · 5 left", "Starglean ·
// 0:48 · 7 gleaned, 2nd"), the win line under it ("Most gleaned wins · Bout
// 3 of 6"), the bushels chip in the leader badge's slot ("17 bushels ·
// 2nd"), the Final's x2 pill, the bout's end beat at the next Lull
// ("LASTWICK · Wren"), and the words of the gathering and the quick pick.
// Pure: the HUD hands in the bout's kind, the table the bout started with
// (BoutStart, the match_start's tf) and the snapshot's mode block with its
// tf line, and draws what this answers (ui/royale_hud.ts).

import type { BoutStart, SnapBout, SnapRoyale } from '../net/royale_wire';
import { BOUT_SEATS, BOUTS, FINAL_FACTOR } from '../sim/content/bouts/match';
import type { BoutKind } from '../sim/content/bouts/types';
import { clockText } from './royale_text';


// Player-facing Russian names for Thornfray rounds. Simulation ids and
// source content remain English so protocol and saved match data are stable.
const BOUT_RU: Readonly<Record<string, { name: string; rule: string; word: string; card: readonly string[] }>> = {
  lastwick: { name: 'Ластуик', rule: 'Побеждает последний выживший', word: 'осталось', card: [
    'Побеждает последний выживший',
    'После гибели выбываете до раунда',
    'Свет сужается: оставайтесь внутри',
  ] },
  starglean: { name: 'Старглин', rule: 'Побеждает собравший больше', word: 'собрано', card: [
    'Побеждает собравший больше',
    'Тайник даёт 1, золотой — 2, семя — 3',
    'Победа над врагом отнимает добычу',
  ] },
  emberstray: { name: 'Эмберстрей', rule: 'Удерживайте Свет дольше всех', word: 'с в Свете', card: [
    'Удерживайте Свет дольше всех',
    'Свет замирает, затем движется: следуйте за ним',
    'Очки получают все внутри: вытесните врагов',
  ] },
  mauldrum: { name: 'Маулдрум', rule: 'Нанесите больше урона', word: 'урона', card: [
    'Побеждает нанесший больше урона',
    'Последний удар даёт ещё 400 очков',
    'Победа над врагом приносит пятую часть его счёта',
  ] },
};

export function boutName(kind: Pick<BoutKind, 'id' | 'name'>): string {
  return BOUT_RU[kind.id]?.name ?? kind.name;
}
export function boutRule(kind: Pick<BoutKind, 'id' | 'rule'>): string {
  return BOUT_RU[kind.id]?.rule ?? kind.rule;
}
export function boutHudWord(kind: Pick<BoutKind, 'id' | 'hud'>): string {
  return BOUT_RU[kind.id]?.word ?? kind.hud.word;
}
export function boutCardLines(kind: Pick<BoutKind, 'id' | 'card'>): string[] {
  return [...(BOUT_RU[kind.id]?.card ?? kind.card)];
}

// The mode's name and what it is, for the quick pick and the gathering,
// under the planet it is played on.
export const THORNFRAY_LABEL = 'Вандерсид';
export const THORNFRAY_TITLE = 'Торнфрей';
export const THORNFRAY_LINE =
  'Восемь героев, шесть коротких раундов с разными правилами. За места дают снопы, в финале награда удваивается. Побеждает тот, кто собрал больше.';
// What its button says where it has one of its own: the landing's way in
// and the home's tile (ui/landing_modes.ts, ui/royale_tiles.ts).
export const THORNFRAY_CALL = 'Играть в Торнфрей';

// Whether a bout is the Final (the sixth, every place paying double).
export function isFinal(b: number): boolean {
  return b === BOUTS - 1;
}

// "Bout 3 of 6", counted from one.
export function boutOfText(b: number): string {
  return `Раунд ${b + 1} из ${BOUTS}`;
}

// A count as the top line shows it: whole, or to a tenth for a count of
// seconds held.
export function countText(c: number): string {
  const n = Math.max(0, c);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

// The seconds a bout has left on the top line: to its clock, or to the
// light going out when that comes first (Lastwick's clock stands past the
// dark as a backstop), from the landing (`de`).
export function boutClockLeft(
  kind: Pick<BoutKind, 'playS' | 'dusk'>,
  r: Pick<SnapRoyale, 'de'>,
  time: number,
): number {
  return Math.max(0, r.de + Math.min(kind.playS, kind.dusk.lightOutS) - time);
}

// The count's part of the top line: those still standing for a kind whose
// count reads as a place ("5 left"), else the seat's own count and its
// place ("7 gleaned, 2nd"). On a phone (`compact`) a number drops its word
// ("7, 2nd"), so the line keeps inside the top line's box.
export function boutCount(
  kind: Pick<BoutKind, 'id' | 'hud'>,
  r: Pick<SnapRoyale, 'alive'> & { tf?: SnapBout },
  compact = false,
): string {
  if (kind.hud.place) return `${r.alive} ${boutHudWord(kind)}`;
  const tf = r.tf;
  if (!tf) return compact ? '0' : `0 ${boutHudWord(kind)}`;
  const c = countText(tf.c);
  const place = tf.pl > 0 ? `, ${tf.pl}-е место` : '';
  return compact ? `${c}${place}` : `${c} ${boutHudWord(kind)}${place}`;
}

// The top line's count in a bout: during the Lull the bout's name and
// number ("Starglean · Bout 3 of 6", "Lastwick · the Final"), then its
// name, its clock and its count. On a phone the row beside the Dusk's line
// holds the clock and the count alone ("0:48 · 7, 2nd"): the closing Dusk's
// line and the name ran past the top line's box (COMPACT_TOP_LINE_HALF_W_PX),
// and the win line under it says the bout's rule.
export function boutTopLine(
  kind: Pick<BoutKind, 'id' | 'name' | 'hud' | 'playS' | 'dusk'>,
  b: number,
  r: Pick<SnapRoyale, 'st' | 'de' | 'alive'> & { tf?: SnapBout },
  time: number,
  compact = false,
): string {
  if (r.st === 'drop') return `${boutName(kind)} · ${isFinal(b) ? 'Финал' : boutOfText(b)}`;
  const clock = clockText(boutClockLeft(kind, r, time));
  const count = `${clock} · ${boutCount(kind, r, compact)}`;
  return compact ? count : `${boutName(kind)} · ${count}`;
}

// The win line in a bout: the rule and the bout's number, "Most gleaned
// wins · Bout 3 of 6", and in the Final "· the Final" after it; nothing
// during the Lull, whose card says it. On a phone, where the row holds the
// Dusk's pill or the bushels chip beside it, the number short ("Most
// gleaned wins · 3 of 6") and the Final named alone.
export function boutWinLine(
  kind: Pick<BoutKind, 'id' | 'rule'>,
  b: number,
  r: Pick<SnapRoyale, 'st'>,
  compact = false,
): string | null {
  if (r.st !== 'play') return null;
  if (compact) return `${boutRule(kind)} · ${isFinal(b) ? 'Финал' : `${b + 1} из ${BOUTS}`}`;
  if (!isFinal(b)) return `${boutRule(kind)} · ${boutOfText(b)}`;
  return `${boutRule(kind)} · ${boutOfText(b)} · Финал`;
}

// The x2 pill beside the count in the Final: every place pays double.
export function finalBadge(b: number): string | null {
  return isFinal(b) ? `x${FINAL_FACTOR}` : null;
}

export function bushelsText(n: number): string {
  const m10 = n % 10, m100 = n % 100;
  const form = m10 === 1 && m100 !== 11 ? 'сноп' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'снопа' : 'снопов';
  return `${n} ${form}`;
}

// The seat's own row of the table a bout started with, and its place on it
// (the table is best first); null when the seat is not on it.
export function ownStanding(start: BoutStart): { bushels: number; place: number } | null {
  const i = start.t.findIndex((row) => row[0] === start.s);
  if (i < 0) return null;
  return { bushels: start.t[i]![5], place: i + 1 };
}

// The bushels chip in the leader badge's slot: "17 bushels · 2nd".
export function bushelsChip(start: BoutStart): string | null {
  const own = ownStanding(start);
  return own ? `${bushelsText(own.bushels)} · ${own.place}-е место` : null;
}

// The last bout's winner, read from the table the next bout starts with:
// the seat offered the prize (p), its name and the kind it won. Null in
// the first bout, or when the table does not name it.
export function lastWinner(
  start: BoutStart,
  kindName: (id: string) => string | null,
): { seat: number; name: string; kind: string; self: boolean } | null {
  if (start.b <= 0 || start.p === undefined) return null;
  const row = start.t.find((r) => r[0] === start.p);
  const id = start.k[start.b - 1];
  const rawKind = id !== undefined ? kindName(id) : null;
  if (!row || rawKind === null || id === undefined) return null;
  const kind = boutName({ id, name: rawKind });
  return { seat: row[0], name: row[2], kind, self: row[0] === start.s };
}

// The bout's end beat, said in the spotlight at the start of the next
// Lull: the kind, then who took it, "LASTWICK · Wren" ("LASTWICK · You").
export function endBeatText(winner: { name: string; kind: string; self: boolean }): string {
  return `${winner.kind.toUpperCase()} · ${winner.self ? 'Вы' : winner.name}`;
}

// How long the end beat holds the Lull before its card, seconds.
export const END_BEAT_S = 2;

// The wash over a champion out of a One life bout: out until the next
// bout, and where it placed once the server says, "6th of 8".
export function boutOutLine(place: number | undefined, final: boolean): string {
  const next = final ? 'Выбыли из финала' : 'Выбыли до следующего раунда';
  return place ? `${next} · ${ordinal(place)} место из ${BOUT_SEATS}` : next;
}

// The gathering's card: "2 of 8 people · starts in 14 s".
export function gatherLine(people: number, of: number, startsIn: number): string {
  const who = people === 1 ? `1 из ${of} игроков` : `${people} из ${of} игроков`;
  return `${who} · начало через ${Math.max(0, Math.ceil(startsIn))} с`;
}

// What the gathering's card says under its line: bots fill the seats.
export const GATHER_FILL = 'Боты займут свободные места.';
