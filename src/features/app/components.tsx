import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import type { DemoProfile } from '../../domain/profile';
import { demoPhotoById } from './demoPhotos';

export const palette = {
  gold: '#DDB54A',
  goldLight: '#F5E2B8',
  sakura: '#EAA2C8',
  text: '#FFF3F8',
  textSoft: '#E5DCEB',
  muted: '#B3A1BC',
  card: 'rgba(25,10,45,0.55)',
  border: 'rgba(234,162,200,0.4)',
  dark: '#28162E',
} as const;

export const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, serif',
  default: 'serif',
});

/** Selo que deixa claro que o perfil é fictício (demonstração). */
export function DemoBadge({ compact = false }: { compact?: boolean }) {
  return (
    <View style={[styles.badge, compact && styles.badgeCompact]}>
      <Text style={styles.badgeText}>
        {compact ? 'Demonstração' : 'Perfil fictício de demonstração'}
      </Text>
    </View>
  );
}

/** Avatar ilustrado dos perfis fictícios (sem foto de pessoa real). */
export function DemoAvatar({
  demo,
  size = 56,
}: {
  demo: DemoProfile;
  size?: number;
}) {
  const photo = demoPhotoById(demo.id);
  if (photo) {
    return (
      <Image
        source={photo}
        style={[
          styles.avatar,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        contentFit="cover"
        contentPosition="top"
        accessibilityLabel={`Retrato ilustrado de ${demo.name}`}
      />
    );
  }
  return (
    <LinearGradient
      colors={[...demo.gradient]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={{ fontSize: size * 0.42 }}>{demo.symbol}</Text>
    </LinearGradient>
  );
}

export function Chips({
  items,
  highlighted = [],
}: {
  items: string[];
  highlighted?: string[];
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.chips}>
      {items.map((item) => {
        const active = highlighted.includes(item);
        return (
          <View
            key={item}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text
              style={[styles.chipText, active && styles.chipTextActive]}
            >
              {item}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function AppHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? (
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function EmptyState({
  symbol,
  title,
  description,
  actionLabel,
  onAction,
}: {
  symbol: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptySymbol}>{symbol}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [
            styles.emptyButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.emptyButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(221,181,74,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(221,181,74,0.65)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    color: palette.goldLight,
    fontSize: 11,
    fontWeight: '600',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(245,226,184,0.7)',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(25,10,45,0.45)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: 'rgba(234,162,200,0.28)',
    borderColor: palette.sakura,
  },
  chipText: {
    color: palette.textSoft,
    fontSize: 12,
  },
  chipTextActive: {
    color: palette.text,
    fontWeight: '600',
  },
  header: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTitle: {
    color: palette.gold,
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 40,
  },
  headerSubtitle: {
    color: palette.textSoft,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptySymbol: {
    fontSize: 52,
    marginBottom: 16,
  },
  emptyTitle: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 24,
    textAlign: 'center',
  },
  emptyDescription: {
    color: palette.textSoft,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
  },
  emptyButton: {
    minHeight: 52,
    borderRadius: 28,
    backgroundColor: palette.sakura,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    marginTop: 24,
  },
  emptyButtonText: {
    color: palette.dark,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  section: {
    marginTop: 22,
  },
  sectionTitle: {
    color: palette.sakura,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
});
