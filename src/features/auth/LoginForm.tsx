import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Keyboard,
} from 'react-native';

import Svg, {
  Path,
  Rect,
  Circle,
} from 'react-native-svg';

import { api } from '../../data';
import { messageOf } from '../../data/errors';
import { ResetPassword } from './ResetPassword';

type IconName = 'mail' | 'lock' | 'eye' | 'eye-off' | 'back';

interface LoginFormProps {
  onBack: () => void;
}

function FormIcon({ name }: { name: IconName }) {
  const color = '#E5C3DA';

  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'mail' && (
        <>
          <Rect x="2" y="4" width="20" height="16" rx="3" />
          <Path d="M3 6l9 7 9-7" />
        </>
      )}

      {name === 'lock' && (
        <>
          <Rect x="4" y="10" width="16" height="12" rx="3" />
          <Path d="M8 10V6a4 4 0 018 0v4" />
          <Path d="M12 15v3" />
        </>
      )}

      {(name === 'eye' || name === 'eye-off') && (
        <>
          <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <Circle cx="12" cy="12" r="3" />
          {name === 'eye-off' && <Path d="M3 3l18 18" />}
        </>
      )}

      {name === 'back' && (
        <Path d="M19 12H5m7-7-7 7 7 7" />
      )}
    </Svg>
  );
}

export function LoginForm({ onBack }: LoginFormProps) {
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [recovering, setRecovering] = useState(false);

  async function handleLogin() {
    if (busy) {
      return;
    }
    setMessage('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Informe um e-mail v\u00e1lido.');
      return;
    }

    if (!password) {
      setMessage('Informe sua senha.');
      return;
    }

    Keyboard.dismiss();
    setBusy(true);

    try {
      // A tela muda sozinha quando a sessão começa.
      await api.signIn(email.trim().toLowerCase(), password);
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  if (recovering) {
    return (
      <ResetPassword
        initialEmail={email}
        onClose={() => setRecovering(false)}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={styles.backButton}
        >
          <FormIcon name="back" />
        </Pressable>

        <Text style={styles.title}>
          Entrar
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <FormIcon name="mail" />

          <TextInput
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setMessage('');
            }}
            placeholder="E-mail"
            placeholderTextColor="#C9AECF"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            accessibilityLabel="E-mail"
            style={styles.input}
          />
        </View>

        <View style={styles.inputContainer}>
          <FormIcon name="lock" />

          <TextInput
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setMessage('');
            }}
            placeholder="Senha"
            placeholderTextColor="#C9AECF"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            accessibilityLabel="Senha"
            onSubmitEditing={handleLogin}
            style={styles.input}
          />

          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            accessibilityRole="button"
            accessibilityLabel={
              showPassword ? 'Ocultar senha' : 'Mostrar senha'
            }
            hitSlop={8}
          >
            <FormIcon
              name={showPassword ? 'eye' : 'eye-off'}
            />
          </Pressable>
        </View>

        <Pressable
          onPress={() => setRecovering(true)}
          accessibilityRole="button"
          style={styles.forgotButton}
        >
          <Text style={styles.forgotText}>
            Esqueci minha senha
          </Text>
        </Pressable>

        {message !== '' && (
          <Text
            accessibilityLiveRegion="polite"
            style={styles.message}
          >
            {message}
          </Text>
        )}

        <Pressable
          onPress={handleLogin}
          disabled={busy}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          style={({ pressed }) => [
            styles.loginButton,
            busy && styles.loginDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.loginText}>
            {busy ? 'Entrando\u2026' : 'Entrar'}
          </Text>
        </Pressable>

        {api.mode === 'demo' && (
          <Text style={styles.localNotice}>
            Demonstração: entre com o e-mail e a senha criados neste
            aparelho.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  header: {
    position: 'relative',
    justifyContent: 'center',
    marginBottom: 20,
  },

  backButton: {
    position: 'absolute',
    left: 0,
    zIndex: 1,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 44,
    fontStyle: 'italic',
    textAlign: 'center',
  },

  form: {
    gap: 12,
  },

  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,111,163, 0.75)',
    borderRadius: 16,
    backgroundColor: 'rgba(29,26,37, 0.40)',
    paddingHorizontal: 16,
    gap: 12,
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    color: '#FFF3F8',
    fontSize: 15,
    paddingVertical: 10,
  },

  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 36,
    justifyContent: 'center',
  },

  forgotText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },

  message: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },

  loginButton: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#D6245F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },

  loginText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  loginDisabled: {
    opacity: 0.55,
  },

  localNotice: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
});
