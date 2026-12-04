import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';

import Svg, { Path, Circle } from 'react-native-svg';

interface NameStepProps {
  initialName?: string;
  onContinue: (name: string) => void;
}

const MAX_LENGTH = 30;

function UserIcon({
  size = 22,
}: {
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#DDB54A"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Circle cx="12" cy="7" r="4" />
      <Path d="M4 22v-3a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3" />
    </Svg>
  );
}

export function NameStep({
  initialName = '',
  onContinue,
}: NameStepProps) {
  const [name, setName] = useState(initialName);
  const [focused, setFocused] = useState(false);

  const normalizedName = name
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFC');

  const isValid =
    normalizedName.length >= 2 &&
    normalizedName.length <= MAX_LENGTH &&
    /^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+)*$/u.test(
      normalizedName
    );

  function handleChange(value: string) {
    setName(value.slice(0, MAX_LENGTH));
  }

  function handleContinue() {
    if (!isValid) {
      return;
    }

    Keyboard.dismiss();

    onContinue(normalizedName);
  }

  return (
    <View style={styles.container}>
      <View style={styles.userIcon}>
        <UserIcon size={32} />
      </View>

      <Text style={styles.title}>
        Como podemos te chamar?
      </Text>

      <Text style={styles.description}>
        {'Toda grande hist\u00f3ria come\u00e7a com um nome.'}
      </Text>

      <Text style={styles.label}>
        Primeiro nome
      </Text>

      <View
        style={[
          styles.inputContainer,
          focused && styles.focused,
          isValid && styles.validInput,
        ]}
      >
        <UserIcon />

        <TextInput
          value={name}
          onChangeText={handleChange}
          placeholder="Seu primeiro nome"
          placeholderTextColor="#BDA6C9"
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="given-name"
          maxLength={MAX_LENGTH}
          accessibilityLabel="Primeiro nome"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType="done"
          onSubmitEditing={handleContinue}
          style={styles.input}
        />

        {isValid && (
          <Svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#DDB54A"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="m5 12 4 4L19 6" />
          </Svg>
        )}
      </View>

      <Text style={styles.counter}>
        {name.length}/{MAX_LENGTH}
      </Text>

      {name.trim().length > 0 && !isValid && (
        <Text style={styles.error}>
          {'Informe um nome v\u00e1lido com pelo menos 2 caracteres.'}
        </Text>
      )}

      {isValid && (
        <View style={styles.preview}>
          <Text style={styles.previewLabel}>
            {'Assim aparecer\u00e1 no seu perfil'}
          </Text>

          <Text style={styles.previewName}>
            {normalizedName}
          </Text>
        </View>
      )}

      <View style={styles.notice}>
        <Svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#DDB54A"
          strokeWidth={1.5}
          strokeLinecap="round"
        >
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 11v6M12 7v.1" />
        </Svg>

        <Text style={styles.noticeText}>
          {'Seu primeiro nome ser\u00e1 exibido no perfil. Confira antes de continuar.'}
        </Text>
      </View>

      <Pressable
        disabled={!isValid}
        onPress={handleContinue}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !isValid,
        }}
        style={({ pressed }) => [
          styles.button,
          !isValid && styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !isValid && styles.disabledText,
          ]}
        >
          Continuar
        </Text>
      </Pressable>
    </View>
  );
}

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, serif',
  default: 'serif',
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  userIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(221,181,74,0.45)',
    backgroundColor: 'rgba(221,181,74,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },

  title: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 42,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 30,
  },

  label: {
    color: '#F5E2B8',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 10,
    marginLeft: 4,
  },

  inputContainer: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.65)',
    borderRadius: 16,
    backgroundColor: 'rgba(25,10,45,0.45)',
    paddingHorizontal: 16,
    gap: 12,
  },

  focused: {
    borderColor: '#EAA2C8',
  },

  validInput: {
    borderColor: '#DDB54A',
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    color: '#FFF3F8',
    fontSize: 17,
    paddingVertical: 12,
  },

  counter: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 8,
  },

  error: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },

  preview: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(221,181,74,0.25)',
    backgroundColor: 'rgba(221,181,74,0.08)',
    padding: 18,
    marginTop: 20,
  },

  previewLabel: {
    color: '#CDBBD5',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 8,
  },

  previewName: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 28,
    textAlign: 'center',
  },

  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
    marginBottom: 28,
  },

  noticeText: {
    flex: 1,
    color: '#CDBBD5',
    fontSize: 12,
    lineHeight: 19,
  },

  button: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#28162E',
    fontSize: 15,
    fontWeight: '600',
  },

  disabledButton: {
    backgroundColor: 'rgba(234,162,200,0.30)',
  },

  disabledText: {
    color: '#BDA5BE',
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
});
