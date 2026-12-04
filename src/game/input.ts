// Local input, kept dumb: it reports ground points and key presses; the
// entry point decides what they mean. PC: arrows move, Q/W/E/R cast the four
// abilities, Shift+Q/W/E/R upgrades them, A recall, S drinks the first potion,
// D/F use sigils, V attack-move, C stop, P shop, G ping, 1-6 use consumables, Tab scoreboard,
// Enter chat, Space centers the camera, Escape opens the menu.

import type { Renderer } from '../render/renderer';
import type { AbilityKey, Vec2 } from '../sim/types';
import { cardOfKey } from '../ui/royale_grafts';
import { heldFromBrowser } from './browser_keys';
import { isWalkKey } from './key_walk';
import { pointOnStage } from './match_stage';
import { menuKey } from './menu_keys';
import type { SlotPress } from './thumb_cast';

export interface InputHandlers {
  onRightClick(p: Vec2, screenX: number, screenY: number): void;
  // Left-click selects a unit (target frame) or clears the selection.
  onLeftClick(screenX: number, screenY: number): void;
  onHover(screenX: number, screenY: number): void;
  // Keyboard casts commit immediately at the current cursor point on keydown.
  // Touch and HUD slots retain their own two-step aiming gestures.
  onCast(key: AbilityKey, aim: Vec2): void;
  onAimEnd(key: AbilityKey, aim: Vec2 | null): void;
  onLevelAbility(key: AbilityKey): void;
  onCastSigil(slot: number, aim: Vec2): void;
  onStop(): void;
  onAttackMove(aim: Vec2): void;
  onRecall(): void;
  onRecenterCamera(): void;
  onToggleShop(): void;
  onToggleScoreboard(): void;
  onToggleMenu(): void;
  onOpenChat(): void;
  onPing(aim: Vec2): void;
  // A battle royale's Graft card by its key, 1 to 3 as 0 to 2: true when an
  // offer was open to take it.
  onPickCard?(card: number): boolean;
  // The keys 1 to 6 drink from that bag slot, as 0 to 5 (a Sapdraught).
  onDrinkSlot?(slot: number): void;
  // The left thumb's stick (thumb_stick.ts): a world direction, unit
  // length, every frame while the thumb steers; null when it rests or
  // lifts. The handler turns it into the sim's move orders.
  onThumbMove(dir: Vec2 | null): void;
  // The right thumb on a slot (thumb_cast.ts). While it slides, the aim:
  // a world direction and how far along the range, 0..1, or null once
  // back in the dead zone. Then the press ends as a quick tap, an aimed
  // cast, or a cancel. A sigil carries its slide with the press, since it
  // has no preview to follow it. The attack button asks for the nearest
  // enemy.
  onThumbAim(key: AbilityKey, dir: Vec2 | null, k: number): void;
  onThumbCast(key: AbilityKey, press: SlotPress): void;
  onThumbSigil(slot: number, press: SlotPress, dir: Vec2 | null, k: number): void;
  onThumbAttack(): void;
  isTyping(): boolean;
  // The pause menu is up: the keyboard is the menu's (menu_keys.ts).
  isMenuOpen(): boolean;
  // Any non-movement game key without a modifier, lowered, before its action.
  onKey?(lower: string): void;
  // A movement key held or released (game/key_walk.ts); null: the window
  // lost the keyboard and every movement key is released.
  onWalkKey?(key: string | null, down: boolean): void;
}

const ABILITY_KEYS: Readonly<Record<string, AbilityKey>> = {
  q: 'Q',
  w: 'W',
  e: 'E',
  r: 'R',
};

const SIGIL_KEYS: Readonly<Record<string, number>> = { d: 0, f: 1 };

// Use physical key positions, not KeyboardEvent.key: on a Russian or other
// non-Latin keyboard layout, KeyQ still means the physical Q key while
// event.key becomes a Cyrillic character and the game controls stop matching.
function gameKey(e: KeyboardEvent): string {
  // Synthetic events and older embedded browsers may omit code. Prefer
  // physical positions when available, but safely fall back to event.key.
  const code = e.code ?? '';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3).toLowerCase();
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  switch (code) {
    case 'Space': return ' ';
    case 'Escape': return 'Escape';
    case 'Enter': return 'Enter';
    case 'Tab': return 'Tab';
    case 'ArrowUp': return 'ArrowUp';
    case 'ArrowDown': return 'ArrowDown';
    case 'ArrowLeft': return 'ArrowLeft';
    case 'ArrowRight': return 'ArrowRight';
    case 'AltLeft':
    case 'AltRight': return 'Alt';
    default: return e.key;
  }
}

