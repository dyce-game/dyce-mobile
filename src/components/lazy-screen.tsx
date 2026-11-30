import { createElement, type ComponentType } from 'react';
import { useRouter, type Href } from 'expo-router';
import { RouteError } from '@/components/RouteError';

/**
 * A screen loaded when it is first drawn instead of when the app opens its route file, with a failure to load it
 * shown as "Something went wrong" (and the error text in test builds) instead of a blank white page.
 *
 * Why: some screens pull in a lot of code at import time (the game boards and the 3D engine). If any of that
 * fails to load on a phone, the exception happens while the route file is being imported, before any error screen
 * exists, and the result is a blank page with nothing to read. Loading it here puts the failure inside this
 * component, where it can be caught and shown.
 *
 *   const Screen = loadScreen(() => require('@/features/games/screens/GamesSheetScreen').GamesSheetScreen);
 */
export function loadScreen<P extends object>(load: () => ComponentType<P>): ComponentType<P> {
  let loaded: ComponentType<P> | null = null;
  let failure: Error | null = null;

  function LoadedScreen(props: P) {
    const router = useRouter();
    if (!loaded && !failure) {
      try {
        loaded = load();
      } catch (err) {
        failure = err instanceof Error ? err : new Error(String(err));
        console.error('screen failed to load', failure);
      }
    }
    if (loaded) return createElement(loaded, props);
    return (
      <RouteError
        error={failure ?? new Error('Screen did not load')}
        retry={() => {
          failure = null; // load it again on the next draw
          router.replace('/chat' as Href);
        }}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/chat' as Href))}
      />
    );
  }
  return LoadedScreen;
}
