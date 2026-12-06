import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NextStep } from '@dyce/shared';
import { Text, TokenButton, useTheme } from '@dyce/ui';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { track } from '@/lib/analytics';
import { authApi, sessionStore } from '@/lib/api';
import { dateOfBirthFrom, EMPTY_DOB, type DobParts } from '@/features/profile/date-of-birth';
import { DateOfBirthField } from '@/features/profile/components/DateOfBirthField';
import { ApiError } from '../api-client';
import { AuthHeader } from '../components/AuthHeader';
import { authErrorMessage } from '../messages';
import { hrefForStep } from '../routes';

/**
 * Onboarding, after the username: the date of birth, optional. Pools (playing with Dyce Cash) are for people who are
 * 18 or older, so the app has to know; asking here means it is not asked again every time a Pool game is sent or
 * accepted. "Skip for now" moves on, and the question then comes up once, at the first Pool game, and never again
 * once there is an answer. The date is kept private and can't be changed later.
 */
export function BirthdateScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [parts, setParts] = useState<DobParts>(EMPTY_DOB);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | undefined>();

  const result = dateOfBirthFrom(parts);
  const problem = touched && !result.ok ? result.message : undefined;

  function advance(next: NextStep) {
    sessionStore.getState().setNextStep(next);
    router.replace(hrefForStep(next) as Href);
  }

  async function save() {
    setTouched(true);
    setServerError(undefined);
    if (!result.ok) return;
    setBusy(true);
    try {
      const res = await authApi.setBirthDate(result.date);
      track({ name: 'signup_completed', step: 'birthdate' });
      advance(res.nextStep);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'age_already_set') {
        // an answer is already on file (an earlier try, or another device): that is the step done
        advance((await authApi.completeStep('birthdate')).nextStep);
      } else {
        setServerError(authErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  async function skip() {
    setBusy(true);
    setServerError(undefined);
    try {
      const res = await authApi.completeStep('birthdate');
      track({ name: 'signup_completed', step: 'birthdate_skipped' });
      advance(res.nextStep);
    } catch (err) {
      setServerError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <KeyboardSafe style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AuthHeader step={3} />
          <Text variant="title" accessibilityRole="header" style={styles.title}>
            When&apos;s your birthday?
          </Text>
          <Text color="sub">
            Pools, where you play with Dyce Cash, are for people 18 and over. Add your date of birth
            now and we won&apos;t ask again. Only you can see it.
          </Text>

          <View style={styles.form}>
            <DateOfBirthField
              value={parts}
              onChange={(next) => {
                setParts(next);
                setServerError(undefined);
              }}
              error={problem ?? serverError}
              onSubmit={() => void save()}
              disabled={busy}
            />
            <Text variant="footnote" color="sub">
              You can skip this. If you do, we&apos;ll ask once, the first time you send or accept a
              Pool game. It can&apos;t be changed later.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TokenButton
            label={busy ? 'Saving…' : 'Continue'}
            tone="ember"
            disabled={busy}
            onPress={() => void save()}
          />
          <TokenButton
            label="Skip for now"
            tone="chip"
            accessibilityLabel="Skip the date of birth for now"
            disabled={busy}
            onPress={() => void skip()}
          />
        </View>
      </KeyboardSafe>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 24, gap: 8 },
  title: { marginTop: 16 },
  form: { marginTop: 20, gap: 16 },
  footer: { paddingHorizontal: 24, paddingBottom: 12, gap: 8 },
});
