import { useId } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

interface KokoroLogoProps {
  size?: number;
  showSymbol?: boolean;
  showJapanese?: boolean;
}

export function KokoroSymbol({
  size = 140,
}: {
  size?: number;
}) {
  // Id único: com ids repetidos, o gradiente some na web quando o
  // primeiro logo da página está em uma aba oculta.
  const gradientId = `kokoro${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
    >
      <Defs>
        <LinearGradient
          id={gradientId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <Stop offset="0%" stopColor="#EAC65E" />
          <Stop offset="55%" stopColor="#DDB54A" />
          <Stop offset="100%" stopColor="#B88A25" />
        </LinearGradient>
      </Defs>

      <Circle
        cx={80}
        cy={80}
        r={69}
        stroke="#DDB54A"
        strokeWidth={0.7}
        opacity={0.22}
        fill="none"
      />

      <Circle
        cx={80}
        cy={80}
        r={58}
        stroke="#DDB54A"
        strokeWidth={1}
        strokeDasharray="280 85"
        opacity={0.5}
        rotation={-35}
        originX={80}
        originY={80}
        fill="none"
      />

      <Path
        d="M80 116
           C67 102 33 84 41 59
           C48 40 72 43 80 61
           C91 43 115 40 120 59
           C128 84 93 106 80 116Z"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <Path
        d="M80 91
           C57 73 60 62 72 62
           C79 62 80 72 80 72
           C87 57 103 64 97 75Z"
        fill={`url(#${gradientId})`}
      />

      <Path
        d="M125 23
           Q130 38 143 40
           Q130 44 125 57
           Q121 43 108 40
           Q121 36 125 23Z"
        fill="#DDB54A"
      />
    </Svg>
  );
}

export function KokoroLogo({
  size = 1,
  showSymbol = true,
  showJapanese = true,
}: KokoroLogoProps) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel="Kokoro"
    >
      {showSymbol && (
        <View style={{ marginBottom: 12 * size }}>
          <KokoroSymbol size={150 * size} />
        </View>
      )}

      <Text
        style={[
          styles.wordmark,
          {
            fontSize: 72 * size,
            lineHeight: 84 * size,
            letterSpacing: -3 * size,
          },
        ]}
      >
        kokoro
      </Text>

      {showJapanese && (
        <Text
          style={[
            styles.japanese,
            {
              fontSize: 16 * size,
              letterSpacing: 8 * size,
              marginTop: 4 * size,
            },
          ]}
        >
          {"\u3053\u3053\u308D"}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  wordmark: {
    color: '#DDB54A',
    textShadowColor: 'rgba(221, 181, 74, 0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
    fontWeight: '400',

    fontFamily: Platform.select({
      ios: 'Georgia',
      android: 'serif',
      web: 'Georgia, serif',
      default: 'serif',
    }),

    textAlign: 'center',
    includeFontPadding: false,
  },

  japanese: {
    color: '#DDB54A',
    fontWeight: '400',
    textAlign: 'center',
    includeFontPadding: false,
  },
});






