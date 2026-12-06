import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, Text, TokenButton, useTheme } from '@dyce/ui';
import { images } from '@/assets';
import { SocialButtons } from '../components/SocialButtons';
import { useAuthMethods } from '../use-auth-methods';

/**
 * "Log in" from the welcome screen. The ways back in: a code to your phone, a code to your email (when the server has
 * email sign-in on), Google, and on iOS Apple. Phone and email are the same flow as signing up: a number or address
 * that isn't on Dyce yet simply starts an account once its code is confirmed.
 */
export function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const methods = useAuthMethods();
  const [message, setMessage] = useState<string | undefined>();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.back}
        >
          <Icon name="back" color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: colors.brandSoft }]}>
          <Image
            source={images.loginMascot}
            style={styles.heroImage}
            resizeMode="contain"
            accessibilityLabel="Amaka, a Dyce player, dancing"
          />
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          Welcome back
        </Text>
        <Text color="sub">Pick how you want to log in. No passwords, ever.</Text>

        <View style={styles.actions}>
          <TokenButton
            label="Log in with phone"
            icon="chat"
            onPress={() => router.push('/phone' as Href)}
          />
          {methods.email ? (
            <TokenButton
              label="Log in with email"
              tone="chip"
              onPress={() => router.push('/email?mode=login' as Href)}
            />
          ) : null}
          <SocialButtons intent="continue" onMessage={setMessage} />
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
  top: { height: 44, justifyContent: 'center' },
  back: { minWidth: 44, height: 44, justifyContent: 'center' },
  content: { paddingBottom: 16 },
  hero: {
    marginTop: 4,
    borderRadius: 36,
    height: 280,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  heroImage: { width: '80%', height: '96%' },
  title: { marginTop: 24, marginBottom: 6 },
  actions: { marginTop: 24, gap: 8 },
  note: { textAlign: 'center' },
});
