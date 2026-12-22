import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import type { DemoProfile } from '../../domain/profile';
import { KokoroSymbol } from '../../components/branding/KokoroLogo';
import { Icon, type IconName } from '../../components/icons/Icon';
import { demoPhotosById } from './demoPhotos';

/** Cores da área logada: fundo neutro, um só destaque. */
export const palette = {
  background: '#121017',
  surface: '#1D1A25',
  surfaceHigh: '#2A2634',
  border: '#332E3F',
  text: '#FFFFFF',
  textSoft: '#D6D1DE',
  muted: '#9D96AB',
  accent: '#FF6FA3',
  accentStrong: '#E02B6B',
  gold: '#E8C25A',
  danger: '#FF7A7A',
} as const;

export const BRAND_GRADIENT = ['#F0437F', '#B03BD0'] as const;

/** Fundo e largura padrão das telas da área logada. */
export function AppScreen({
  children,
  maxWidth = 640,
  edges = ['top'],
}: {
  children: ReactNode;
  maxWidth?: number;
  edges?: Edge[];
}) {
  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.flex} edges={edges}>
        <View style={[styles.column, { maxWidth }]}>{children}</View>
      </SafeAreaView>
    </View>
  );
}

/** Barra superior com a marca. */
export function TopBar() {
  return (
    <View style={styles.topBar} accessible accessibilityLabel="Kokoro">
      <KokoroSymbol size={38} />
      <Text style={styles.wordmark}>kokoro</Text>
    </View>
  );
}

/** Selo que deixa claro que o perfil é fictício (demonstração). */
export function DemoBadge({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>
        {compact ? 'Demonstração' : 'Perfil fictício de demonstração'}
      </Text>
    </View>
  );
}

/** Retrato do perfil fictício ocupando todo o espaço do pai. */
export function DemoPhoto({ demo }: { demo: DemoProfile }) {
  const [photo] = demoPhotosById(demo.id);
  if (photo) {
    return (
      <Image
        source={photo}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        // Na web, arrastar move o card, e não a imagem.
        draggable={false}
        accessibilityLabel={`Retrato ilustrado de ${demo.name}`}
      />
    );
  }
  return (
    <LinearGradient
      colors={[...demo.gradient]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, styles.photoFallback]}
    >
      <Text style={styles.photoInitial}>{demo.name.charAt(0)}</Text>
    </LinearGradient>
  );
}

/** Avatar redondo; `ring` destaca matches ainda sem conversa. */
export function DemoAvatar({
  demo,
  size = 56,
  ring = false,
}: {
  demo: DemoProfile;
  size?: number;
  ring?: boolean;
}) {
  const avatar = (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      {/* Aproxima o rosto: o retrato inteiro fica pequeno demais aqui. */}
      <View style={styles.avatarZoom}>
        <DemoPhoto demo={demo} />
      </View>
    </View>
  );

  if (!ring) {
    return avatar;
  }
  return (
    <LinearGradient
      colors={[...BRAND_GRADIENT]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ padding: 2.5, borderRadius: size }}
    >
      <View style={styles.ringGap}>{avatar}</View>
    </LinearGradient>
  );
}

export function GradientButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[...BRAND_GRADIENT]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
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
      {items.map((item) => (
        <View
          key={item}
          style={[
            styles.chip,
            highlighted.includes(item) && styles.chipActive,
          ]}
        >
          <Text style={styles.chipText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export function ScreenTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.headerTitle}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={40} color={palette.accent} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {actionLabel && onAction ? (
        <View style={styles.emptyAction}>
          <GradientButton label={actionLabel} onPress={onAction} />
        </View>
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
  flex: { flex: 1 },
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  column: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 56,
  },
  wordmark: {
    color: palette.text,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(18,16,23,0.62)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '600',
  },
  photoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoInitial: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 72,
    fontWeight: '800',
  },
  avatar: {
    overflow: 'hidden',
    backgroundColor: palette.surfaceHigh,
  },
  avatarZoom: {
    position: 'absolute',
    left: '-30%',
    top: '-32%',
    width: '160%',
    height: '213%',
  },
  ringGap: {
    padding: 2.5,
    borderRadius: 999,
    backgroundColor: palette.background,
  },
  button: {
    minHeight: 54,
    borderRadius: 27,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  buttonText: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: palette.surfaceHigh,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: palette.accent,
  },
  chipText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '500',
  },
  header: {
    paddingTop: 6,
    paddingBottom: 18,
  },
  headerTitle: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 380,
    marginTop: 8,
  },
  emptyAction: {
    marginTop: 24,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  section: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 18,
    marginTop: 12,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
});
