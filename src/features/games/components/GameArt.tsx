import { useEffect, useState, type ComponentType } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { brand } from '@dyce/ui';
import { gameEntryLazy } from '../registry/lazy';
import type { ArtProps } from '../registry/types';

/**
 * The picture for a game: the tile in the drawer, the top of a card in a chat. The picture itself comes from
 * the game's registry entry (`Art`); a game without one yet, or one still loading, gets a plain felt panel.
 * (Video thumbnails come with the catalogue.) Nothing here changes when a game is added.
 *
 * The registry is loaded after the screen has drawn (a tick later, once per tile), never while it is being drawn:
 * it pulls in every game board, and the screen has to be on show whatever that costs.
 */
export function GameArt({
  slug,
  style,
  compact,
  dice,
}: {
  slug: string;
  style?: StyleProp<ViewStyle>;
  /** The smaller layout used on chat cards. */
  compact?: boolean;
  /** A size hint in points for the main shape, to fit a very small frame. */
  dice?: number;
}) {
  const [Art, setArt] = useState<ComponentType<ArtProps> | null>(null);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      const found = gameEntryLazy(slug)?.Art ?? null;
      if (alive) setArt(() => found);
    }, 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [slug]);

  if (Art) return <Art style={style} compact={compact} dice={dice} />;
  return <View aria-hidden style={[styles.felt, style]} />;
}

const styles = StyleSheet.create({
  felt: {
    backgroundColor: brand.felt.fill,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
