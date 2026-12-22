import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

interface SakuraBackgroundProps {
  children: ReactNode;
}

export function SakuraBackground({
  children,
}: SakuraBackgroundProps) {
  return (
    <View style={styles.container}>
      {/* Decorativa: leitores de tela a ignoram. */}
      <View style={StyleSheet.absoluteFill} aria-hidden>
        <Image
          source={require('../../../assets/images/backgrounds/sakura-wine.webp')}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          priority="high"
          contentPosition="center"
        />
      </View>

      <LinearGradient
        colors={[
          // Escurece o topo para os títulos não se perderem nas flores.
          'rgba(18, 16, 23, 0.72)',
          'rgba(18, 16, 23, 0.62)',
          'rgba(18, 16, 23, 0.96)',
        ]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121017',
    overflow: 'hidden',
  },

  content: {
    flex: 1,
  },
});
