import { StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Text } from '@dyce/ui';
import { ModalFrame } from '@/components/ModalFrame';
import { ApiError } from '@/features/auth/api-client';
import { authErrorMessage } from '@/features/auth/messages';
import { poolIssueOf } from '../pool-logic';
import { useAcceptMatch } from '../use-games';
import { AgeGatePanel } from '../components/AgeGatePanel';

/**
 * The date of birth, asked when someone accepts a Pool invite and has not given it yet (they skipped it in onboarding).
 * Once it is saved the invite is accepted, which is what they were doing; a "no" (under 18) leaves the invite as it
 * was. It is never shown again once the date exists: the card only opens it while the age is unanswered.
 */
export function AgeGateScreen({ matchId }: { matchId?: string }) {
  const router = useRouter();
  const accept = useAcceptMatch();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/chat' as Href));

  function carryOn() {
    if (!matchId) return close();
    accept.mutate(matchId, {
      onSuccess: () => router.replace(`/g/${matchId}` as Href),
      onError: (err) => {
        const kind = err instanceof ApiError ? poolIssueOf(err.code) : null;
        if (kind) router.replace(`/games/issue?matchId=${matchId}&kind=${kind}` as Href);
      },
    });
  }

  return (
    <ModalFrame label="Date of birth" onClose={close}>
      <AgeGatePanel onAdult={carryOn} onFree={close} />
      {accept.isError && !(accept.error instanceof ApiError && poolIssueOf(accept.error.code)) ? (
        <Text color="accent" accessibilityLiveRegion="polite" style={styles.error}>
          {authErrorMessage(accept.error)}
        </Text>
      ) : null}
    </ModalFrame>
  );
}

const styles = StyleSheet.create({ error: { textAlign: 'center' } });
