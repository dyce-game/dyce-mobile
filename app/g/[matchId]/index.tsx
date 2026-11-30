import { useLocalSearchParams } from 'expo-router';
import { loadScreen } from '@/components/lazy-screen';

// The game screen pulls in every game board and the 3D engine, so it loads when it is first drawn and a failure
// shows an error screen instead of a blank page (src/components/lazy-screen.tsx).
const GameHostScreen = loadScreen<{ matchId: string }>(
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  () => require('@/features/games/screens/GameHostScreen').GameHostScreen,
);

export default function GameRoute() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  return <GameHostScreen matchId={matchId} />;
}
