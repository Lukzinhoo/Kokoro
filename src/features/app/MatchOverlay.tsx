import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { SpeedLines } from '../../components/animations/SpeedLines';
import { Icon } from '../../components/icons/Icon';
import type { Person, Photo } from '../../data/types';
import { useAccount } from '../../store/account';
import { useShared } from './PersonDetails';
import { Avatar } from './components';

function Side({
  source,
  name,
  from,
}: {
  source: Photo['source'] | undefined;
  name: string;
  from: number;
}) {
  const reducedMotion = useReducedMotion();
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) {
      enter.set(withDelay(120, withSpring(1, { damping: 14 })));
    }
  }, [enter, reducedMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: enter.get(),
    transform: [
      { translateX: (1 - enter.get()) * from },
      { rotate: `${from > 0 ? 6 : -6}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.photo, style]}>
      <Avatar source={source} name={name} size={136} />
    </Animated.View>
  );
}

/** "É um match!": aparece por cima de tudo, com as duas fotos. */
export function MatchOverlay({
  match,
  onClose,
}: {
  match: { person: Person; matchId: string } | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const me = useAccount((state) => state.account?.profile);
  const shared = useShared(match?.person ?? null);

  return (
    <Modal
      visible={match !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {match && (
        <View style={styles.overlay}>
          <LinearGradient
            colors={['#C22C78', '#5E2590', '#121017']}
            style={StyleSheet.absoluteFill}
          />
          <SpeedLines />
          <Text aria-hidden style={styles.kanji}>
            運命の出会い
          </Text>
          <Text accessibilityRole="header" style={styles.title}>
            É um match!
          </Text>
          <Text style={styles.text}>
            {shared.length > 0
              ? `Você e ${match.person.name} têm ${shared[0]} em comum. Boa história para começar.`
              : `Você e ${match.person.name} se curtiram. Toda história começa com um oi.`}
          </Text>
          <View style={styles.photos}>
            <Side
              source={me?.photos[0]?.source}
              name={me?.firstName ?? 'Você'}
              from={-90}
            />
            <View style={styles.heart}>
              <Icon name="heart" size={24} filled />
            </View>
            <Side
              source={match.person.photos[0]?.source}
              name={match.person.name}
              from={90}
            />
          </View>
          {match.person.fictional && (
            <Text style={styles.note}>Perfil fictício • match simulado</Text>
          )}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                router.push({
                  pathname: '/chat/[matchId]',
                  params: { matchId: match.matchId },
                });
              }}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.buttonText, styles.primaryText]}>
                Enviar mensagem
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonText}>Continuar descobrindo</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  kanji: {
    color: '#FFD9E6',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 6,
    marginBottom: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 46,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 360,
    marginTop: 8,
  },
  photos: { flexDirection: 'row', alignItems: 'center', marginTop: 34 },
  photo: { borderWidth: 4, borderColor: '#FFFFFF', borderRadius: 999 },
  heart: {
    zIndex: 1,
    width: 48,
    height: 48,
    borderRadius: 24,
    marginHorizontal: -20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D6245F',
  },
  note: { color: '#E4E0EA', fontSize: 13, marginTop: 22 },
  actions: { width: '100%', maxWidth: 360, gap: 12, marginTop: 34 },
  button: {
    minHeight: 54,
    borderRadius: 27,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  secondary: { borderColor: 'rgba(255,255,255,0.6)' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  primaryText: { color: '#A81F58' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
