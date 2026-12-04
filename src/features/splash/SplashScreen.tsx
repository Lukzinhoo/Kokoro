import { useEffect, useRef } from 'react';

import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';

import Svg, {
  Defs,
  RadialGradient,
  Stop,
  Rect,
} from 'react-native-svg';

import {
  KokoroLogo,
  KokoroSymbol,
} from '../../components/branding/KokoroLogo';

import {
  SakuraPetals,
} from '../../components/animations/SakuraPetals';

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({
  onFinish,
}: SplashScreenProps) {
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();

  const symbolOpacity = useRef(
    new Animated.Value(0)
  ).current;

  const symbolScale = useRef(
    new Animated.Value(0.82)
  ).current;

  const logoOpacity = useRef(
    new Animated.Value(0)
  ).current;

  const logoPosition = useRef(
    new Animated.Value(12)
  ).current;

  const footerOpacity = useRef(
    new Animated.Value(0)
  ).current;

  const glowOpacity = useRef(
    new Animated.Value(0)
  ).current;

  const screenOpacity = useRef(
    new Animated.Value(1)
  ).current;

  const logoSize = Math.min(
    1,
    Math.max(0.7, width / 390)
  );

  useEffect(() => {
    if (reducedMotion) {
      onFinish();
      return;
    }

    const timing = (
      value: Animated.Value,
      toValue: number,
      duration: number
    ) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

    const animation = Animated.sequence([
      Animated.parallel([
        timing(symbolOpacity, 1, 800),
        timing(symbolScale, 1, 1100),
        timing(glowOpacity, 1, 1400),

        Animated.sequence([
          Animated.delay(400),

          Animated.parallel([
            timing(logoOpacity, 1, 750),
            timing(logoPosition, 0, 900),
          ]),
        ]),

        Animated.sequence([
          Animated.delay(950),
          timing(footerOpacity, 1, 650),
        ]),
      ]),

      Animated.delay(850),

      timing(screenOpacity, 0, 400),
    ]);

    animation.start(({ finished }) => {
      if (finished) {
        onFinish();
      }
    });

    return () => {
      animation.stop();
    };
  }, [
    reducedMotion,
    onFinish,
    symbolOpacity,
    symbolScale,
    logoOpacity,
    logoPosition,
    footerOpacity,
    glowOpacity,
    screenOpacity,
  ]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.screen,
          { opacity: screenOpacity },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glow,
            { opacity: glowOpacity },
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient
                id="ambientGlow"
                cx="50%"
                cy="43%"
                rx="65%"
                ry="45%"
              >
                <Stop
                  offset="0%"
                  stopColor="#713D70"
                  stopOpacity={0.48}
                />

                <Stop
                  offset="50%"
                  stopColor="#41254D"
                  stopOpacity={0.24}
                />

                <Stop
                  offset="100%"
                  stopColor="#100B19"
                  stopOpacity={0}
                />
              </RadialGradient>
            </Defs>

            <Rect
              width="100%"
              height="100%"
              fill="url(#ambientGlow)"
            />
          </Svg>
        </Animated.View>

        <View style={styles.petals}>
          <SakuraPetals />
        </View>

        <SafeAreaView style={styles.safeArea}>
          <View style={styles.center}>
            <Animated.View
              style={[
                styles.symbol,
                {
                  opacity: symbolOpacity,
                  transform: [
                    { scale: symbolScale },
                  ],
                },
              ]}
            >
              <KokoroSymbol
                size={158 * logoSize}
              />
            </Animated.View>

            <Animated.View
              style={{
                opacity: logoOpacity,
                transform: [
                  { translateY: logoPosition },
                ],
              }}
            >
              <KokoroLogo
                size={logoSize}
                showSymbol={false}
              />
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.footer,
              { opacity: footerOpacity },
            ]}
          >
            <View style={styles.footerLine} />

            <Text style={styles.signature}>
              EVERY HEART HAS A STORY
            </Text>
          </Animated.View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#100B19',
  },

  screen: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#100B19',
  },

  glow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  petals: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.3,
  },

  safeArea: {
    flex: 1,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 48,
  },

  symbol: {
    marginBottom: 16,
  },

  footer: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    alignItems: 'center',
  },

  footerLine: {
    width: 28,
    height: 1,
    backgroundColor: '#EAA2C8',
    opacity: 0.6,
    marginBottom: 20,
  },

  signature: {
    color: '#B3A1BC',
    fontSize: 9,
    fontWeight: '400',
    letterSpacing: 2.5,
    textAlign: 'center',
  },
});
