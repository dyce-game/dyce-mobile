import type * as Registry from './index';
import type { GameSlug } from './rules';
import type { AnyGameEntry } from './types';

/**
 * The registry entry for a slug, loaded on first use.
 *
 * `registry/index.ts` imports every game board, and through them the 3D engine (three.js, React Three Fiber,
 * expo-gl) and every renderer. A chat thread only needs it to draw the picture on a game card, so importing it at
 * the top of the thread's files made opening ANY conversation load all of it up front, and a failure in any
 * game's module (native-only: web uses other files) left the whole thread blank. Here it is required when a card
 * is drawn, and a failure means the card shows a plain panel instead of the whole screen failing.
 */
let failed = false;

/** `comingSoonSlugs()` of the registry (dev builds only); empty if the registry cannot load. */
export function comingSoonSlugsLazy(): GameSlug[] {
  if (failed) return [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./index') as typeof Registry).comingSoonSlugs();
  } catch (err) {
    failed = true;
    console.error('game registry failed to load', err);
    return [];
  }
}

export function gameEntryLazy(slug: string): AnyGameEntry | null {
  if (failed) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const registry = require('./index') as typeof Registry;
    return registry.gameEntry(slug);
  } catch (err) {
    failed = true; // one report, not one per card per render
    console.error('game registry failed to load; game cards show a plain panel', err);
    return null;
  }
}
