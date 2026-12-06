import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TokenButton, useTheme } from '@dyce/ui';
import { authErrorMessage } from '@/features/auth/messages';
import { DateOfBirthField } from '@/features/profile/components/DateOfBirthField';
import { dateOfBirthFrom, EMPTY_DOB, type DobParts } from '@/features/profile/date-of-birth';
import { useAgeGate } from '../use-games';

/**
 * The age gate (design: AgeGate): the date of birth, asked once. Onboarding asks it first (and can be skipped); this
 * shows only for someone who skipped, the first time they send or accept a Pool game, and never again once the date
 * exists (the callers show it only while the age is unanswered). Free games are open from 13; Pool is 18+. The answer
 * can't be changed later, and a "no" just means Pool stays hidden.
 */
export function AgeGatePanel({
  onAdult,
  onFree,
}: {
  /** They are 18 or older: carry on to Pool. */
  onAdult: () => void;
  /** They chose to play free instead (or are under 18). */
  onFree: () => void;
}) {
  const { colors } = useTheme();
  const [parts, setParts] = useState<DobParts>(EMPTY_DOB);
  const [touched, setTouched] = useState(false);
  const gate = useAgeGate();
  const result = dateOfBirthFrom(parts);
  const problem = touched && !result.ok ? result.message : undefined;

  function submit() {
    setTouched(true);
    if (!result.ok) return;
    gate.mutate(result.date, { onSuccess: (r) => (r.isAdult ? onAdult() : undefined) });
  }

  if (gate.data && !gate.data.isAdult) {
    return (
      <View style={styles.root} accessibilityLiveRegion="polite">
        <View style={[styles.badge, { backgroundColor: colors.brandSoft }]}>
          <Text variant="headline" color="accent">
            18+
          </Text>
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          Pools aren’t available yet
        </Text>
        <Text color="sub" style={styles.center}>
          Pools are for people who are 18 or older. Free games, spaces, XP and badges are all open
          to you.
        </Text>
        <TokenButton label="Play free" tone="felt" onPress={onFree} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.badge, { backgroundColor: colors.brandSoft }]}>
        <Text variant="headline" color="accent">
          18+
        </Text>
      </View>
      <Text variant="title" accessibilityRole="header" style={styles.center}>
        Pools are for adults
      </Text>
      <Text color="sub" style={styles.center}>
        Free games are open to everyone 13 and up. Staking Dyce Cash in pools is 18+. Add your date
        of birth; we ask once and keep it private.
      </Text>

      <DateOfBirthField
        value={parts}
        onChange={setParts}
        onSubmit={submit}
        disabled={gate.isPending}
        error={problem ?? (gate.isError ? authErrorMessage(gate.error) : undefined)}
      />

      <View style={[styles.note, { backgroundColor: colors.bg2 }]}>
        <Text variant="footnote" color="sub">
          <Text variant="footnote">13–17 </Text>Free games, spaces, XP and badges. Pools hidden.
        </Text>
        <Text variant="footnote" color="sub">
          <Text variant="footnote">18+ </Text>Everything, with a daily pool limit you control.
        </Text>
      </View>

      <TokenButton
        label={gate.isPending ? 'Checking…' : 'Continue'}
        tone="ember"
        disabled={gate.isPending}
        onPress={submit}
      />
      <TokenButton label="Just play free" tone="chip" onPress={onFree} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  note: { borderRadius: 16, padding: 14, gap: 6 },
});
