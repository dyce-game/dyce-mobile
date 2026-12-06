import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TokenButton, useTheme } from '@dyce/ui';
import { images } from '@/assets';
import { SocialButtons } from '../components/SocialButtons';

/**
 * First screen for signed-out users. "Get started" (a code to your phone), "Get started with Google" and, on iOS,
 * "Get started with Apple" (App Store rule 4.8) make an account; "Log in" opens the login screen, which also has the
 * email way in. Signing up and logging in are the same flow on the server, so a new phone number or email simply
 * creates an account when its code is verified.
 */
export function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [message, setMessage] = useState<string | undefined>();
  const go = () => router.push('/phone' as Href);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.hero, { backgroundColor: colors.brandSoft }]}>
        <Image
          source={images.welcomeHero}
          style={styles.heroImage}
          resizeMode="contain"
          accessibilityLabel="A friendly Dyce player waving"
        />
      </View>

      <View style={styles.copy}>
        <View style={styles.brandRow}>
          <Image
            source={images.logo}
            style={styles.mark}
            resizeMode="contain"
            accessibilityLabel="Dyce logo"
          />
          <Text variant="title">Dyce</Text>
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.headline}>
          Game night lives in your chats.
        </Text>
        <Text color="sub">Send a game like a text. Play anyone, on any phone.</Text>
      </View>

      <View style={styles.actions}>
        <TokenButton label="Get started" onPress={go} />
        <SocialButtons intent="start" onMessage={setMessage} />
        {message ? (
          <Text
            color="accent"
            variant="footnote"
            accessibilityLiveRegion="polite"
            style={styles.note}
          >
            {message}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Log in"
          onPress={() => router.push('/login' as Href)}
          style={styles.login}
        >
          <Text color="sub">
            On Dyce already?{' '}
            <Text color="accent" variant="callout">
              Log in
            </Text>
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20, paddingBottom: 12 },
  hero: {
    marginTop: 16,
    borderRadius: 36,
    height: 340,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  heroImage: { width: '86%', height: '96%' },
  copy: { paddingTop: 28, gap: 10, paddingHorizontal: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 44, height: 44 },
  headline: { lineHeight: 34 },
  actions: { marginTop: 'auto', gap: 8, paddingBottom: 12 },
  login: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  note: { textAlign: 'center' },
});
