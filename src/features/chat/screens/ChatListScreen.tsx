import { useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, PanResponder, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useRouter, type Href } from 'expo-router';
import type { ConversationFilter } from '@dyce/shared';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FilterTabs, Icon, Text, brand, useTheme } from '@dyce/ui';
import { Glow } from '@/components/Glow';
import { authErrorMessage } from '@/features/auth/messages';
import { useSession } from '@/features/auth/use-session';
import { TabHeader } from '@/features/shell/TabHeader';
import { CHAT_TABS, claimsSwipe, swipeTab, type ChatTab } from '../chat-logic';
import { ConversationRow } from '../components/ConversationRow';
import { RequestCard } from '../components/RequestCard';
import { useAcceptConversation, useConversationsQuery, useDeclineConversation } from '../use-chat';

/**
 * The Chat tab (design: Chats, Requests, EmptyChats). Five filters. All and Friends list your conversations,
 * newest first (groups and the bots you have talked to are in All too); Friends is people only; Groups and
 * Bots are their own lists; Requests holds messages from people you don't know yet (nothing from a stranger
 * is ever in All). Requests the spam filter put aside sit behind "N filtered as spam · view" at the bottom of
 * Requests: nothing is deleted, they are one tap away and can be accepted or declined like any other.
 * "N playing", "Live now" and the online dots need presence, which doesn't exist yet, so they are left out
 * rather than invented.
 */
