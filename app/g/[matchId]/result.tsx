import { useLocalSearchParams } from 'expo-router';
import { loadScreen } from '@/components/lazy-screen';

// Loaded on first draw, with a readable error if the game code cannot load (src/components/lazy-screen.tsx).
const GameResultScreen = loadScreen<{ matchId: string }>(
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  () => require('@/features/games/screens/GameResultScreen').GameResultScreen,
);

export default function GameResultRoute() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  return <GameResultScreen matchId={matchId} />;
}