// Returns a teardown that detaches every listener, so a match can end
// without leaving dead handlers on the window (the menu comes back on the
// same page now; there is no reload to sweep them away).
export function setupInput(renderer: Renderer, handlers: InputHandlers): () => void {
  const el = renderer.domElement;
  const rect = el.getBoundingClientRect();
  const center = pointOnStage(el, rect.left + rect.width / 2, rect.top + rect.height / 2);
  let mouseX = center.x;
  let mouseY = center.y;

  // Touch pointers are not this module's: game/touch.ts gives them their
  // own tap and drag semantics, and a finger has no hover. The screen
  // points handed on are the match stage's (game/match_stage.ts), the
  // page's own unless the stage is turned for a phone held upright.
  const onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const p = pointOnStage(el, e.clientX, e.clientY);
    mouseX = p.x;
    mouseY = p.y;
    handlers.onHover(p.x, p.y);
  };
  el.addEventListener('pointermove', onPointerMove);

  const onContextMenu = (e: Event): void => e.preventDefault();
  el.addEventListener('contextmenu', onContextMenu);

  const onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const at = pointOnStage(el, e.clientX, e.clientY);
    mouseX = at.x;
    mouseY = at.y;
    if (e.button === 0) {
      handlers.onLeftClick(at.x, at.y);
      return;
    }
    if (e.button !== 2) return;
    const p = renderer.groundPointAt(at.x, at.y);
    if (p) handlers.onRightClick(p, at.x, at.y);
  };
  el.addEventListener('pointerdown', onPointerDown);

  const onKeyDown = (e: KeyboardEvent): void => {
    if (handlers.isTyping()) return;
    const key = gameKey(e);
    // Firefox's menu bar and Quick Find stay shut (browser_keys.ts).
    if (heldFromBrowser(key)) e.preventDefault();
    if (handlers.isMenuOpen()) {
      if (menuKey(key) === 'close') handlers.onToggleMenu();
      return;
    }
    if (key === 'Tab') {
      e.preventDefault();
      if (!e.repeat) handlers.onToggleScoreboard();
      return;
    }
    if (key === 'Escape') {
      handlers.onToggleMenu();
      return;
    }
    if (key === 'Enter') {
      handlers.onOpenChat();
      return;
    }
    if (key === ' ') {
      handlers.onRecenterCamera();
      return;
    }
    if (isWalkKey(key)) {
      e.preventDefault();
      if (!e.repeat) {
        handlers.onKey?.(key.toLowerCase());
        handlers.onWalkKey?.(key, true);
      }
      return;
    }
    if (e.repeat) return;
    const card = cardOfKey(key);
    if (card !== null && handlers.onPickCard?.(card)) {
      e.preventDefault();
      return;
    }
    if (!e.altKey && key >= '1' && key <= '6') {
      handlers.onDrinkSlot?.(Number(key) - 1);
      return;
    }
    const aim = (): Vec2 | null => renderer.groundPointAt(mouseX, mouseY);
    const lower = key.toLowerCase();
    if (!e.altKey) handlers.onKey?.(lower);
    // Shift (or the legacy Alt modifier) + Q/E/R/T spends a skill point.
    if (e.shiftKey || e.altKey) {
      const levelKey = ABILITY_KEYS[lower];
      if (levelKey) {
        e.preventDefault();
        handlers.onLevelAbility(levelKey);
        return;
      }
    }
    if (lower === 'p') {
      handlers.onToggleShop();
      return;
    }
    if (lower === 'a') {
      handlers.onRecall();
      return;
    }
    if (lower === 'v') {
      const p = aim();
      if (p) handlers.onAttackMove(p);
      return;
    }
    if (lower === 'g') {
      const p = aim();
      if (p) handlers.onPing(p);
      return;
    }
    if (lower === 'c') {
      handlers.onStop();
      return;
    }
    if (lower === 's') {
      handlers.onDrinkSlot?.(0);
      return;
    }
    const sigilSlot = SIGIL_KEYS[lower];
    if (sigilSlot !== undefined) {
      const p = aim();
      if (p) handlers.onCastSigil(sigilSlot, p);
      return;
    }
    const abilityKey = ABILITY_KEYS[lower];
    if (!abilityKey) return;
    const p = aim();
    if (p) {
      // Keyboard casts commit on key-down at the current cursor point;
      // they do not depend on receiving a later key-up event.
      handlers.onCast(abilityKey, p);
      handlers.onAimEnd(abilityKey, p);
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const onKeyUp = (e: KeyboardEvent): void => {
    const key = gameKey(e);
    // A movement key let go is let go, whatever opened meanwhile.
    if (isWalkKey(key)) handlers.onWalkKey?.(key, false);
    if (handlers.isTyping()) return;
    if (heldFromBrowser(key)) e.preventDefault();
  };
  window.addEventListener('keyup', onKeyUp, true);
  const onBlur = (): void => handlers.onWalkKey?.(null, false);
  window.addEventListener('blur', onBlur);

  return () => {
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('contextmenu', onContextMenu);
    el.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('blur', onBlur);
  };
}