export function ChatListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const myId = useSession((s) => s.userId);
  const [tab, setTab] = useState<ChatTab>('all');
  const [showFiltered, setShowFiltered] = useState(false);
  const inFiltered = tab === 'requests' && showFiltered;
  const filter: ConversationFilter = inFiltered ? 'filtered' : tab;
  const query = useConversationsQuery(filter);
  const accept = useAcceptConversation();
  const decline = useDeclineConversation();

  const rows = query.data?.conversations ?? [];
  const requestCount = query.data?.requestCount ?? 0;
  const filteredCount = query.data?.filteredCount ?? 0;
  const tabs = CHAT_TABS.map((t) => ({
    ...t,
    count: t.key === 'requests' ? requestCount : 0,
  }));

  const open = (id: string) => router.push(`/c/${id}` as Href);
  const newChat = () => router.push('/c/new' as Href);
  const newGroup = () => router.push('/new-group' as Href);

  const reduceMotion = useReducedMotion();
  const slide = useSharedValue(0);
  const fade = useSharedValue(1);
  const listStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: slide.value }],
  }));

  /** `from` is the side the new list comes in from (+1 right, -1 left) when it was reached by swiping. */
  const selectTab = (next: ChatTab, from = 0) => {
    setShowFiltered(false);
    setTab(next);
    if (from !== 0 && !reduceMotion) {
      slide.value = from * 36;
      fade.value = 0.35;
      slide.value = withTiming(0, { duration: 200 });
      fade.value = withTiming(1, { duration: 200 });
    }
  };

  // Swiping the list sideways moves between the filters: to the left for the next one (All, Friends, Groups,
  // Requests, Bots), to the right for the one before. Only a clearly sideways touch is taken, so the list still
  // scrolls up and down and rows still open on a tap. The handlers are made once, so they read the current filter
  // from a ref.
  const current = useRef<ChatTab>(tab);
  current.current = tab;
  const selectRef = useRef(selectTab);
  selectRef.current = selectTab;
  const swipe = useMemo(
    () =>
      PanResponder.create({
        // The capture phase, so this sees a sideways move before the list's own scroll view does (that one claims
        // every touch once it is down); a vertical or crooked move is not claimed and scrolls as before.
        onMoveShouldSetPanResponderCapture: (_e, g) => claimsSwipe(g.dx, g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_e, g) => {
          // the list follows the finger a little, so the swipe feels held
          slide.value = Math.max(-40, Math.min(40, g.dx * 0.25));
        },
        onPanResponderRelease: (_e, g) => {
          const target = swipeTab(current.current, g.dx, g.dy, g.vx);
          if (target) {
            selectRef.current(target, g.dx < 0 ? 1 : -1);
          } else {
            slide.value = withTiming(0, { duration: 160 });
          }
        },
        onPanResponderTerminate: () => {
          slide.value = withTiming(0, { duration: 160 });
        },
      }),
    [slide],
  );

  const intro = inFiltered ? (
    <View>
      <View style={[styles.privacy, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={[styles.shield, { backgroundColor: colors.brandSoft }]} aria-hidden>
          <Icon name="shield" size={18} color={colors.accent} />
        </View>
        <Text style={styles.privacyText}>
          These look like spam, so we set them aside. Nothing is deleted: accept one if it is a real
          person, or decline it. They can&apos;t see that you&apos;ve opened these.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to requests"
        onPress={() => setShowFiltered(false)}
        style={styles.footerLink}
      >
        <Text style={styles.footerLinkText}>Back to requests</Text>
      </Pressable>
    </View>
  ) : tab === 'requests' ? (
    <View>
      <View style={[styles.privacy, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={[styles.shield, { backgroundColor: colors.brandSoft }]} aria-hidden>
          <Icon name="shield" size={18} color={colors.accent} />
        </View>
        <Text style={styles.privacyText}>
          From people outside your contacts. They can&apos;t see your number or whether you&apos;ve
          opened these.
        </Text>
      </View>
      {requestCount > 0 ? (
        <View style={styles.labels}>
          <View style={[styles.label, { backgroundColor: colors.ink }]}>
            <Text style={[styles.labelText, { color: colors.inkText }]}>
              Messages · {requestCount}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  ) : null;

  const empty = query.isLoading ? (
    <Text color="sub" style={styles.loading}>
      Loading your chats…
    </Text>
  ) : query.isError ? (
    <View style={styles.errorBox}>
      <Text color="accent">{authErrorMessage(query.error)}</Text>
      <Action
        label="Try again"
        detail="Check your connection"
        onPress={() => void query.refetch()}
      />
    </View>
  ) : (
    <EmptyState
      tab={tab}
      actions={
        tab === 'groups' ? (
          <>
            <Action
              primary
              label="New group"
              detail="Pick friends and give it a name"
              onPress={newGroup}
            />
          </>
        ) : tab === 'all' || tab === 'friends' ? (
          <>
            <Action primary label="New chat" detail="Message a friend" onPress={newChat} />
            <Action
              label="Add friends"
              detail="From your contacts or by @username"
              onPress={() => router.push('/friends/add' as Href)}
            />
          </>
        ) : null
      }
    />
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Glow />
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.top}>
          <TabHeader title="Chat" onPlus={newChat} />
        </View>
        <FilterTabs tabs={tabs} selected={tab} onSelect={selectTab} label="Chat filter" />
        <View style={styles.root} {...swipe.panHandlers}>
          <Animated.View style={[styles.root, listStyle]}>
            <FlatList
              data={rows}
              keyExtractor={(c) => c.id}
              ListHeaderComponent={intro ?? undefined}
              ListEmptyComponent={empty}
              ListFooterComponent={
                tab === 'requests' && !inFiltered && filteredCount > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${filteredCount} filtered as spam. View`}
                    onPress={() => setShowFiltered(true)}
                    style={styles.footerLink}
                  >
                    <Text style={styles.footerLinkText}>
                      {filteredCount} filtered as spam · <Text style={styles.footerView}>view</Text>
                    </Text>
                  </Pressable>
                ) : undefined
              }
              contentContainerStyle={styles.content}
              refreshControl={
                <RefreshControl
                  refreshing={query.isRefetching}
                  onRefresh={() => void query.refetch()}
                />
              }
              renderItem={({ item }) =>
                item.kind === 'direct' && item.state === 'request' ? (
                  <RequestCard
                    conversation={item}
                    onOpen={() => open(item.id)}
                    onAccept={() => accept.mutate(item.id, { onSuccess: () => open(item.id) })}
                    onDecline={() => decline.mutate(item.id)}
                    onSafety={() => router.push(`/chat-info/${item.id}` as Href)}
                    accepting={accept.isPending && accept.variables === item.id}
                    declining={decline.isPending && decline.variables === item.id}
                  />
                ) : (
                  <ConversationRow conversation={item} myId={myId} onPress={() => open(item.id)} />
                )
              }
            />
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const COPY: Record<ChatTab, { title: string; body: string }> = {
  all: {
    title: 'No chats yet',
    body: 'Start a chat with a friend, or add friends from your contacts to get going.',
  },
  friends: {
    title: 'No friend chats yet',
    body: 'Say hi to a friend and your chat will show up here.',
  },
  groups: {
    title: 'No group chats yet',
    body: 'Make a group with your friends to chat, vote on what to play and keep your games in one place.',
  },
  requests: {
    title: 'No requests',
    body: 'When someone outside your contacts messages you, it lands here first so it never crowds your chats.',
  },
  bots: {
    title: 'No bots right now',
    body: 'Practice bots will show up here.',
  },
};

function EmptyState({ tab, actions }: { tab: ChatTab; actions: ReactNode }) {
  const { colors } = useTheme();
  const c = COPY[tab];
  return (
    <View style={styles.empty}>
      <View style={styles.art} aria-hidden>
        <View style={[styles.bubble, styles.bubbleA, { backgroundColor: colors.chip }]} />
        <View style={[styles.bubble, styles.bubbleB, { backgroundColor: brand.ember.fill }]} />
        <View style={[styles.artBadge, { backgroundColor: brand.brass.fill }]}>
          <Icon name="chat" size={30} color={brand.brass.text} />
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {c.title}
      </Text>
      <Text color="sub" style={styles.emptyBody}>
        {c.body}
      </Text>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

function Action({
  label,
  detail,
  onPress,
  primary,
}: {
  label: string;
  detail: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const { colors } = useTheme();
  const fg = primary ? '#FFFFFF' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.action, { backgroundColor: primary ? brand.ember.fill : colors.bg2 }]}
    >
      <View style={styles.actionBody}>
        <Text style={[styles.actionTitle, { color: fg }]}>{label}</Text>
        <Text style={[styles.actionDetail, { color: fg }]}>{detail}</Text>
      </View>
      <View style={styles.chevron}>
        <Icon name="back" size={16} color={fg} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { paddingHorizontal: 18 },
  content: { paddingTop: 6, paddingBottom: 140, flexGrow: 1 },
  loading: { paddingHorizontal: 18, paddingTop: 20 },
  errorBox: { paddingHorizontal: 18, paddingTop: 20, gap: 12 },
  privacy: {
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  shield: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyText: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: 'Figtree_500Medium' },
  footerLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  footerLinkText: { fontSize: 13, textAlign: 'center', fontFamily: 'Figtree_600SemiBold' },
  footerView: { fontSize: 13, fontFamily: 'Figtree_800ExtraBold', textDecorationLine: 'underline' },
  labels: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  label: { height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center' },
  labelText: { fontSize: 13, fontFamily: 'Figtree_800ExtraBold' },
  empty: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 30 },
  art: { width: 200, height: 150 },
  bubble: { position: 'absolute', width: 110, height: 44, borderRadius: 22 },
  bubbleA: { left: 10, top: 30, borderBottomLeftRadius: 8 },
  bubbleB: { left: 80, top: 86, borderBottomRightRadius: 8 },
  artBadge: {
    position: 'absolute',
    left: 70,
    top: 10,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  emptyTitle: {
    marginTop: 16,
    marginBottom: 6,
    fontSize: 24,
    letterSpacing: -0.3,
    textAlign: 'center',
    fontFamily: 'BricolageGrotesque_700Bold',
  },
  emptyBody: { fontSize: 15, lineHeight: 22, maxWidth: 300, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 22 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    minHeight: 60,
    borderRadius: 16,
  },
  actionBody: { flex: 1 },
  actionTitle: { fontSize: 15, fontFamily: 'Figtree_700Bold' },
  actionDetail: { fontSize: 12, opacity: 0.8, fontFamily: 'Figtree_500Medium' },
  chevron: { transform: [{ rotate: '180deg' }] },
});
