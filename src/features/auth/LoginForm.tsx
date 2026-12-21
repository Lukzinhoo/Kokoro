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

import { loginLocal } from '../../services/localAuth';
import { useKokoroStore } from '../../store/useKokoroStore';

type IconName = 'mail' | 'lock' | 'eye' | 'eye-off' | 'back';

interface LoginFormProps {
  onBack: () => void;
  onSuccess: () => void;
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

export function LoginForm({ onBack, onSuccess }: LoginFormProps) {
  const setSessionEmail = useKokoroStore(
    (state) => state.setSessionEmail
  );
  const hasProfile = useKokoroStore((state) => state.profile !== null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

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
      const result = await loginLocal(email, password);

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      if (!hasProfile) {
        setMessage(
          'Conta encontrada, mas o perfil n\u00e3o foi conclu\u00eddo neste aparelho. Crie a conta novamente para terminar o cadastro.'
        );
        return;
      }

      setSessionEmail(result.email);
      onSuccess();
    } catch {
      setMessage('N\u00e3o foi poss\u00edvel entrar. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  function handleRecovery() {
    setMessage(
      'Nesta fase a conta fica s\u00f3 neste aparelho, sem servidor: n\u00e3o h\u00e1 recupera\u00e7\u00e3o de senha por e-mail.'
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
          onPress={handleRecovery}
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

        <Text style={styles.localNotice}>
          Conta local: entre com o e-mail e a senha criados neste
          aparelho.
        </Text>
      </View>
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
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 44,
    fontStyle: 'italic',
    textAlign: 'center',
    textShadowColor: 'rgba(221, 181, 74, 0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },

  form: {
    gap: 12,
  },

  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(234, 162, 200, 0.75)',
    borderRadius: 16,
    backgroundColor: 'rgba(25, 10, 45, 0.40)',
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
    color: '#DDB54A',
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
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },

  loginText: {
    color: '#28162E',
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
