import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from 'expo-router';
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

import { Icon, type IconName } from '../../components/icons/Icon';
import { api } from '../../data';
import { messageOf } from '../../data/errors';
import type { Person, SwipeKind } from '../../data/types';
import { ARCHETYPE_LABELS } from '../../domain/options';
import { labelOf } from '../../domain/profile';
import { refreshInbox } from '../../store/inbox';
import { showError } from '../../store/toast';
import { ON_PHOTO, makeStyles, useColors } from '../../theme';
import { MatchOverlay } from './MatchOverlay';
import { PersonDetails, placeOf, useShared } from './PersonDetails';
import { PersonMenu } from './PersonMenu';
import { PhotoCarousel } from './PhotoCarousel';
import {
  BoostBadge,
  CardFrame,
  DemoBadge,
  EmptyState,
  ErrorState,
  IconButton,
  PersonPhoto,
  Skeleton,
  useIsDesktop,
  PlanBadge,
} from './components';

const SWIPE_X = 110;
const SWIPE_UP = 130;
const EXIT_MS = 240;
/** Busca mais perfis antes de a fila acabar. */
const REFILL_AT = 4;

function SwipeCard({
  person,
  exit,
  details,
  onToggleDetails,
  onSwipe,
  onExited,
  onGone,
}: {
  person: Person;
  /** Definido por gesto, botão ou tecla: o card sai animado. */
  exit: SwipeKind | null;
  details: boolean;
  onToggleDetails: () => void;
  onSwipe: (kind: SwipeKind) => void;
  onExited: (kind: SwipeKind) => void;
  onGone: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const shared = useShared(person);

  const onExitedRef = useRef(onExited);
  useEffect(() => {
    onExitedRef.current = onExited;
  });

  useEffect(() => {
    if (!exit) {
      return;
    }
    const timing = { duration: EXIT_MS };
    if (exit === 'super') {
      y.set(withTiming(-height, timing));
    } else {
      const far = width / 2 + 400;
      x.set(withTiming(exit === 'like' ? far : -far, timing));
    }
    const timer = setTimeout(() => onExitedRef.current(exit), EXIT_MS);
    return () => clearTimeout(timer);
  }, [exit, width, height, x, y]);

  const pan = Gesture.Pan()
    .enabled(!details && exit === null)
    .onUpdate((event) => {
      x.set(event.translationX);
      y.set(event.translationY * (event.translationY < 0 ? 0.8 : 0.25));
    })
    .onEnd((event) => {
      const { translationX: dx, translationY: dy, velocityX } = event;
      if (dy < -SWIPE_UP && Math.abs(dx) < SWIPE_X * 0.8) {
        runOnJS(onSwipe)('super');
      } else if (dx > SWIPE_X || velocityX > 900) {
        runOnJS(onSwipe)('like');
      } else if (dx < -SWIPE_X || velocityX < -900) {
        runOnJS(onSwipe)('pass');
      } else {
        x.set(withSpring(0, { damping: 18 }));
        y.set(withSpring(0, { damping: 18 }));
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { rotate: `${x.get() / 24}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, x.get() / 90)),
  }));
  const passStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, -x.get() / 90)),
  }));
  const superStyle = useAnimatedStyle(() => ({
    opacity:
      Math.abs(x.get()) < 60 ? Math.min(1, Math.max(0, -y.get() / 100)) : 0,
  }));

  const place = placeOf(person);
  const heading = (color: string) => (
    <View style={styles.nameRow}>
      <Text style={[styles.name, { color }]} numberOfLines={1}>
        {person.name}
        {person.age !== null && <Text style={styles.age}> {person.age}</Text>}
      </Text>
      <IconButton
        icon={details ? 'down' : 'info'}
        label={details ? 'Fechar detalhes' : `Ver detalhes de ${person.name}`}
        color={color}
        onPress={onToggleDetails}
      />
    </View>
  );

  return (
    <GestureDetector gesture={pan} touchAction="none">
      <Animated.View style={[styles.card, cardStyle]}>
        <CardFrame frame={person.frame} radius={18}>
          {person.photos.length > 0 ? (
            <PhotoCarousel
              photos={person.photos.map((photo) => photo.source)}
              label={person.name}
            />
          ) : (
            <PersonPhoto person={person} />
          )}

          <View style={styles.cardTop} pointerEvents="box-none">
            <View style={styles.badges} pointerEvents="none">
              {person.fictional && <DemoBadge />}
              {person.boosted && <BoostBadge />}
              {person.badge && <PlanBadge />}
              {person.superLikedYou && (
                <View style={styles.superBadge}>
                  <Icon name="star" size={13} filled />
                  <Text style={styles.superBadgeText}>Supercurtiu você</Text>
                </View>
              )}
            </View>
            <View style={styles.score} pointerEvents="none">
              <Icon name="heart" size={13} filled />
              <Text style={styles.scoreText}>{person.score}%</Text>
            </View>
          </View>

          {(
            [
              ['CURTI', '好き', likeStyle, styles.stampLike, '#5CE0A5'],
              ['PASSO', '次', passStyle, styles.stampPass, '#FF7A7A'],
              ['SUPER', '最高', superStyle, styles.stampSuper, '#8FB8FF'],
            ] as const
          ).map(([text, kanji, visible, position, color]) => (
            <Animated.View
              key={text}
              pointerEvents="none"
              aria-hidden
              style={[styles.stamp, position, { borderColor: color }, visible]}
            >
              <Text style={[styles.stampKanji, { color }]}>{kanji}</Text>
              <Text style={[styles.stampText, { color }]}>{text}</Text>
            </Animated.View>
          ))}

          {details ? (
            <View style={styles.sheet}>
              {heading(colors.text)}
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetBody}
              >
                <PersonDetails person={person} />
                <View style={styles.menuRow}>
                  <Text style={styles.menuText}>Algo errado neste perfil?</Text>
                  <PersonMenu person={person} onGone={onGone} />
                </View>
              </ScrollView>
            </View>
          ) : (
            <LinearGradient
              colors={[...ON_PHOTO.scrim]}
              locations={[0, 0.38, 1]}
              style={styles.summary}
              pointerEvents="box-none"
            >
              {heading(ON_PHOTO.text)}
              {place !== '' && (
                <View style={styles.placeRow}>
                  <Icon name="pin" size={16} color={ON_PHOTO.soft} />
                  <Text style={styles.place}>{place}</Text>
                </View>
              )}
              {person.bio !== '' && (
                <Text style={styles.summaryBio} numberOfLines={2}>
                  {person.bio}
                </Text>
              )}
              <View style={styles.summaryChips}>
                {[
                  ...(person.archetype
                    ? [labelOf(ARCHETYPE_LABELS, person.archetype)]
                    : []),
                  ...(shared.length > 0 ? shared : person.animes),
                ]
                  .slice(0, 4)
                  .map((item) => (
                    <View
                      key={item}
                      style={[
                        styles.glassChip,
                        shared.includes(item) && styles.sharedChip,
                      ]}
                    >
                      {shared.includes(item) && (
                        <Icon name="heart" size={11} filled />
                      )}
                      <Text style={styles.glassText} numberOfLines={1}>
                        {item}
                      </Text>
                    </View>
                  ))}
              </View>
            </LinearGradient>
          )}
        </CardFrame>
      </Animated.View>
    </GestureDetector>
  );
}

function RoundButton({
  icon,
  label,
  color,
  size = 60,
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
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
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
        size={size * 0.47}
        color={color}
        strokeWidth={2.6}
        filled={filled}
      />
    </Pressable>
  );
}

/** Fila de perfis com swipe. `category` restringe a uma área de Explorar. */
export function Deck({
  category = null,
  empty,
}: {
  category?: string | null;
  empty: ReactNode;
}) {
  const styles = useStyles();
  const colors = useColors();
  const isDesktop = useIsDesktop();
  const isFocused = useIsFocused();

  const [queue, setQueue] = useState<Person[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'done'>('loading');
  const [error, setError] = useState('');
  const [exit, setExit] = useState<SwipeKind | null>(null);
  const [details, setDetails] = useState(false);
  const [undoable, setUndoable] = useState<Person | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [match, setMatch] = useState<{
    person: Person;
    matchId: string;
  } | null>(null);

  /** Escolhas a caminho do servidor: não podem voltar na próxima busca. */
  const inFlight = useRef(new Map<string, Promise<void>>());
  const queueRef = useRef(queue);
  const fetching = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    queueRef.current = queue;
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (fetching.current) {
      return;
    }
    fetching.current = true;
    try {
      const known = [
        ...queueRef.current.map((person) => person.id),
        ...inFlight.current.keys(),
      ];
      const found = await api.discover(category, known);
      if (!mounted.current) {
        return;
      }
      setQueue((current) => {
        const ids = new Set([
          ...current.map((person) => person.id),
          ...inFlight.current.keys(),
        ]);
        return [...current, ...found.filter((person) => !ids.has(person.id))];
      });
      setError('');
      setPhase(found.length === 0 ? 'done' : 'ready');
    } catch (cause) {
      if (mounted.current) {
        setError(messageOf(cause));
        setPhase('ready');
      }
    } finally {
      fetching.current = false;
    }
  }, [category]);

  useEffect(() => {
    void load();
  }, [load]);

  const current = queue[0];
  const next = queue[1];

  useEffect(() => {
    if (phase === 'ready' && error === '' && queue.length < REFILL_AT) {
      void load();
    }
  }, [phase, error, queue.length, load]);

  // Baixa as fotos dos próximos cards antes de eles aparecerem.
  useEffect(() => {
    const uris = queue.slice(1, 4).flatMap(({ photos }) => {
      const source = photos[0]?.source;
      return typeof source === 'object' ? [source.uri] : [];
    });
    if (uris.length > 0) {
      void Image.prefetch(uris).catch(() => {});
    }
  }, [queue]);

  function start(kind: SwipeKind) {
    // Um card por vez: cliques repetidos durante a saída não contam.
    if (current && exit === null && !undoing) {
      setDetails(false);
      setExit(kind);
    }
  }

  function finish(kind: SwipeKind) {
    const person = current;
    setExit(null);
    if (!person) {
      return;
    }
    setQueue((items) => items.filter((item) => item.id !== person.id));
    setUndoable(person);
    const request = api
      .swipe(person.id, kind)
      .then(({ matchId }) => {
        if (matchId) {
          setMatch({ person, matchId });
          setUndoable((last) => (last?.id === person.id ? null : last));
        }
        if (kind !== 'pass') {
          void refreshInbox();
        }
      })
      .catch((cause) => {
        // Nada foi registrado: devolve o card em vez de perder a escolha.
        showError(cause);
        setUndoable((last) => (last?.id === person.id ? null : last));
        setQueue((items) => [person, ...items]);
      })
      .finally(() => void inFlight.current.delete(person.id));
    inFlight.current.set(person.id, request);
  }

  async function undo() {
    const person = undoable;
    if (!person || undoing) {
      return;
    }
    setUndoing(true);
    try {
      await inFlight.current.get(person.id);
      if ((await api.undo()) === person.id) {
        setQueue((items) => [
          person,
          ...items.filter((item) => item.id !== person.id),
        ]);
      }
      void refreshInbox();
    } catch (cause) {
      showError(cause);
    } finally {
      setUndoable(null);
      setUndoing(false);
    }
  }

  // Teclado no computador: ← passa, → curte, ↑ supercurte, ⌫ desfaz.
  const keys = useRef({ start, undo });
  useEffect(() => {
    keys.current = { start, undo };
  });
  const keysEnabled = Platform.OS === 'web' && isFocused && !match;
  useEffect(() => {
    if (!keysEnabled) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        target?.closest('input, textarea, [role="dialog"], [aria-modal]')
      ) {
        return;
      }
      const kind = (
        { ArrowRight: 'like', ArrowLeft: 'pass', ArrowUp: 'super' } as const
      )[event.key as 'ArrowRight'];
      if (kind) {
        event.preventDefault();
        keys.current.start(kind);
      } else if (event.key === 'Backspace') {
        void keys.current.undo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keysEnabled]);

  if (phase === 'loading') {
    return (
      <View style={styles.content}>
        <View style={styles.flex}>
          <Skeleton height="100%" radius={18} />
        </View>
        <View style={styles.actions}>
          {[48, 60, 48, 60].map((size, index) => (
            <Skeleton key={index} height={size} width={size} radius={30} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <>
      {current ? (
        <View style={styles.content}>
          <View style={styles.deck}>
            {next && (
              <View key={next.id} style={[styles.card, styles.nextCard]}>
                <PersonPhoto person={next} />
              </View>
            )}
            <SwipeCard
              key={current.id}
              person={current}
              exit={exit}
              details={details}
              onToggleDetails={() => setDetails(!details)}
              onSwipe={start}
              onExited={finish}
              onGone={() => {
                setDetails(false);
                setQueue((items) =>
                  items.filter((item) => item.id !== current.id),
                );
              }}
            />
          </View>
          <View style={styles.actions}>
            <RoundButton
              icon="undo"
              label="Desfazer última escolha"
              color={colors.gold}
              size={48}
              disabled={!undoable || undoing || exit !== null}
              onPress={undo}
            />
            <RoundButton
              icon="close"
              label={`Passar ${current.name}`}
              color={colors.danger}
              onPress={() => start('pass')}
            />
            <RoundButton
              icon="star"
              label={`Supercurtir ${current.name}`}
              color={colors.super}
              size={48}
              filled
              onPress={() => start('super')}
            />
            <RoundButton
              icon="heart"
              label={`Curtir ${current.name}`}
              color={colors.accent}
              filled
              onPress={() => start('like')}
            />
          </View>
          {isDesktop && Platform.OS === 'web' && (
            <Text style={styles.keys}>
              ← passar ↑ supercurtir → curtir ⌫ desfazer
            </Text>
          )}
        </View>
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setPhase('loading');
            void load();
          }}
        />
      ) : phase === 'done' ? (
        <View style={styles.flex}>
          {empty}
          {undoable && (
            <Pressable
              accessibilityRole="button"
              onPress={undo}
              style={styles.undoLast}
            >
              <Icon name="undo" size={18} color={colors.gold} />
              <Text style={styles.undoText}>Voltar para {undoable.name}</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.content}>
          <Skeleton height="100%" radius={18} />
        </View>
      )}
      <MatchOverlay match={match} onClose={() => setMatch(null)} />
    </>
  );
}

export function EmptyDeck({ onAdjust }: { onAdjust: () => void }) {
  return (
    <EmptyState
      icon="cards"
      face="(´･ω･`)"
      title="Ninguém novo por aqui"
      description="Você já viu todos os perfis que combinam com suas preferências. Ajuste a idade ou a distância, ou volte mais tarde."
      actionLabel="Ajustar preferências"
      onAction={onAdjust}
    />
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 10, paddingBottom: 12 },
  deck: { flex: 1 },
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: c.surfaceHigh,
  },
  nextCard: { transform: [{ scale: 0.97 }], opacity: 0.6 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 22,
  },
  badges: { gap: 6, alignItems: 'flex-start' },
  superBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1F5FC4',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  superBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  score: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: c.accentStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  scoreText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  stamp: {
    position: 'absolute',
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: 'rgba(18,16,23,0.45)',
  },
  stampLike: { top: 80, left: 24, transform: [{ rotate: '-14deg' }] },
  stampPass: { top: 80, right: 24, transform: [{ rotate: '14deg' }] },
  stampSuper: { bottom: 220, alignSelf: 'center' },
  stampKanji: { fontSize: 34, lineHeight: 42, fontWeight: '800' },
  stampText: { fontSize: 30, fontWeight: '800', letterSpacing: 2 },
  summary: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    paddingTop: 64,
    paddingLeft: 18,
    paddingRight: 10,
    paddingBottom: 18,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flexShrink: 1,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  age: { fontWeight: '400' },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  place: { color: ON_PHOTO.soft, fontSize: 15 },
  summaryBio: {
    color: ON_PHOTO.soft,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 8,
    paddingRight: 8,
  },
  summaryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  sharedChip: { backgroundColor: '#D6245F' },
  glassChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  glassText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  sheet: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: '66%',
    backgroundColor: c.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingLeft: 18,
    paddingRight: 10,
    paddingTop: 10,
  },
  sheetBody: { paddingTop: 8, paddingRight: 8, paddingBottom: 20 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  menuText: { color: c.muted, fontSize: 14 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 12,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  roundDisabled: { opacity: 0.35 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.94 }] },
  keys: {
    color: c.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
  },
  undoLast: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  undoText: { color: c.text, fontSize: 15, fontWeight: '600' },
}));
