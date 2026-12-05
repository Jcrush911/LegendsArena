// The touch bar: the handful of orders that only live on keys with no
// finger equivalent (B recall, P shop, Esc menu, Space recenter) as
// buttons on the right screen edge, clear of the minimap in the corner.
// Boot builds it on coarse-pointer devices only. Its buttons are a
// finger's size (MIN_TAP_PX; they were 38 px tall), and it keeps clear of
// a phone's notch and rounded corners (the safe area: index.html asks for
// the whole screen with viewport-fit=cover, so the page has to step in
// from the edges itself). The insets are the match stage's
// (game/match_stage.ts), which trade edges when the stage is turned.

import { MIN_TAP_PX } from '../game/ui_scale';
import { draughtSlot } from '../sim/content/items';
import { draughtLeft } from '../sim/draught';
import type { Unit } from '../sim/unit';
import type { ScreenBox } from './royale_layout';
import { attachTooltip } from './tooltips';

// Where the bar stands, for what keeps clear of it (ui/royale_return.ts):
// its distance in from the screen's edge (past the safe area), the gap
// between its buttons, and on the left, where the bottom-left corner puts it,
// its width and the height of its middle, in percent of the screen's. The
// left bar's buttons stretch to its width, which holds the widest label
// (Recall, Center) at 12 px bold with its padding, drawn 65 px wide.
export const TOUCH_BAR_EDGE_PX = 8;
export const TOUCH_BAR_GAP_PX = 5;
export const TOUCH_BAR_LEFT_W_PX = 93;
export const TOUCH_BAR_LEFT_MID_PCT = 38;
export const TOUCH_BAR_LEFT_INSET_PX = TOUCH_BAR_EDGE_PX;

// The left bar's box on a screen `height` tall with `buttons` buttons, the
// safe area `safeLeft` wide: Menu and Center in a battle royale, Drink too
// while a Sapdraught is carried in a 5v5, Shop and Recall there besides.
export function touchBarLeftBox(height: number, buttons: number, safeLeft = 0): ScreenBox {
  const tall = MIN_TAP_PX;
  const width = buttons * MIN_TAP_PX + Math.max(0, buttons - 1) * TOUCH_BAR_GAP_PX;
  const left = safeLeft + TOUCH_BAR_LEFT_INSET_PX;
  const bottom = height - TOUCH_BAR_EDGE_PX;
  const top = (height * TOUCH_BAR_LEFT_MID_PCT) / 100 - tall / 2;
  return { left, top, right: left + width, bottom: top + tall };
}

// The recall and the shop are absent in a battle royale (ADR 0031), and
// so are their buttons. Drink shows only while a Sapdraught is carried,
// greyed while one is being drunk.
export interface TouchBarActions {
  onRecall?(): void;
  onToggleShop?(): void;
  onDrink?(): void;
  onToggleMenu(): void;
  onRecenterCamera(): void;
}

export const TOUCH_BAR_CSS = `
.touchbar {
  position: absolute;
  right: calc(${TOUCH_BAR_EDGE_PX}px + var(--safe-right, env(safe-area-inset-right, 0px)));
  top: 40%; transform: translateY(-50%);
  display: flex; flex-direction: column; gap: ${TOUCH_BAR_GAP_PX}px; z-index: 30;
}
.touchbar-btn {
  width: ${MIN_TAP_PX}px; min-width: ${MIN_TAP_PX}px; height: ${MIN_TAP_PX}px; min-height: ${MIN_TAP_PX}px; padding: 0;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%; border: 1px solid rgba(184, 155, 62, 0.78);
  background: linear-gradient(180deg, rgba(49, 59, 29, 0.96), rgba(14, 22, 10, 0.96));
  color: #f0dfae; box-shadow: inset 0 1px 0 rgba(255, 243, 207, 0.16), 0 3px 9px rgba(0,0,0,0.55);
  font: 800 11px system-ui, sans-serif; letter-spacing: 0.01em;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
.touchbar-btn:active { background: linear-gradient(180deg, #7a6428, #3a3010); border-color: #f0d477; transform: scale(0.97); }
/* With the thumb controls the right edge belongs to the casting thumb. Its
   width is set, so what keeps clear of it knows where it ends. */
.touchbar.left {
  right: auto; left: calc(${TOUCH_BAR_LEFT_INSET_PX}px + var(--safe-left, env(safe-area-inset-left, 0px)));
  top: ${TOUCH_BAR_LEFT_MID_PCT}%; bottom: auto;
  transform: translateY(-50%); width: ${TOUCH_BAR_LEFT_W_PX}px; flex-direction: row; gap: ${TOUCH_BAR_GAP_PX}px;
}
/* On the right, Drink sits beside the bottom button so the column keeps its
   height between the score box and the minimap; on the left the column has
   the room, and beside it is the stick's. */
.touchbar-btn.drink { position: absolute; bottom: 0; right: calc(100% + 8px); }
.touchbar.left .touchbar-btn.drink { position: static; }
.touchbar-btn svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.touchbar-btn.drink svg { width: 20px; height: 20px; }
.touchbar-btn.drink.busy { opacity: 0.45; filter: grayscale(1); }
`;

