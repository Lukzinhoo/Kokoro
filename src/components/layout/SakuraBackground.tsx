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
        source={require('../../../assets/images/backgrounds/sakura-wine.png')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
      />

      <LinearGradient
        colors={[
          'rgba(46, 16, 101, 0.02)',
          'rgba(46, 16, 101, 0.15)',
          'rgba(18, 11, 32, 0.85)',
        ]}
        locations={[0, 0.5, 1]}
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
