import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { compatibilityWith } from '../../domain/compatibility';
import { useKokoroStore } from '../../store/useKokoroStore';
import { Icon } from '../../components/icons/Icon';
import { demoProfileById } from './demoProfiles';
import {
  AppScreen,
  DemoBadge,
  DemoPhoto,
  EmptyState,
  ScreenTitle,
  TopBar,
  palette,
} from './components';

const GAP = 10;

export function MatchesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 720 ? 4 : 2;
  const profile = useKokoroStore((state) => state.profile);
  const matches = useKokoroStore((state) => state.matches);

  const demos = matches
    .map((match) => demoProfileById(match.profileId))
    .filter((demo) => demo !== undefined)
    .reverse();

  return (
    <AppScreen maxWidth={860}>
      <TopBar />
      <View style={styles.container}>
        <ScreenTitle
          title="Matches"
          subtitle={
            demos.length > 0
              ? `${demos.length} ${demos.length === 1 ? 'pessoa curtiu' : 'pessoas curtiram'} você de volta nesta demonstração`
              : undefined
          }
        />

        {demos.length === 0 ? (
          <EmptyState
            icon="heart"
            title="Nenhum match ainda"
            description="Continue curtindo: quando a curtida for dos dois lados, o perfil aparece aqui."
            actionLabel="Descobrir perfis"
            onAction={() => router.push('/(app)/discover')}
          />
        ) : (
          <FlatList
            key={columns}
            data={demos}
            keyExtractor={(demo) => demo.id}
            numColumns={columns}
            columnWrapperStyle={styles.gap}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            renderItem={({ item: demo }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Conversar com ${demo.name}`}
                onPress={() =>
                  router.push({
                    pathname: '/chat/[matchId]',
                    params: { matchId: demo.id },
                  })
                }
                style={({ pressed }) => [
                  styles.card,
                  // Uma linha incompleta não estica os cards.
                  { maxWidth: `${100 / columns - 1}%` },
                  pressed && styles.pressed,
                ]}
              >
                <DemoPhoto demo={demo} />
                <View style={styles.badge}>
                  <DemoBadge compact />
                </View>
                <LinearGradient
                  colors={['rgba(18,16,23,0)', 'rgba(18,16,23,0.92)']}
                  style={styles.info}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {demo.name}, {demo.age}
                  </Text>
                  {profile && (
                    <View style={styles.scoreRow}>
                      <Icon
                        name="heart"
                        size={13}
                        color={palette.accent}
                        filled
                      />
                      <Text style={styles.score}>
                        {compatibilityWith(profile, demo).score}% compatível
                      </Text>
                    </View>
                  )}
                </LinearGradient>
              </Pressable>
            )}
          />
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  list: { gap: GAP, paddingBottom: 24 },
  gap: { gap: GAP },
  card: {
    flex: 1,
    aspectRatio: 3 / 4,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: palette.surface,
  },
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
  name: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  score: { color: palette.textSoft, fontSize: 13 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
