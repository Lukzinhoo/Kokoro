import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';

import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { KokoroSymbol } from '../../components/branding/KokoroLogo';

import { LoginForm } from './LoginForm';
import { useKokoroStore } from '../../store/useKokoroStore';

const LETTERS = ['k', 'o', 'k', 'o', 'r', 'o'];

export function WelcomeScreen() {
  const router = useRouter();
  const hydrated = useKokoroStore((state) => state.hydrated);
  const sessionEmail = useKokoroStore((state) => state.sessionEmail);
  const hasProfile = useKokoroStore((state) => state.profile !== null);

  // Sessão local salva: entra direto na área logada.
  useEffect(() => {
    if (hydrated && sessionEmail && hasProfile) {
      router.replace('/(app)/discover');
    }
  }, [hydrated, sessionEmail, hasProfile, router]);
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const letters = useRef(
    LETTERS.map(() => new Animated.Value(0))
  ).current;

  const symbol = useRef(new Animated.Value(0)).current;
  const japanese = useRef(new Animated.Value(0)).current;
  const transition = useRef(new Animated.Value(0)).current;
  const content = useRef(new Animated.Value(0)).current;

  const [showLogin, setShowLogin] = useState(false);
  const switching = useRef(false);
  const panelOpacity = useRef(new Animated.Value(1)).current;

  function switchPanel(next: boolean) {
    if (!next) Keyboard.dismiss();
    if (switching.current || next === showLogin) {
      return;
    }

    if (reducedMotion) {
      setShowLogin(next);
      return;
    }

    switching.current = true;

    Animated.timing(panelOpacity, {
      toValue: 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        panelOpacity.setValue(1);
        switching.current = false;
        return;
      }

      setShowLogin(next);

      Animated.timing(panelOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        switching.current = false;
      });
    });
  }

  const compact = height < 700;
  const fontSize = Math.min(64, width * 0.17);

  useEffect(() => {
    if (reducedMotion) {
      letters.forEach((letter) => letter.setValue(1));
      symbol.setValue(1);
      japanese.setValue(1);
      transition.setValue(1);
      content.setValue(1);
      return;
    }

    const timing = (
      value: Animated.Value,
      duration: number
    ) =>
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

    const animation = Animated.sequence([
      Animated.parallel([
        timing(symbol, 850),

        Animated.sequence([
          Animated.delay(350),

          Animated.stagger(
            150,
            letters.map((letter) =>
              timing(letter, 550)
            )
          ),
        ]),
      ]),

      timing(japanese, 450),

      Animated.delay(400),

      Animated.parallel([
        timing(transition, 900),

        Animated.sequence([
          Animated.delay(200),
          timing(content, 800),
        ]),
      ]),
    ]);

    animation.start();

    return () => animation.stop();
  }, [
    letters,
    symbol,
    japanese,
    transition,
    content,
    reducedMotion,
  ]);

  const brandTranslateY = transition.interpolate({
    inputRange: [0, 1],
    outputRange: [
      Math.min(height * 0.15, 115),
      0,
    ],
  });

  const brandScale = transition.interpolate({
    inputRange: [0, 1],
    outputRange: [1.08, 0.85],
  });

  const contentTranslateY = content.interpolate({
    inputRange: [0, 1],
    outputRange: [35, 0],
  });

  return (
    <SakuraBackground>
      <SakuraPetals />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          enabled={showLogin}
        >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.container,
            { minHeight: showLogin ? 0 : Math.max(0, height - 80) },
          ]}
        >
          <View style={[styles.brandArea, showLogin && styles.brandAreaLogin]}>
            <Animated.View
              style={[
                styles.brand,
                showLogin && styles.brandLogin,
                {
                  transform: [
                    { translateY: brandTranslateY },
                    { scale: brandScale },
                  ],
                },
              ]}
            >
              <Animated.View
                style={{
                  opacity: symbol,
                  transform: [
                    {
                      scale: symbol.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1],
                      }),
                    },
                  ],
                }}
              >
                <KokoroSymbol
                  size={compact ? 110 : 135}
                />
              </Animated.View>

              <View
                style={styles.wordmark}
                accessible
                accessibilityLabel="Kokoro"
              >
                {LETTERS.map((letter, index) => (
                  <Animated.Text
                    key={index}
                    style={[
                      styles.letter,
                      {
                        fontSize,
                        opacity: letters[index],
                        transform: [
                          {
                            translateY:
                              letters[index].interpolate({
                                inputRange: [0, 1],
                                outputRange: [18, 0],
                              }),
                          },
                        ],
                      },
                    ]}
                  >
                    {letter}
                  </Animated.Text>
                ))}
              </View>

              <Animated.Text
                style={[
                  styles.japanese,
                  { opacity: japanese },
                ]}
              >
                {"\u3053\u3053\u308D"}
              </Animated.Text>
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.loginArea,
              showLogin && styles.activeLoginArea,
              {
                opacity: content,
                transform: [
                  { translateY: contentTranslateY },
                ],
              },
            ]}
          >
            <View style={styles.accent} />

            <Text style={styles.eyebrow}>
              {"\u904b\u547d \u2022 O SEU UNIVERSO"}
            </Text>

            <Animated.View style={{ opacity: panelOpacity }}>
              {showLogin ? (
                <LoginForm
                    onBack={() => switchPanel(false)}
                    onSuccess={() => router.replace('/(app)/discover')}
                  />
              ) : (
                <>
            <Text style={styles.heading}>
              {"Toda conex\u00e3o"}
              {"\n"}
              <Text style={styles.headingItalic}>
                {"tem uma hist\u00f3ria."}
              </Text>
            </Text>

            <Text style={styles.description}>
              {"Encontre algu\u00e9m que compartilha o mesmo universo que voc\u00ea."}
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={() => switchPanel(true)}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryText}>
                {"Entrar"}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/(onboarding)/register")}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>
                {"Criar conta"}
              </Text>
            </Pressable>

            <Text style={styles.ageNotice}>
              Exclusivo para maiores de 18 anos
            </Text>
                </>
              )}
            </Animated.View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, serif',
  default: 'serif',
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingBottom: 16,
  },

  brandAreaLogin: {
    flex: 0,
    minHeight: 230,
    paddingTop: 12,
    paddingBottom: 8,
  },

  brandLogin: {
    top: 0,
  },

  activeLoginArea: {
    paddingTop: 4,
    paddingBottom: 24,
  },

  brandArea: {
    flex: 1,
    minHeight: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brand: {
    top: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  wordmark: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },

  letter: {
    color: '#DDB54A',
    textShadowColor: 'rgba(221, 181, 74, 0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
    fontFamily: serif,
    fontWeight: '400',
    letterSpacing: -2,
    includeFontPadding: false,
  },

  japanese: {
    color: '#DDB54A',
    fontSize: 14,
    letterSpacing: 8,
    marginTop: 8,
  },

  loginArea: {
    paddingTop: 16,
    paddingBottom: 12,
  },

  accent: {
    width: 32,
    height: 1,
    borderRadius: 2,
    backgroundColor: '#F5E2B8',
    alignSelf: 'center',
    marginBottom: 20,
  },

  eyebrow: {
    color: '#F5E2B8',
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 18,
  },

  heading: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 42,
    fontWeight: '400',
    textAlign: 'center',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },

  headingItalic: {
    color: '#DDB54A',
    fontStyle: 'italic',
    fontWeight: '400',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '400',
    marginTop: 18,
    marginBottom: 28,
    paddingHorizontal: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },

  primaryButton: {
    minHeight: 56,
    backgroundColor: '#EAA2C8',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  primaryText: {
    color: '#28162E',
    fontSize: 15,
    fontWeight: '600',
  },

  secondaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },

  secondaryText: {
    color: '#FFF3F8',
    fontSize: 14,
    fontWeight: '500',
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  ageNotice: {
    color: '#B3A1BC',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 12,
  },
});













