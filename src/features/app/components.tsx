import { useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
  type ViewProps,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { KokoroSymbol } from '../../components/branding/KokoroLogo';
import { FRAMES } from '../../domain/plans';
import { Icon, type IconName } from '../../components/icons/Icon';
import type { Person, Photo } from '../../data/types';
import { newNotices, useInbox } from '../../store/inbox';
import {
  BRAND_GRADIENT,
  ON_PHOTO,
  makeStyles,
  useColors,
} from '../../theme';
import { USE_NATIVE_DRIVER } from '../../services/animation';

/** A partir daqui o app usa barra lateral em vez de abas. */
export const DESKTOP_WIDTH = 1000;

export function useIsDesktop(): boolean {
  return useWindowDimensions().width >= DESKTOP_WIDTH;
}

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
  const styles = useStyles();
  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.flex} edges={edges}>
        <View style={[styles.column, { maxWidth }]}>{children}</View>
      </SafeAreaView>
    </View>
  );
}

/** Barra superior do celular. No computador, a barra lateral a substitui. */
export function TopBar() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const pending = useInbox(newNotices);

  if (useIsDesktop()) {
    return <View style={styles.topSpace} />;
  }
  return (
    <View style={styles.topBar}>
      <View style={styles.topSide} />
      <View style={styles.brand} accessible accessibilityLabel="Kokoro">
        <KokoroSymbol size={38} />
        <Text style={styles.wordmark}>kokoro</Text>
      </View>
      <View style={styles.topSide}>
        <IconButton
          icon="bell"
          label={
            pending > 0 ? `Notificações, ${pending} novas` : 'Notificações'
          }
          color={colors.textSoft}
          badge={pending}
          onPress={() => router.push('/notifications')}
        />
      </View>
    </View>
  );
}

/** Cabeçalho das telas abertas por cima das abas. */
export function BackHeader({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  return (
    <View style={styles.backHeader}>
      <IconButton
        icon="back"
        label="Voltar"
        color={colors.accent}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace('/discover')
        }
      />
      <Text
        accessibilityRole="header"
        style={styles.backTitle}
        numberOfLines={1}
      >
        {title}
      </Text>
      <View style={styles.topSide}>{right}</View>
    </View>
  );
}

export function IconButton({
  icon,
  label,
  color,
  size = 24,
  badge = 0,
  disabled = false,
  fluid = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  color?: string;
  size?: number;
  badge?: number;
  /** Divide a largura com os vizinhos em vez de ocupar 44 px. */
  fluid?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        fluid && styles.iconButtonFluid,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={size} color={color ?? colors.text} />
      <Badge count={badge} floating />
    </Pressable>
  );
}

