import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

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
import { Icon, type IconName } from '../../components/icons/Icon';
import { PhotoCarousel } from './PhotoCarousel';
import { demoPhotosById } from './demoPhotos';
import { DEMO_PROFILES } from './demoProfiles';
import {
  AppScreen,
  Chips,
  DemoAvatar,
  DemoBadge,
  DemoPhoto,
  EmptyState,
  TopBar,
  palette,
} from './components';

const SWIPE_THRESHOLD = 110;
const EXIT_MS = 240;

type Exit = 'like' | 'pass' | null;

function sharedLabelsOf(compatibility: Compatibility): string[] {
  return [
    ...compatibility.sharedAnimes,
    ...compatibility.sharedGenres.map((genre) =>
      labelOf(GENRE_LABELS, genre),
    ),
    ...compatibility.sharedInterests.map((interest) =>
      labelOf(INTEREST_LABELS, interest),
    ),
  ];
}

function SwipeCard({
  demo,
  compatibility,
  exit,
  details,
  onToggleDetails,
  onSwipe,
  onExited,
}: {
  demo: DemoProfile;
  compatibility: Compatibility;
  /** Definido quando um botão ou tecla decide: o card sai animado. */
  exit: Exit;
  details: boolean;
  onToggleDetails: () => void;
  onSwipe: (like: boolean) => void;
  onExited: (like: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const exitX = width / 2 + 360;
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const onExitedRef = useRef(onExited);
  useEffect(() => {
    onExitedRef.current = onExited;
  });

  useEffect(() => {
    if (!exit) {
      return;
    }
    const like = exit === 'like';
    translateX.set(
      withTiming(like ? exitX : -exitX, { duration: EXIT_MS }),
    );
    const timer = setTimeout(() => onExitedRef.current(like), EXIT_MS);
    return () => clearTimeout(timer);
  }, [exit, exitX, translateX]);

  const pan = Gesture.Pan()
    .enabled(!details && exit === null)
    .onUpdate((event) => {
      translateX.set(event.translationX);
      translateY.set(event.translationY * 0.35);
    })
    .onEnd((event) => {
      if (
        event.translationX > SWIPE_THRESHOLD ||
        event.velocityX > 900
      ) {
        runOnJS(onSwipe)(true);
      } else if (
        event.translationX < -SWIPE_THRESHOLD ||
        event.velocityX < -900
      ) {
        runOnJS(onSwipe)(false);
      } else {
        translateX.set(withSpring(0));
        translateY.set(withSpring(0));
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { rotate: `${translateX.get() / 22}deg` },
    ],
  }));

  const likeStampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, translateX.get() / 90)),
  }));

  const passStampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, -translateX.get() / 90)),
  }));

  const shared = sharedLabelsOf(compatibility);
  const photos = demoPhotosById(demo.id);

  const title = (
    <View style={styles.nameRow}>
      <Text style={styles.name} numberOfLines={1}>
        {demo.name} <Text style={styles.age}>{demo.age}</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          details ? 'Fechar detalhes' : `Ver detalhes de ${demo.name}`
        }
        hitSlop={10}
        onPress={onToggleDetails}
        style={styles.infoButton}
      >
        <Icon
          name={details ? 'down' : 'info'}
          size={details ? 20 : 26}
          color={palette.text}
        />
      </Pressable>
    </View>
  );

  const place = (
    <View style={styles.placeRow}>
      <Icon name="pin" size={16} color={palette.textSoft} />
      <Text style={styles.place}>{demo.city}</Text>
    </View>
  );

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        {photos.length > 0 ? (
          <PhotoCarousel photos={photos} label={demo.name} />
        ) : (
          <DemoPhoto demo={demo} />
        )}

        <View pointerEvents="none" style={styles.cardTop}>
          <DemoBadge />
          <View style={styles.score}>
            <Icon name="heart" size={13} filled />
            <Text style={styles.scoreText}>{compatibility.score}%</Text>
          </View>
        </View>

        <Animated.View
          style={[styles.stamp, styles.likeStamp, likeStampStyle]}
        >
          <Text style={[styles.stampText, styles.likeStampText]}>
            CURTI
          </Text>
        </Animated.View>
        <Animated.View
          style={[styles.stamp, styles.passStamp, passStampStyle]}
        >
          <Text style={[styles.stampText, styles.passStampText]}>
            PASSO
          </Text>
        </Animated.View>

        {details ? (
          <View style={styles.sheet}>
            {title}
            {place}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}
            >
              <Text style={styles.bio}>{demo.bio}</Text>
              <Text style={styles.sheetTitle}>Procura</Text>
              <Chips items={[labelOf(INTENTION_LABELS, demo.intention)]} />
              <Text style={styles.sheetTitle}>Animes favoritos</Text>
              <Chips items={demo.favoriteAnimes} highlighted={shared} />
              <Text style={styles.sheetTitle}>Gêneros e interesses</Text>
              <Chips
                items={[
                  ...new Set([
                    ...demo.favoriteGenres.map((genre) =>
                      labelOf(GENRE_LABELS, genre),
                    ),
                    ...demo.interests.map((interest) =>
                      labelOf(INTEREST_LABELS, interest),
                    ),
                  ]),
                ]}
                highlighted={shared}
              />
              {shared.length > 0 && (
                <Text style={styles.sheetHint}>
                  O contorno rosa marca o que vocês têm em comum.
                </Text>
              )}
            </ScrollView>
          </View>
        ) : (
          <LinearGradient
            colors={['rgba(18,16,23,0)', 'rgba(18,16,23,0.78)', '#121017']}
            locations={[0, 0.38, 1]}
            style={styles.summary}
          >
            {title}
            {place}
            <Text style={styles.summaryBio} numberOfLines={2}>
              {demo.bio}
            </Text>
            <View style={styles.summaryChips}>
              {(shared.length > 0 ? shared : demo.favoriteAnimes)
                .slice(0, 3)
                .map((item) => (
                  <View key={item} style={styles.glassChip}>
                    <Text style={styles.glassChipText} numberOfLines={1}>
                      {item}
                    </Text>
                  </View>
                ))}
            </View>
          </LinearGradient>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

function RoundButton({
  icon,
  label,
  color,
  size = 62,
  filled,
  disabled = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  color: string;
  size?: number;
  filled?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        disabled && styles.roundDisabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon
        name={icon}
        size={size * 0.48}
        color={color}
        strokeWidth={2.6}
        filled={filled}
      />
    </Pressable>
  );
}

export function DiscoverScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const profile = useKokoroStore((state) => state.profile);
  const likes = useKokoroStore((state) => state.likes);
  const passes = useKokoroStore((state) => state.passes);
  const undoId = useKokoroStore((state) => state.undoId);
  const likeProfile = useKokoroStore((state) => state.likeProfile);
  const passProfile = useKokoroStore((state) => state.passProfile);
  const undoLast = useKokoroStore((state) => state.undoLast);
  const resetDemoInteractions = useKokoroStore(
    (state) => state.resetDemoInteractions,
  );

  const [matchDemo, setMatchDemo] = useState<DemoProfile | null>(null);
  const [exit, setExit] = useState<Exit>(null);
  const [details, setDetails] = useState(false);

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
  const next = queue[1];

  function start(like: boolean) {
    if (!current || exit !== null) {
      return;
    }
    setDetails(false);
    setExit(like ? 'like' : 'pass');
  }

  function finish(like: boolean) {
    setExit(null);
    if (!current) {
      return;
    }
    if (!like) {
      passProfile(current.demo.id);
    } else if (likeProfile(current.demo.id)) {
      setMatchDemo(current.demo);
    }
  }

  // Atalhos no computador: ← passa e → curte.
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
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
        startRef.current(true);
      } else if (event.key === 'ArrowLeft') {
        startRef.current(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keysEnabled]);

  return (
    <View style={styles.root}>
      <AppScreen maxWidth={460}>
        <TopBar />

        {current ? (
          <View style={styles.content}>
            <View style={styles.deck}>
              {next && (
                <View key={next.demo.id} style={[styles.card, styles.nextCard]}>
                  <DemoPhoto demo={next.demo} />
                </View>
              )}
              <SwipeCard
                key={current.demo.id}
                demo={current.demo}
                compatibility={current.compatibility}
                exit={exit}
                details={details}
                onToggleDetails={() => setDetails(!details)}
                onSwipe={start}
                onExited={finish}
              />
            </View>

            <View style={styles.actions}>
              <RoundButton
                icon="undo"
                label="Desfazer última escolha"
                color={palette.gold}
                size={50}
                disabled={undoId === null || exit !== null}
                onPress={undoLast}
              />
              <RoundButton
                icon="close"
                label={`Passar ${current.demo.name}`}
                color={palette.danger}
                onPress={() => start(false)}
              />
              <RoundButton
                icon="heart"
                label={`Curtir ${current.demo.name}`}
                color={palette.accent}
                filled
                onPress={() => start(true)}
              />
              <RoundButton
                icon="chat"
                label="Abrir conversas"
                color="#8FB8FF"
                size={50}
                onPress={() => router.push('/(app)/chats')}
              />
            </View>
          </View>
        ) : (
          <EmptyState
            icon="cards"
            title="Você viu todos os perfis"
            description="Reinicie a demonstração para ver os perfis fictícios de novo. Curtidas, matches e conversas serão apagados."
            actionLabel="Reiniciar demonstração"
            onAction={resetDemoInteractions}
          />
        )}
      </AppScreen>

      {matchDemo && (
        <View style={styles.match}>
          <LinearGradient
            colors={['#C22C78', '#5E2590', '#121017']}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.matchTitle}>É um match!</Text>
          <Text style={styles.matchText}>
            Você e {matchDemo.name} se curtiram.
          </Text>
          <View style={styles.matchAvatar}>
            <DemoAvatar demo={matchDemo} size={168} />
          </View>
          <Text style={styles.matchNote}>
            Perfil fictício • match simulado
          </Text>

          <View style={styles.matchActions}>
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
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  content: {
    flex: 1,
    paddingHorizontal: 10,
    paddingBottom: 14,
  },
  deck: { flex: 1 },
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: palette.surface,
  },
  nextCard: {
    transform: [{ scale: 0.97 }],
    opacity: 0.6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 22,
  },
  score: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.accentStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  scoreText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  stamp: {
    position: 'absolute',
    top: 72,
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: 'rgba(18,16,23,0.45)',
  },
  likeStamp: {
    left: 24,
    borderColor: '#5CE0A5',
    transform: [{ rotate: '-14deg' }],
  },
  passStamp: {
    right: 24,
    borderColor: palette.danger,
    transform: [{ rotate: '14deg' }],
  },
  stampText: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 2,
  },
  likeStampText: { color: '#5CE0A5' },
  passStampText: { color: palette.danger },
  summary: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    paddingTop: 64,
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  name: {
    color: palette.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  age: { fontWeight: '400' },
  infoButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  place: {
    color: palette.textSoft,
    fontSize: 15,
  },
  summaryBio: {
    color: palette.textSoft,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 8,
  },
  summaryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  glassChip: {
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  glassChipText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  sheet: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: '64%',
    backgroundColor: palette.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sheetBody: {
    paddingTop: 14,
    paddingBottom: 20,
  },
  bio: {
    color: palette.textSoft,
    fontSize: 15,
    lineHeight: 22,
  },
  sheetTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
  },
  sheetHint: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 14,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 14,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  roundDisabled: { opacity: 0.35 },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
  match: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  matchTitle: {
    color: palette.text,
    fontSize: 46,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  matchText: {
    color: palette.text,
    fontSize: 17,
    textAlign: 'center',
    marginTop: 6,
  },
  matchAvatar: {
    borderWidth: 5,
    borderColor: palette.text,
    borderRadius: 999,
    marginTop: 28,
  },
  matchNote: {
    color: palette.textSoft,
    fontSize: 13,
    marginTop: 16,
  },
  matchActions: {
    width: '100%',
    maxWidth: 360,
    gap: 12,
    marginTop: 30,
  },
  matchPrimary: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchPrimaryText: {
    color: '#A81F58',
    fontSize: 16,
    fontWeight: '700',
  },
  matchSecondary: {
    minHeight: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchSecondaryText: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
