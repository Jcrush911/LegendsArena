import { describe, expect, it } from 'vitest';
import {
  WALK_HINT_GAP_S,
  WALK_HINT_TIMES,
  WALK_KNOWN_CLICKS,
  WalkHint,
  walkHintLine,
} from '../src/ui/walk_hint';

describe('the walk hint', () => {
  it('shows on an arrow-key press before any click order', () => {
    for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) expect(new WalkHint().key(k, 1)).toBe(true);
  });

  it('never shows for the other keys', () => {
    const hint = new WalkHint();
    for (const k of ['q', 'e', 'r', 'f', 'p', 'g', 'b']) expect(hint.key(k, 1)).toBe(false);
  });

  it('never shows once the player walks by clicking', () => {
    const hint = new WalkHint();
    for (let i = 0; i < WALK_KNOWN_CLICKS; i++) hint.clickOrdered();
    expect(hint.key('ArrowUp', 1)).toBe(false);
    expect(hint.key('ArrowDown', 100)).toBe(false);
  });

  it('still shows after a stray click or two, when the keys come back', () => {
    const hint = new WalkHint();
    for (let i = 0; i < WALK_KNOWN_CLICKS - 1; i++) hint.clickOrdered();
    expect(hint.key('ArrowDown', 1)).toBe(true);
    expect(hint.key('ArrowLeft', 1 + WALK_HINT_GAP_S)).toBe(true);
  });

  it('waits its gap between two hints and stops after its count', () => {
    const hint = new WalkHint();
    expect(hint.key('ArrowUp', 0)).toBe(true);
    expect(hint.key('ArrowLeft', 1)).toBe(false);
    expect(hint.key('ArrowDown', WALK_HINT_GAP_S - 0.1)).toBe(false);
    let shown = 1;
    for (let t = WALK_HINT_GAP_S; t < 200; t += WALK_HINT_GAP_S) {
      if (hint.key('ArrowRight', t)) shown += 1;
    }
    expect(shown).toBe(WALK_HINT_TIMES);
  });

  it('clicks between hints end them once they are enough', () => {
    const hint = new WalkHint();
    expect(hint.key('ArrowUp', 0)).toBe(true);
    for (let i = 0; i < WALK_KNOWN_CLICKS; i++) hint.clickOrdered();
    expect(hint.key('ArrowUp', WALK_HINT_GAP_S * 2)).toBe(false);
  });

  it('names the click the player walks with', () => {
    expect(walkHintLine(true)).toMatch(/^Левой кнопкой щёлкните по земле или удерживайте клавиши со стрелками/);
    expect(walkHintLine(false)).toMatch(/^Правой кнопкой щёлкните по земле или удерживайте клавиши со стрелками/);
  });
});
