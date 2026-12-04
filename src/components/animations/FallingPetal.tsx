import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withDelay,
  cancelAnimation,
  Easing,
  interpolate,
} from 'react-native-reanimated';

import Svg, { Path } from 'react-native-svg';

interface FallingPetalProps {
  startX: number;
  screenHeight: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  color: string;
}

export function FallingPetal({
  startX,
  screenHeight,
  size,
  duration,
  delay,
  drift,
  color,
}: FallingPetalProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;

    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(progress);
    };
  }, [delay, duration, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const value = progress.value;

    return {
      opacity: interpolate(
        value,
        [0, 0.08, 0.85, 1],
        [0, 0.9, 0.7, 0],
      ),

      transform: [
        {
          translateY:
            -40 + value * (screenHeight + 80),
        },
        {
          translateX:
            Math.sin(value * Math.PI * 3) * drift,
        },
        {
          rotate: `${value * 360}deg`,
        },
        {
          scale: 0.85 + Math.sin(value * Math.PI) * 0.15,
        },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.petal,
        {
          left: startX,
          width: size,
          height: size,
        },
        animatedStyle,
      ]}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 30 30"
      >
        <Path
          d="M15 28 C2 20 0 7 9 3 C13 1 16 5 17 8 C22 2 29 7 27 15 C25 21 20 25 15 28 Z"
          fill={color}
        />

        <Path
          d="M15 26 Q17 17 17 9"
          stroke="#FFFFFF"
          strokeWidth={0.7}
          opacity={0.35}
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  petal: {
    position: 'absolute',
    top: 0,
  },
});