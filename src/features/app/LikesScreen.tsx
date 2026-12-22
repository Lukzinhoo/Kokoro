import {
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { Icon } from '../../components/icons/Icon';
import type { Person } from '../../data/types';
import { sharedBetween } from '../../domain/compatibility';
import { useAccount } from '../../store/account';
import { refreshInbox, useInbox } from '../../store/inbox';
import { ON_PHOTO, makeStyles } from '../../theme';
import {
  AppScreen,
  DemoBadge,
  EmptyState,
  ErrorState,
  PersonPhoto,
  ScreenTitle,
  Segmented,
  Skeleton,
  TopBar,
} from './components';

const TABS = ['received', 'sent', 'matches'] as const;
type Tab = (typeof TABS)[number];

const EMPTY_TEXT: Record<Tab, [string, string]> = {
  received: [
    'Nenhuma curtida por enquanto',
    'Quando alguém curtir você, a pessoa aparece aqui para você decidir.',
  ],
  sent: [
    'Você ainda não curtiu ninguém',
    'As pessoas que você curtir ficam aqui até virarem match.',
  ],
  matches: [
    'Nenhum match ainda',
    'Continue curtindo: quando for dos dois lados, o match aparece aqui.',
  ],
};

interface Item {
  person: Person;
  matchId?: string;
  isSuper: boolean;
}

export function LikesScreen() {
  const styles = useStyles();
  const router = useRouter();
  const columns = useWindowDimensions().width >= 720 ? 4 : 2;
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = TABS.find((id) => id === params.tab) ?? 'received';
  const { loaded, error, received, sent, connections } = useInbox();

  const me = useAccount((state) => state.account?.profile);
  const sharedAnimes = (person: Person) =>
    me ? sharedBetween(me, person).animes : [];

  const items: Item[] =
    tab === 'matches'
      ? connections.map(({ person, matchId }) => ({
          person,
          matchId,
          isSuper: false,
        }))
      : (tab === 'received' ? received : sent).map(({ person, kind }) => ({
          person,
          isSuper: kind === 'super',
        }));

  return (
    <AppScreen maxWidth={860}>
      <TopBar />
      <View style={styles.container}>
        <ScreenTitle title="Curtidas" kanji="好き" />
        <Segmented
          options={[
            { id: 'received', label: 'Recebidas', count: received.length },
            { id: 'sent', label: 'Enviadas' },
            { id: 'matches', label: 'Matches' },
          ]}
          selected={tab}
          onChange={(id) => router.setParams({ tab: id })}
        />
        {!loaded ? (
          <View style={styles.loading}>
            {Array.from({ length: columns }, (_, index) => (
              <View key={index} style={styles.loadingItem}>
                <Skeleton height={220} />
              </View>
            ))}
          </View>
        ) : error && items.length === 0 ? (
          <ErrorState message={error} onRetry={refreshInbox} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="heart"
            face="(｡•́‿•̀｡)"
            title={EMPTY_TEXT[tab][0]}
            description={EMPTY_TEXT[tab][1]}
            actionLabel="Descobrir pessoas"
            onAction={() => router.push('/discover')}
          />
        ) : (
          <FlatList
            key={columns}
            data={items}
            keyExtractor={({ person }) => person.id}
            numColumns={columns}
            columnWrapperStyle={styles.gap}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            renderItem={({ item: { person, matchId, isSuper } }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  matchId
                    ? `Conversar com ${person.name}`
                    : `Ver perfil de ${person.name}`
                }
                onPress={() =>
                  matchId
                    ? router.push({
                        pathname: '/chat/[matchId]',
                        params: { matchId },
                      })
                    : router.push({
                        pathname: '/person/[id]',
                        params: { id: person.id },
                      })
                }
                style={({ pressed }) => [
                  styles.card,
                  // Uma linha incompleta não estica os cards.
                  { maxWidth: `${100 / columns - 1}%` },
                  isSuper && styles.superCard,
                  pressed && styles.pressed,
                ]}
              >
                <PersonPhoto person={person} />
                <View style={styles.badge}>
                  {person.fictional && <DemoBadge compact />}
                </View>
                <LinearGradient
                  colors={[ON_PHOTO.scrim[0], 'rgba(18,16,23,0.92)']}
                  style={styles.info}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {person.name}
                    {person.age !== null && `, ${person.age}`}
                  </Text>
                  <View style={styles.meta}>
                    <Icon
                      name={isSuper ? 'star' : 'heart'}
                      size={13}
                      color={isSuper ? '#8FB8FF' : '#FF6FA3'}
                      filled
                    />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {isSuper
                        ? 'Supercurtida'
                        : (sharedAnimes(person)[0] ??
                          `${person.score}% compatível`)}
                    </Text>
                  </View>
                </LinearGradient>
              </Pressable>
            )}
          />
        )}
      </View>
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, paddingHorizontal: 16 },
  loading: { flexDirection: 'row', gap: 10 },
  loadingItem: { flex: 1 },
  list: { gap: 10, paddingBottom: 24 },
  gap: { gap: 10 },
  card: {
    flex: 1,
    aspectRatio: 3 / 4,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: c.surfaceHigh,
  },
  superCard: { borderWidth: 3, borderColor: '#4C86E8' },
  badge: { padding: 8 },
  info: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    paddingTop: 44,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  name: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  metaText: { color: ON_PHOTO.soft, fontSize: 13 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
}));
