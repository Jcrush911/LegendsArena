// The Forge is a progression unlock, not a permanently removed section.
export const FORGE_UNLOCK_EMBERS = 20_000;

export function forgeUnlocked(embers: number): boolean {
  return Number.isFinite(embers) && embers >= FORGE_UNLOCK_EMBERS;
}
