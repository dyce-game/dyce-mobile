import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useRouter, type Href } from 'expo-router';
import { Icon, Text, brand, useTheme } from '@dyce/ui';
import { useMeQuery } from '@/features/avatar/use-avatar';
import { UserAvatar } from '@/features/avatar/UserAvatar';
import { useUnreadCount } from '@/features/notifications/use-notifications';

/**
 * Tab title row. Profile avatar top-left (ember ring), optional "+" top-right (Chat and Spaces only).
 * Real avatars arrive with the avatar engine in Phase 1; this shows a placeholder initial.
 *
 * The avatar opens your profile (Friends, Edit profile and Settings are reached from there) and shows how many
 * friend requests are waiting.
 */
export function TabHeader({
  title,
  onPlus,
  right,
  compact,
}: {
  title: string;
  onPlus?: () => void;
  right?: ReactNode;
  /** The Wallet design uses a slightly smaller, lighter title (34 / 700) than Chat and Spaces (38 / 800). */
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const waiting = useUnreadCount();
  const mine = useMeQuery().data?.profile;
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            waiting > 0
              ? `My profile, ${waiting} unread ${waiting === 1 ? 'notification' : 'notifications'}`
              : 'My profile'
          }
          onPress={() => router.push('/profile' as Href)}
          style={[styles.ring, { backgroundColor: brand.ember.fill }]}
        >
          <View style={[styles.gap, { backgroundColor: colors.bg }]}>
            <UserAvatar
              avatar={mine?.avatar}
              name={mine?.displayName || mine?.username || 'You'}
              size={38}
            />
          </View>
          <PingBadge count={waiting} />
        </Pressable>
        {right ??
          (onPlus ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`New in ${title}`}
              onPress={onPlus}
              style={[
                styles.plus,
                {
                  backgroundColor: brand.ember.fill,
                  boxShadow: `0px 3px 0px ${brand.ember.edge}, 0px 8px 18px rgba(201,62,28,0.32)`,
                },
              ]}
            >
              <Icon name="plus" size={22} color={brand.ember.text} />
            </Pressable>
          ) : null)}
      </View>
      <Text
        variant="display"
        accessibilityRole="header"
        style={compact ? styles.compactTitle : undefined}
      >
        {title}
      </Text>
    </View>
  );
}

/**
 * The unread-notification count on the profile avatar. A new notification drops a ping: a ring that spreads out
 * from the badge once, and the count stays. It also pings when the app opens with something waiting. The ping is
 * skipped for people who turned animations off; the count is always there, and the avatar's label says it too.
 */
function PingBadge({ count }: { count: number }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const spread = useSharedValue(0);
  const last = useRef(0);

  useEffect(() => {
    if (count > last.current && !reduceMotion) {
      spread.value = 0;
      spread.value = withTiming(1, { duration: 900 });
    }
    last.current = count;
  }, [count, reduceMotion, spread]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - spread.value),
    transform: [{ scale: 1 + spread.value * 1.8 }],
  }));

  if (count <= 0) return null;
  return (
    <View style={styles.badgeSlot} pointerEvents="none" aria-hidden>
      <Animated.View style={[styles.ping, { backgroundColor: brand.ember.fill }, ring]} />
      <View style={[styles.badge, { backgroundColor: brand.ember.fill, borderColor: colors.bg }]}>
        <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactTitle: { fontSize: 34, letterSpacing: -0.6, fontFamily: 'BricolageGrotesque_700Bold' },
  wrap: { gap: 10 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  // The profile avatar sits in a 2pt page-coloured gap inside a 2pt ember ring (the design's double ring).
  ring: { width: 46, height: 46, borderRadius: 23, padding: 2 },
  gap: { flex: 1, borderRadius: 21, padding: 2 },
  // Sits on the avatar's top-right corner, over the ring.
  badgeSlot: {
    position: 'absolute',
    top: -6,
    right: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ping: { position: 'absolute', width: 22, height: 22, borderRadius: 11 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontFamily: 'Figtree_800ExtraBold' },
  plus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
});