// The Drink button's look for the champion: hidden with no Sapdraught
// carried (or dead), greyed while a draught still runs, else ready.
export type DrinkButton = 'hidden' | 'busy' | 'ready';

export function drinkButton(me: Unit | undefined, time: number): DrinkButton {
  if (!me || me.dead || draughtSlot(me.items) === -1) return 'hidden';
  return draughtLeft(me, time) > 0 ? 'busy' : 'ready';
}

export interface TouchBar {
  // Shows the Drink button as `drinkButton` says; the match calls it every tick.
  setDrink(look: DrinkButton): void;
  // Removes the bar and its stylesheet, like the HUD's teardown.
  dispose(): void;
}

export function buildTouchBar(
  container: HTMLElement,
  actions: TouchBarActions,
  opts: { side?: 'left' | 'right' } = {},
): TouchBar {
  const style = document.createElement('style');
  style.textContent = TOUCH_BAR_CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = opts.side === 'left' ? 'touchbar left' : 'touchbar';
  const icons: Record<string, string> = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    shop: '<path d="M3 4h2l2.2 11.5a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',
    recall: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    center: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
    potion: '<path d="M9 3h6M10 3v5l-4.5 7.2A4.5 4.5 0 0 0 9.3 22h5.4a4.5 4.5 0 0 0 3.8-6.8L14 8V3"/><path d="M8 15h8"/>',
  };
  const add = (key: string, label: string, lines: readonly string[], onTap: () => void): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.className = 'touchbar-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[key] + '</svg>';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    let longPressRead = false;
    attachTooltip(btn, () => lines, () => { longPressRead = true; });
    btn.addEventListener('pointercancel', () => { longPressRead = false; });
    btn.addEventListener('click', () => {
      if (longPressRead) { longPressRead = false; return; }
      onTap();
    });
    root.appendChild(btn);
    return btn;
  };
  add('menu', 'Меню', ['Меню игры', 'Настройки, продолжение матча и выход из игры.'], actions.onToggleMenu);
  if (actions.onToggleShop) add('shop', 'Магазин', ['Магазин предметов', 'Открыть или закрыть магазин и купить снаряжение за золото.'], actions.onToggleShop);
  if (actions.onRecall) add('recall', 'Возврат', ['Возврат на базу', 'Зажмите позицию и дождитесь завершения возврата. Получите лечение и доступ к покупке предметов.'], actions.onRecall);
  add('center', 'Центр камеры', ['Вернуть камеру к герою', 'Переместить камеру обратно к вашему герою.'], actions.onRecenterCamera);
  const drink = actions.onDrink ? add('potion', 'Зелье', ['Выпить зелье', 'Использовать зелье из инвентаря. Эффект и оставшееся время можно посмотреть, удерживая предмет в инвентаре.'], actions.onDrink) : null;
  if (drink) {
    drink.classList.add('drink');
    drink.style.display = 'none';
  }
  let drinkLook: DrinkButton = 'hidden';
  container.appendChild(root);
  return {
    setDrink(look) {
      if (!drink || look === drinkLook) return;
      drinkLook = look;
      drink.style.display = look === 'hidden' ? 'none' : '';
      drink.classList.toggle('busy', look === 'busy');
    },
    dispose() {
      root.remove();
      style.remove();
    },
  };
}
