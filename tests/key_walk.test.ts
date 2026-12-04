import { describe, expect, it } from 'vitest';
import {
  isWalkKey,
  KEY_WALK_LEAD_PX,
  KEY_WALK_REPEAT_S,
  KeyWalk,
  keyWalkAim,
} from '../src/game/key_walk';

describe('walking with WASD and the arrow keys', () => {
  it('both keyboard layouts walk without overlapping the ability keys', () => {
    expect(isWalkKey('ArrowUp')).toBe(true);
    expect(isWalkKey('ArrowLeft')).toBe(true);
    for (const k of ['w', 'a', 's', 'd']) expect(isWalkKey(k)).toBe(true);
    for (const k of ['q', 'e', 'r', 't', ' ']) expect(isWalkKey(k)).toBe(false);
    expect(isWalkKey('W')).toBe(true);
  });

  it('a press walks at once, repeats while held, and stops once let go', () => {
    const k = new KeyWalk();
    expect(k.step(0)).toBeNull();
    k.press('ArrowUp');
    expect(k.step(1)).toEqual({ kind: 'walk', dir: { x: 0, y: -1 } });
    expect(k.step(1 + KEY_WALK_REPEAT_S / 2)).toBeNull();
    expect(k.step(1 + KEY_WALK_REPEAT_S)).toEqual({ kind: 'walk', dir: { x: 0, y: -1 } });
    k.release('ArrowUp');
    expect(k.step(2)).toEqual({ kind: 'stop' });
    expect(k.step(3)).toBeNull();
  });

  it('a second movement key turns the walk at once, on the diagonal', () => {
    const k = new KeyWalk();
    k.press('ArrowUp');
    k.step(1);
    k.press('ArrowRight');
    const s = k.step(1.01);
    expect(s?.kind).toBe('walk');
    if (s?.kind !== 'walk') return;
    expect(s.dir.x).toBeCloseTo(Math.SQRT1_2);
    expect(s.dir.y).toBeCloseTo(-Math.SQRT1_2);
  });

  it('opposite movement keys cancel into a stop; a lost keyboard releases them all', () => {
    const k = new KeyWalk();
    k.press('ArrowLeft');
    k.step(0);
    k.press('ArrowRight');
    expect(k.step(0.01)).toEqual({ kind: 'stop' });
    k.release('ArrowRight');
    expect(k.step(0.02)?.kind).toBe('walk');
    k.releaseAll();
    expect(k.step(0.03)).toEqual({ kind: 'stop' });
    expect(k.dir()).toBeNull();
  });

  it('aims ahead of the champion on screen, the way the movement keys point', () => {
    expect(keyWalkAim({ x: 400, y: 300 }, { x: 1, y: 0 })).toEqual({
      x: 400 + KEY_WALK_LEAD_PX,
      y: 300,
    });
    expect(keyWalkAim({ x: 400, y: 300 }, { x: 0, y: -1 })).toEqual({
      x: 400,
      y: 300 - KEY_WALK_LEAD_PX,
    });
  });
});
