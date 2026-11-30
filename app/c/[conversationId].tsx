import { useLocalSearchParams, useRouter, type ErrorBoundaryProps, type Href } from 'expo-router';
import { RouteError } from '@/components/RouteError';
import { ThreadScreen } from '@/features/chat/screens/ThreadScreen';

export default function ThreadRoute() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  return <ThreadScreen conversationId={conversationId} />;
}

/** A conversation that crashes while drawing shows the error and a way back, never a blank page. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const router = useRouter();
  return (
    <RouteError
      error={error}
      retry={retry}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/chat' as Href))}
    />
  );
}
