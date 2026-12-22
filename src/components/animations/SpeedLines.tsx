import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const LINES = 44;

/** Raios saindo do centro, como as linhas de impacto dos mangás. */
const RAYS = Array.from({ length: LINES }, (_, index) => {
  const angle = (index / LINES) * Math.PI * 2;
  // Variação fixa, para o desenho parecer feito à mão sem sorteio.
  const width = 0.012 + ((index * 7) % 5) * 0.007;
  const start = 34 + ((index * 11) % 7) * 3;
  const point = (radius: number, turn: number) =>
    `${(100 + Math.cos(angle + turn) * radius).toFixed(1)} ${(100 + Math.sin(angle + turn) * radius).toFixed(1)}`;
  return `M${point(start, 0)}L${point(170, width)}L${point(170, -width)}Z`;
}).join('');

export function SpeedLines({ color = 'rgba(255,255,255,0.16)' }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMid slice"
      >
        <Path d={RAYS} fill={color} />
      </Svg>
    </View>
  );
}
