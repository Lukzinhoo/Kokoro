import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

export function StepHeader({
  chapter,
  title,
  description,
}: {
  chapter: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <Text style={styles.chapter}>{chapter}</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.description}>{description}</Text>
    </>
  );
}

export function ContinueButton({
  label = 'Continuar',
  disabled = false,
  busy = false,
  onPress,
}: {
  label?: string;
  disabled?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  const blocked = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={blocked}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        blocked && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.buttonText}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chapter: {
    color: '#FF9DBF',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 38,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginTop: 10,
  },
  description: {
    color: '#E5DCEB',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  button: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: '#D6245F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    paddingHorizontal: 24,
  },
  disabled: { opacity: 0.45 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
