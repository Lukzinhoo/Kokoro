import { useMemo } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { useReducedMotion } from 'react-native-reanimated';
import { FallingPetal } from './FallingPetal';

const PETAL_COUNT = 14;

const PETAL_COLORS = [
  '#F9A8D4',
  '#FBCFE8',
  '#FCE7F3',
  '#F472B6',
  '#FDF2F8',
];

export function SakuraPetals() {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const petals = useMemo(
    () =>
      Array.from({ length: PETAL_COUNT }, (_, index) => ({
        id: index,
        startX: Math.random() * width,
        size: 8 + Math.random() * 15,
        duration: 10000 + Math.random() * 10000,
        delay: index * 650,
        drift: 15 + Math.random() * 45,
        color: PETAL_COLORS[index % PETAL_COLORS.length],
      })),
    [width],
  );

  if (reducedMotion) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={styles.container}
    >
      {petals.map((petal) => (
        <FallingPetal
          key={petal.id}
          startX={petal.startX}
          screenHeight={height}
          size={petal.size}
          duration={petal.duration}
          delay={petal.delay}
          drift={petal.drift}
          color={petal.color}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
});