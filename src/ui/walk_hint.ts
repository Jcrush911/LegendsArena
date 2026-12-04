// A short first-use hint for arrow-key movement. Until the player has given
// WALK_KNOWN_CLICKS click orders, a movement key explains both click-to-move
// and held-key movement. The hint repeats only a few times per match.

export const WALK_KEYS: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
// Seconds between two hints, and how many a match shows.
export const WALK_HINT_GAP_S = 8;
export const WALK_HINT_TIMES = 3;
// How many click orders show the player walks by clicking, ending the hint.
export const WALK_KNOWN_CLICKS = 5;
// How long the line stays up, in ms: longer than a plain toast.
export const WALK_HINT_HOLD_MS = 4200;

export function walkHintLine(leftClickMoves: boolean): string {
  const click = leftClickMoves ? 'Левой кнопкой щёлкните' : 'Правой кнопкой щёлкните';
  return (
    `${click} по земле или удерживайте клавиши со стрелками, чтобы двигаться. ` +
    'Q/W/E/R — использовать умения; Shift+Q/W/E/R — улучшить их.'
  );
}

export class WalkHint {
  private clicks = 0;
  private shown = 0;
  private lastAt = Number.NEGATIVE_INFINITY;

  // A click order given: enough of them, and the player knows how to walk.
  clickOrdered(): void {
    this.clicks += 1;
  }

  // A key pressed at `now` (seconds): whether the hint shows for it.
  key(lower: string, now: number): boolean {
    if (this.clicks >= WALK_KNOWN_CLICKS || !WALK_KEYS.has(lower)) return false;
    if (this.shown >= WALK_HINT_TIMES || now - this.lastAt < WALK_HINT_GAP_S) return false;
    this.shown += 1;
    this.lastAt = now;
    return true;
  }
}
