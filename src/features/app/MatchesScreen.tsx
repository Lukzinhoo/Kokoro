import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { compatibilityWith } from '../../domain/compatibility';
import { useKokoroStore } from '../../store/useKokoroStore';
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { demoPhotoById } from './demoPhotos';
import { demoProfileById } from './demoProfiles';
import {
  AppHeader,
  DemoBadge,
  EmptyState,
  palette,
  serif,
} from './components';

export function MatchesScreen() {
  const router = useRouter();
  const profile = useKokoroStore((state) => state.profile);
  const matches = useKokoroStore((state) => state.matches);

  const items = matches
    .map((match) => ({
      match,
      demo: demoProfileById(match.profileId),
    }))
    .filter((item) => item.demo !== undefined)
    .reverse();

  return (
    <SakuraBackground>
      <SakuraPetals />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          <AppHeader
            title="Matches"
            subtitle="Quem também curtiu você nesta demonstração (matches simulados com perfis fictícios)."
          />

          {items.length === 0 ? (
            <EmptyState
              symbol="💞"
              title="Nenhum match ainda"
              description="Curta perfis na aba Descobrir: alguns perfis fictícios curtem de volta e viram match simulado aqui."
              actionLabel="Descobrir perfis"
              onAction={() => router.push('/(app)/discover')}
            />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.match.profileId}
              numColumns={2}
              columnWrapperStyle={styles.columns}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const demo = item.demo!;
                const score = profile
                  ? compatibilityWith(profile, demo).score
                  : null;

                return (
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
                      pressed && styles.pressed,
                    ]}
                  >
                    <LinearGradient
                      colors={[...demo.gradient]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.cardHero}
                    >
                      {demoPhotoById(demo.id) ? (
                        <Image
                          source={demoPhotoById(demo.id)}
                          style={styles.cardPhoto}
                          contentFit="cover"
                          contentPosition="top"
                          accessibilityLabel={`Retrato ilustrado de ${demo.name}`}
                        />
                      ) : (
                        <Text style={styles.cardSymbol}>{demo.symbol}</Text>
                      )}
                    </LinearGradient>

                    <View style={styles.cardBody}>
                      <Text style={styles.name}>
                        {demo.name}, {demo.age}
                      </Text>
                      <Text style={styles.city}>{demo.city}</Text>
                      {score !== null && (
                        <Text style={styles.score}>
                          {score}% compatível
                        </Text>
                      )}
                      <DemoBadge compact />
                      <Text style={styles.talk}>Conversar ›</Text>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 22,
  },
  list: {
    paddingBottom: 24,
    gap: 14,
  },
  columns: {
    gap: 14,
  },
  card: {
    flex: 1,
    // Sem isso, um match sozinho na linha ocupa a largura toda.
    maxWidth: '49%',
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
    borderRadius: 24,
    overflow: 'hidden',
  },
  cardHero: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardPhoto: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardSymbol: {
    fontSize: 54,
  },
  cardBody: {
    padding: 16,
    gap: 6,
    alignItems: 'flex-start',
  },
  name: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 21,
  },
  city: {
    color: palette.muted,
    fontSize: 12,
  },
  score: {
    color: palette.sakura,
    fontSize: 13,
    fontWeight: '700',
  },
  talk: {
    color: palette.goldLight,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
});
