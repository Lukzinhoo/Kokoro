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
      <Image
        source={require('../../../assets/images/backgrounds/sakura-wine.webp')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
      />

      <LinearGradient
        colors={[
          // Escurece o topo para os títulos não se perderem nas flores.
          'rgba(18, 11, 32, 0.78)',
          'rgba(28, 13, 58, 0.5)',
          'rgba(18, 11, 32, 0.85)',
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
    backgroundColor: '#2E1065',
    overflow: 'hidden',
  },

  content: {
    flex: 1,
  },
});
