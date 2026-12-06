import { useLocalSearchParams } from 'expo-router';
import { AgeGateScreen } from '@/features/games/screens/AgeGateScreen';

export default function AgeRoute() {
  const { matchId } = useLocalSearchParams<{ matchId?: string }>();
  return <AgeGateScreen matchId={matchId} />;
}
