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

import Svg, {
  Path,
  Rect,
  Circle,
} from 'react-native-svg';
import { isValidEmail, normalizeEmail } from '../../../domain/contact';

interface EmailStepProps {
  onContinue: (
    email: string,
    password: string
  ) => Promise<void>;
}

type IconName =
  | 'mail'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'check';

function FieldIcon({
  name,
  color = '#E5C3DA',
}: {
  name: IconName;
  color?: string;
}) {
  return (
    <Svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'mail' && (
        <>
          <Rect
            x="3"
            y="5"
            width="18"
            height="14"
            rx="3"
          />
          <Path d="m3 7 9 6 9-6" />
        </>
      )}

      {name === 'lock' && (
        <>
          <Rect
            x="5"
            y="10"
            width="14"
            height="11"
            rx="3"
          />
          <Path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </>
      )}

      {(name === 'eye' ||
        name === 'eye-off') && (
        <>
          <Path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
          <Circle cx="12" cy="12" r="3" />

          {name === 'eye-off' && (
            <Path d="m3 3 18 18" />
          )}
        </>
      )}

      {name === 'check' && (
        <Path d="m5 12 4 4L19 6" />
      )}
    </Svg>
  );
}

export function EmailStep({
  onContinue,
}: EmailStepProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState('');

  const normalizedEmail = normalizeEmail(email);
  const validEmail = isValidEmail(email);

  const requirements = [
    {
      label: 'Mínimo de 8 caracteres',
      valid: password.length >= 8,
    },
    {
      label: 'Uma letra maiúscula',
      valid: /[A-Z]/.test(password),
    },
    {
      label: 'Um número',
      valid: /[0-9]/.test(password),
    },
    {
      label: 'Um caractere especial',
      valid: /[^a-zA-Z0-9\s]/.test(password),
    },
    {
      label: 'As senhas coincidem',
      valid:
        password.length > 0 &&
        password === confirm,
    },
  ];

  const isValid =
    validEmail &&
    requirements.every(
      (requirement) => requirement.valid
    );

  async function handleContinue() {
    if (!isValid || loading) {
      return;
    }

    setLoading(true);
    setMessage('');

    Keyboard.dismiss();

    try {
      await onContinue(
        normalizedEmail,
        password
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível continuar.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Proteja sua conta
      </Text>

      <Text style={styles.description}>
        {'Crie suas credenciais para acessar seu universo sempre que quiser.'}
      </Text>

      <Text style={styles.label}>
        E-mail
      </Text>

      <View
        style={[
          styles.inputContainer,
          validEmail && styles.validInput,
        ]}
      >
        <FieldIcon name="mail" />

        <TextInput
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setMessage('');
          }}
          placeholder="Seu e-mail"
          placeholderTextColor="#BDA6C9"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          accessibilityLabel="E-mail"
          editable={!loading}
          style={styles.input}
        />

        {validEmail && (
          <FieldIcon
            name="check"
            color="#DDB54A"
          />
        )}
      </View>

      {email.length > 0 && !validEmail && (
        <Text style={styles.error}>
          Informe um e-mail válido.
        </Text>
      )}

      <Text style={styles.label}>
        Senha
      </Text>

      <View style={styles.inputContainer}>
        <FieldIcon name="lock" />

        <TextInput
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setMessage('');
          }}
          placeholder="Crie uma senha"
          placeholderTextColor="#BDA6C9"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          accessibilityLabel="Senha"
          editable={!loading}
          style={styles.input}
        />

        <Pressable
          onPress={() =>
            setShowPassword(!showPassword)
          }
          accessibilityRole="button"
          accessibilityLabel={
            showPassword
              ? 'Ocultar senha'
              : 'Mostrar senha'
          }
          hitSlop={10}
        >
          <FieldIcon
            name={
              showPassword
                ? 'eye'
                : 'eye-off'
            }
          />
        </Pressable>
      </View>

      <Text style={styles.label}>
        Confirmar senha
      </Text>

      <View style={styles.inputContainer}>
        <FieldIcon name="lock" />

        <TextInput
          value={confirm}
          onChangeText={(value) => {
            setConfirm(value);
            setMessage('');
          }}
          placeholder="Repita sua senha"
          placeholderTextColor="#BDA6C9"
          secureTextEntry={!showConfirm}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          accessibilityLabel="Confirmar senha"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleContinue}
          style={styles.input}
        />

        <Pressable
          onPress={() =>
            setShowConfirm(!showConfirm)
          }
          accessibilityRole="button"
          accessibilityLabel={
            showConfirm
              ? 'Ocultar confirmação'
              : 'Mostrar confirmação'
          }
          hitSlop={10}
        >
          <FieldIcon
            name={
              showConfirm
                ? 'eye'
                : 'eye-off'
            }
          />
        </Pressable>
      </View>

      <View style={styles.requirements}>
        {requirements.map((requirement) => (
          <View
            key={requirement.label}
            style={styles.requirement}
          >
            <View
              style={[
                styles.indicator,
                requirement.valid &&
                  styles.validIndicator,
              ]}
            >
              {requirement.valid && (
                <Svg
                  width={12}
                  height={12}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#28162E"
                  strokeWidth={3}
                >
                  <Path d="m5 12 4 4L19 6" />
                </Svg>
              )}
            </View>

            <Text
              style={[
                styles.requirementText,
                requirement.valid &&
                  styles.validText,
              ]}
            >
              {requirement.label}
            </Text>
          </View>
        ))}
      </View>

      {message !== '' && (
        <Text
          accessibilityLiveRegion="polite"
          style={styles.message}
        >
          {message}
        </Text>
      )}

      <Pressable
        disabled={!isValid || loading}
        onPress={handleContinue}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !isValid || loading,
        }}
        style={({ pressed }) => [
          styles.button,
          (!isValid || loading) &&
            styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !isValid && styles.disabledText,
          ]}
        >
          {loading
            ? 'Aguarde...'
            : 'Continuar'}
        </Text>
      </Pressable>

      <Text style={styles.security}>
        {'Suas informa\u00e7\u00f5es s\u00e3o privadas.'}
      </Text>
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

  title: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 30,
    lineHeight: 40,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },

  label: {
    color: '#F5E2B8',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 12,
    marginLeft: 4,
  },

  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.65)',
    borderRadius: 16,
    backgroundColor: 'rgba(25,10,45,0.45)',
    paddingHorizontal: 14,
    gap: 12,
  },

  validInput: {
    borderColor: '#DDB54A',
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    color: '#FFF3F8',
    fontSize: 15,
    paddingVertical: 10,
  },

  requirements: {
    gap: 9,
    marginTop: 20,
    marginBottom: 24,
  },

  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  indicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#B3A1BC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  validIndicator: {
    backgroundColor: '#DDB54A',
    borderColor: '#DDB54A',
  },

  requirementText: {
    color: '#B3A1BC',
    fontSize: 12,
  },

  validText: {
    color: '#F5E2B8',
  },

  error: {
    color: '#F5B8CE',
    fontSize: 12,
    marginTop: 7,
  },

  message: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },

  button: {
    minHeight: 56,
    backgroundColor: '#EAA2C8',
    borderRadius: 30,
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

  security: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 16,
  },
});