export function Badge({
  count,
  floating = false,
}: {
  count: number;
  floating?: boolean;
}) {
  const styles = useStyles();
  if (count === 0) {
    return null;
  }
  return (
    <View style={[styles.count, floating && styles.countFloating]}>
      <Text style={styles.countText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

/** Selo que deixa claro que o perfil é fictício (demonstração). */
/** Moldura do plano em volta do cartão. Sem moldura, não muda nada. */
export function CardFrame({
  frame,
  radius,
  children,
}: {
  frame: string;
  radius: number;
  children: ReactNode;
}) {
  const style = FRAMES[frame];
  return (
    <>
      {style && (
        <LinearGradient
          colors={style.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        style={{
          flex: 1,
          margin: style ? 5 : 0,
          borderRadius: style ? radius - 4 : 0,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </>
  );
}

/** Emblema do plano Sensei. Não é verificação de identidade. */
export function PlanBadge() {
  const styles = useStyles();
  return (
    <View style={styles.planBadge}>
      <Text aria-hidden style={styles.planBadgeText}>
        先生
      </Text>
      <Text style={styles.planBadgeText}>Sensei</Text>
    </View>
  );
}

export function BoostBadge() {
  const styles = useStyles();
  return (
    <View style={[styles.planBadge, styles.boostBadge]}>
      <Icon name="star" size={12} color="#FFE27A" filled />
      <Text style={[styles.planBadgeText, styles.boostText]}>Em destaque</Text>
    </View>
  );
}

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>
        {compact ? 'Demonstração' : 'Perfil fictício de demonstração'}
      </Text>
    </View>
  );
}

/** Foto principal da pessoa ocupando todo o espaço do pai. */
export function PersonPhoto({ person }: { person: Person }) {
  const styles = useStyles();
  const photo = person.photos[0];
  if (!photo) {
    return (
      <LinearGradient
        colors={[...BRAND_GRADIENT]}
        style={[StyleSheet.absoluteFill, styles.center]}
      >
        <Text style={styles.photoInitial}>{person.name.charAt(0)}</Text>
      </LinearGradient>
    );
  }
  return (
    <Image
      source={photo.source}
      recyclingKey={photo.key}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      contentPosition="top"
      transition={150}
      // Na web, arrastar move o card, e não a imagem.
      draggable={false}
      accessibilityLabel={`Foto de ${person.name}`}
    />
  );
}

/** Avatar redondo; `ring` destaca matches ainda sem conversa. */
export function Avatar({
  source,
  name,
  size = 56,
  ring = false,
  frame = '',
}: {
  source: Photo['source'] | null | undefined;
  name: string;
  size?: number;
  ring?: boolean;
  /** Moldura do plano da pessoa; entra no lugar do anel. */
  frame?: string;
}) {
  const styles = useStyles();
  const colors = useColors();
  const avatar = (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      {source ? (
        <Image
          source={source}
          // As ilustrações mostram o busto inteiro: aproxima o rosto.
          style={
            typeof source === 'number'
              ? styles.avatarZoom
              : StyleSheet.absoluteFill
          }
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel={`Foto de ${name}`}
        />
      ) : (
        <Icon name="user" size={size * 0.5} color={colors.muted} />
      )}
    </View>
  );
  const style = FRAMES[frame];
  if (!ring && !style) {
    return avatar;
  }
  return (
    <LinearGradient
      colors={style?.colors ?? BRAND_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ padding: style && size > 80 ? 5 : 2.5, borderRadius: size }}
    >
      <View style={styles.ringGap}>{avatar}</View>
    </LinearGradient>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'plain';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  const color = {
    primary: '#FFFFFF',
    secondary: colors.text,
    danger: '#FFFFFF',
    plain: colors.accent,
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={disabled || busy} aria-busy={busy}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`${variant}Button`],
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} size={19} color={color} />}
          <Text style={[styles.buttonText, { color }]}>{label}</Text>
        </>
      )}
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
  const styles = useStyles();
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

/** Escolha única (`multiple` falso) ou múltipla em pílulas. */
export function ChoiceChips({
  options,
  selected,
  onChange,
  multiple = false,
  max = Infinity,
}: {
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  multiple?: boolean;
  max?: number;
}) {
  const styles = useStyles();
  return (
    <View style={styles.chips}>
      {options.map(({ id, label }) => {
        const active = selected.includes(id);
        const blocked = multiple && !active && selected.length >= max;
        return (
          <Pressable
            key={id}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            aria-checked={active} aria-disabled={blocked}
            disabled={blocked}
            onPress={() =>
              onChange(
                active
                  ? multiple
                    ? selected.filter((item) => item !== id)
                    : selected
                  : multiple
                    ? [...selected, id]
                    : [id],
              )
            }
            style={({ pressed }) => [
              styles.choice,
              active && styles.choiceActive,
              blocked && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.chipText, active && styles.onAccent]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  error,
  hint,
  ...input
}: TextInputProps & { label: string; error?: string; hint?: string }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...input}
        style={[
          styles.input,
          input.multiline && styles.inputTall,
          Boolean(error) && { borderColor: colors.danger },
        ]}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.fieldError}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function SwitchRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      aria-checked={value}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description && <Text style={styles.rowText}>{description}</Text>}
      </View>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

export function LinkRow({
  icon,
  label,
  value,
  danger = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Icon
        name={icon}
        size={21}
        color={danger ? colors.danger : colors.textSoft}
      />
      <Text
        style={[
          styles.rowLabel,
          styles.rowBody,
          danger && { color: colors.danger },
        ]}
      >
        {label}
      </Text>
      {value && <Text style={styles.rowText}>{value}</Text>}
      {!danger && <Icon name="chevron" size={17} color={colors.muted} />}
    </Pressable>
  );
}

/** Grupo de linhas com fundo próprio. */
export function Group({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.groupWrap}>
      {title && <Text style={styles.groupTitle}>{title}</Text>}
      <View style={styles.group}>{children}</View>
    </View>
  );
}

export function ScreenTitle({
  title,
  kanji,
  subtitle,
}: {
  title: string;
  /** O mesmo título em japonês, só de enfeite. */
  kanji?: string;
  subtitle?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          {title}
        </Text>
        {kanji ? (
          <Text aria-hidden style={styles.headerKanji}>
            {kanji}
          </Text>
        ) : null}
      </View>
      {subtitle ? (
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  selected,
  onChange,
}: {
  options: { id: T; label: string; count?: number }[];
  selected: T;
  onChange: (id: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map(({ id, label, count = 0 }) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          aria-selected={id === selected}
          onPress={() => onChange(id)}
          style={[styles.segment, id === selected && styles.segmentActive]}
        >
          <Text
            style={[
              styles.segmentText,
              id === selected && styles.segmentTextActive,
            ]}
          >
            {label}
          </Text>
          <Badge count={count} />
        </Pressable>
      ))}
    </View>
  );
}

export function EmptyState({
  icon,
  face,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  /** Carinha japonesa (kaomoji) no lugar do ícone. */
  face?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.empty}>
      {face ? (
        <Text aria-hidden style={styles.emptyFace}>
          {face}
        </Text>
      ) : (
        <View style={styles.emptyIcon}>
          <Icon name={icon} size={38} color={colors.accent} />
        </View>
      )}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {actionLabel && onAction ? (
        <View style={styles.emptyAction}>
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <EmptyState
      icon="help"
      face="(╥﹏╥)"
      title="Não deu para carregar"
      description={message}
      actionLabel="Tentar de novo"
      onAction={onRetry}
    />
  );
}

export function Section({
  title,
  children,
  onLayout,
}: {
  title: string;
  children: ReactNode;
  onLayout?: ViewProps['onLayout'];
}) {
  const styles = useStyles();
  return (
    <View style={styles.section} onLayout={onLayout}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

/** Bloco pulsante enquanto o conteúdo carrega. */
export function Skeleton({
  height,
  width = '100%',
  radius = 14,
}: {
  height: number | `${number}%`;
  width?: number | `${number}%`;
  radius?: number;
}) {
  const colors = useColors();
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence(
        [1, 0.55].map((toValue) =>
          Animated.timing(opacity, {
            toValue,
            duration: 700,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reducedMotion]);

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
      style={{
        height,
        width,
        opacity,
        borderRadius: radius,
        backgroundColor: colors.surfaceHigh,
      }}
    />
  );
}

/** Janela sobreposta: de baixo no celular, centralizada no computador. */
export function Dialog({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const styles = useStyles();
  const colors = useColors();
  const wide = useWindowDimensions().width >= 600;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, wide && styles.backdropWide]}>
        <Pressable
          accessibilityLabel="Fechar janela"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <SafeAreaView
          edges={['bottom']}
          style={[styles.dialog, wide && styles.dialogWide]}
        >
          <View style={styles.dialogHeader}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {title}
            </Text>
            <IconButton
              icon="close"
              label="Fechar"
              size={20}
              color={colors.muted}
              onPress={onClose}
            />
          </View>
          {children}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/** Confirmação de algo que não dá para desfazer. */
export function ConfirmDialog({
  visible,
  title,
  text,
  confirmLabel,
  busy = false,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const styles = useStyles();
  return (
    <Dialog visible={visible} title={title} onClose={onClose}>
      <Text style={styles.dialogText}>{text}</Text>
      <View style={styles.dialogActions}>
        <Button
          label={confirmLabel}
          variant="danger"
          busy={busy}
          onPress={onConfirm}
        />
        <Button label="Cancelar" variant="secondary" onPress={onClose} />
      </View>
    </Dialog>
  );
}

const useStyles = makeStyles((c) => ({
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFD75E',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  planBadgeText: { color: '#3A2800', fontSize: 12, fontWeight: '800' },
  boostBadge: { backgroundColor: 'rgba(18,16,23,0.78)' },
  boostText: { color: '#FFE27A' },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  onAccent: { color: '#FFFFFF' },
  screen: { flex: 1, backgroundColor: c.background },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  topSpace: { height: 20 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 8,
  },
  topSide: { minWidth: 44, alignItems: 'flex-end' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wordmark: {
    color: c.text,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -1,
  },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 6,
  },
  backTitle: {
    flex: 1,
    color: c.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonFluid: { flex: 1, width: 'auto' },
  count: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accentStrong,
  },
  countFloating: { position: 'absolute', top: 2, right: 2 },
  countText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: ON_PHOTO.glass,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  photoInitial: { color: '#FFFFFF', fontSize: 72, fontWeight: '800' },
  avatar: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceHigh,
  },
  avatarZoom: {
    position: 'absolute',
    left: '-30%',
    top: '-32%',
    width: '160%',
    height: '195%',
  },
  ringGap: {
    padding: 2.5,
    borderRadius: 999,
    backgroundColor: c.background,
  },
  button: {
    minHeight: 50,
    borderRadius: 25,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primaryButton: { backgroundColor: c.accentStrong },
  secondaryButton: { backgroundColor: c.surfaceHigh },
  dangerButton: { backgroundColor: '#C4262E' },
  plainButton: { minHeight: 44 },
  buttonText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: c.surfaceHigh,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipActive: { borderColor: c.accent },
  chipText: { color: c.text, fontSize: 14, fontWeight: '500' },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 999,
    paddingHorizontal: 15,
  },
  choiceActive: {
    backgroundColor: c.accentStrong,
    borderColor: c.accentStrong,
  },
  field: { marginBottom: 16 },
  fieldLabel: {
    color: c.textSoft,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
  },
  fieldError: { color: c.danger, fontSize: 13, marginTop: 6 },
  fieldHint: { color: c.muted, fontSize: 13, marginTop: 6 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.background,
    borderRadius: 12,
    color: c.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputTall: { minHeight: 104, textAlignVertical: 'top' },
  groupWrap: { marginTop: 18 },
  groupTitle: {
    color: c.muted,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
    marginBottom: 8,
  },
  group: {
    backgroundColor: c.surface,
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowPressed: { backgroundColor: c.surfaceHigh },
  rowBody: { flex: 1 },
  rowLabel: { color: c.text, fontSize: 16, fontWeight: '500' },
  rowText: { color: c.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    backgroundColor: c.muted,
  },
  trackOn: { backgroundColor: c.accentStrong },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  thumbOn: { transform: [{ translateX: 20 }] },
  header: { paddingTop: 6, paddingBottom: 16 },
  headerTitle: {
    color: c.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  headerKanji: { color: c.accent, fontSize: 16, fontWeight: '600' },
  headerSubtitle: {
    color: c.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  segmented: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    marginBottom: 14,
  },
  segment: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  segmentActive: { borderBottomColor: c.accent },
  segmentText: { color: c.muted, fontSize: 15, fontWeight: '600' },
  segmentTextActive: { color: c.text },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  emptyFace: {
    color: c.accent,
    fontSize: 34,
    lineHeight: 48,
    marginBottom: 16,
  },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    color: c.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    color: c.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 380,
    marginTop: 8,
  },
  emptyAction: { marginTop: 22 },
  section: {
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  sectionTitle: {
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(8,6,12,0.7)',
  },
  backdropWide: { justifyContent: 'center' },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: c.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  dialogWide: { borderRadius: 20 },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
  },
  dialogTitle: { flex: 1, color: c.text, fontSize: 19, fontWeight: '700' },
  dialogText: { color: c.textSoft, fontSize: 15, lineHeight: 22 },
  dialogActions: { gap: 10, marginTop: 20 },
}));
