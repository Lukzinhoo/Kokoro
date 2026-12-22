import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  sortByCompatibility,
  type Compatibility,
} from '../../domain/compatibility';
import {
  GENRE_LABELS,
  INTENTION_LABELS,
  INTEREST_LABELS,
  labelOf,
  type DemoProfile,
} from '../../domain/profile';
import { useKokoroStore } from '../../store/useKokoroStore';
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { demoPhotoById } from './demoPhotos';
import { DEMO_PROFILES } from './demoProfiles';
import {
  AppHeader,
  Chips,
  DemoBadge,
  EmptyState,
  palette,
  serif,
} from './components';

const SWIPE_THRESHOLD = 110;

function SwipeCard({
  demo,
  compatibility,
  onDecide,
}: {
  demo: DemoProfile;
  compatibility: Compatibility;
  onDecide: (like: boolean) => void;
}) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.35;
    })
    .onEnd((event) => {
      if (
        event.translationX > SWIPE_THRESHOLD ||
        event.velocityX > 900
      ) {
        translateX.value = withTiming(520, { duration: 220 }, () => {
          runOnJS(onDecide)(true);
        });
      } else if (
        event.translationX < -SWIPE_THRESHOLD ||
        event.velocityX < -900
      ) {
        translateX.value = withTiming(-520, { duration: 220 }, () => {
          runOnJS(onDecide)(false);
        });
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${translateX.value / 18}deg` },
    ],
  }));

  const likeStampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, translateX.value / 90)),
  }));

  const passStampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, -translateX.value / 90)),
  }));

  const sharedLabels = [
    ...compatibility.sharedAnimes,
    ...compatibility.sharedGenres.map((genre) =>
      labelOf(GENRE_LABELS, genre),
    ),
    ...compatibility.sharedInterests.map((interest) =>
      labelOf(INTEREST_LABELS, interest),
    ),
  ];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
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
            <>
              <Text style={styles.cardSymbol}>{demo.symbol}</Text>
              <Text style={styles.cardInitial}>{demo.name.charAt(0)}</Text>
            </>
          )}

          <Animated.View
            style={[styles.stamp, styles.likeStamp, likeStampStyle]}
          >
            <Text style={[styles.stampText, styles.likeStampText]}>
              CURTIR
            </Text>
          </Animated.View>
          <Animated.View
            style={[styles.stamp, styles.passStamp, passStampStyle]}
          >
            <Text style={[styles.stampText, styles.passStampText]}>
              PASSAR
            </Text>
          </Animated.View>
        </LinearGradient>

        <View style={styles.cardBody}>
          <DemoBadge />

          <View style={styles.nameRow}>
            <Text style={styles.name}>
              {demo.name}, {demo.age}
            </Text>
            <View style={styles.scorePill}>
              <Text style={styles.scoreText}>
                {compatibility.score}% compatível
              </Text>
            </View>
          </View>

          <Text style={styles.city}>
            {demo.city} • {labelOf(INTENTION_LABELS, demo.intention)}
          </Text>

          <Text style={styles.bio} numberOfLines={3}>
            {demo.bio}
          </Text>

          {sharedLabels.length > 0 ? (
            <>
              <Text style={styles.sharedTitle}>Vocês têm em comum</Text>
              <Chips items={sharedLabels.slice(0, 6)} highlighted={sharedLabels} />
            </>
          ) : (
            <>
              <Text style={styles.sharedTitle}>Animes favoritos</Text>
              <Chips items={demo.favoriteAnimes} />
            </>
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export function DiscoverScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();
  const profile = useKokoroStore((state) => state.profile);
  const likes = useKokoroStore((state) => state.likes);
  const passes = useKokoroStore((state) => state.passes);
  const likeProfile = useKokoroStore((state) => state.likeProfile);
  const passProfile = useKokoroStore((state) => state.passProfile);
  const resetDemoInteractions = useKokoroStore(
    (state) => state.resetDemoInteractions,
  );

  const [matchDemo, setMatchDemo] = useState<DemoProfile | null>(null);

  const queue = useMemo(() => {
    if (!profile) {
      return [];
    }
    const seen = new Set([...likes, ...passes]);
    return sortByCompatibility(
      profile,
      DEMO_PROFILES.filter((demo) => !seen.has(demo.id)),
    );
  }, [profile, likes, passes]);

  const current = queue[0];

  function decide(like: boolean) {
    if (!current) {
      return;
    }
    if (like) {
      const isMatch = likeProfile(current.demo.id);
      if (isMatch) {
        setMatchDemo(current.demo);
      }
    } else {
      passProfile(current.demo.id);
    }
  }

  // Atalhos no computador: ← passa e → curte.
  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });

  const keysEnabled =
    Platform.OS === 'web' && isFocused && matchDemo === null;

  useEffect(() => {
    if (!keysEnabled) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.key === 'ArrowRight') {
        decideRef.current(true);
      } else if (event.key === 'ArrowLeft') {
        decideRef.current(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keysEnabled]);

  return (
    <SakuraBackground>
      <SakuraPetals />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          <AppHeader
            title="Descobrir"
            subtitle={`${queue.length} ${queue.length === 1 ? 'perfil fictício' : 'perfis fictícios'} por ordem de compatibilidade. Arraste o card${Platform.OS === 'web' && width >= 768 ? ', use os botões ou as setas ← →' : ' ou use os botões'}.`}
          />

          {current ? (
            <>
              <SwipeCard
                key={current.demo.id}
                demo={current.demo}
                compatibility={current.compatibility}
                onDecide={decide}
              />

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Passar ${current.demo.name}`}
                  onPress={() => decide(false)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    styles.passButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.actionSymbol, styles.passSymbol]}>
                    ×
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Curtir ${current.demo.name}`}
                  onPress={() => decide(true)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    styles.likeButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.actionSymbol, styles.likeSymbol]}>
                    ♥
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <EmptyState
              symbol="🌸"
              title="Você viu todos os perfis"
              description="Acabaram os perfis fictícios desta demonstração. Reinicie para ver os cards de novo — curtidas, matches e conversas da demonstração serão apagados."
              actionLabel="Reiniciar demonstração"
              onAction={resetDemoInteractions}
            />
          )}
        </View>

        {matchDemo && (
          <View style={styles.matchOverlay}>
            <Text style={styles.matchSymbol}>💞</Text>
            <Text style={styles.matchTitle}>É um match!</Text>
            <Text style={styles.matchDescription}>
              Você e {matchDemo.name} se curtiram nesta demonstração
              (perfil fictício, match simulado).
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const id = matchDemo.id;
                setMatchDemo(null);
                router.push({
                  pathname: '/chat/[matchId]',
                  params: { matchId: id },
                });
              }}
              style={({ pressed }) => [
                styles.matchPrimary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.matchPrimaryText}>Enviar mensagem</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setMatchDemo(null)}
              style={({ pressed }) => [
                styles.matchSecondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.matchSecondaryText}>
                Continuar descobrindo
              </Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 16,
  },
  card: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(25,10,45,0.82)',
  },
  cardHero: {
    height: '42%',
    minHeight: 150,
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
    fontSize: 64,
  },
  cardInitial: {
    color: 'rgba(255,243,248,0.92)',
    fontFamily: serif,
    fontSize: 44,
    marginTop: 4,
  },
  stamp: {
    position: 'absolute',
    top: 22,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: 'rgba(16,11,25,0.35)',
  },
  likeStamp: {
    left: 20,
    borderColor: palette.sakura,
    transform: [{ rotate: '-12deg' }],
  },
  passStamp: {
    right: 20,
    borderColor: '#F87171',
    transform: [{ rotate: '12deg' }],
  },
  stampText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
  },
  likeStampText: { color: palette.sakura },
  passStampText: { color: '#F87171' },
  cardBody: {
    flex: 1,
    padding: 20,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  name: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 30,
    flexShrink: 1,
  },
  scorePill: {
    backgroundColor: 'rgba(234,162,200,0.22)',
    borderWidth: 1,
    borderColor: palette.sakura,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  scoreText: {
    color: palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  city: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 4,
  },
  bio: {
    color: palette.textSoft,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  sharedTitle: {
    color: palette.sakura,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 10,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    paddingTop: 18,
  },
  actionButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  passButton: {
    borderColor: 'rgba(248,113,113,0.7)',
    backgroundColor: 'rgba(25,10,45,0.65)',
  },
  likeButton: {
    borderColor: palette.sakura,
    backgroundColor: palette.sakura,
  },
  actionSymbol: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
  },
  passSymbol: { color: '#F87171' },
  likeSymbol: { color: palette.dark },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  matchOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16,11,25,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 34,
  },
  matchSymbol: { fontSize: 64 },
  matchTitle: {
    color: palette.gold,
    fontFamily: serif,
    fontSize: 40,
    marginTop: 14,
  },
  matchDescription: {
    color: palette.textSoft,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 30,
  },
  matchPrimary: {
    width: '100%',
    maxWidth: 360,
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: palette.sakura,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  matchPrimaryText: {
    color: palette.dark,
    fontSize: 15,
    fontWeight: '600',
  },
  matchSecondary: {
    width: '100%',
    maxWidth: 360,
    minHeight: 56,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchSecondaryText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '500',
  },
});
