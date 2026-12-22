import { useEffect, useRef, useState, type ComponentRef } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';

import Svg, { Path } from 'react-native-svg';

interface VerificationStepProps {
  phone: string;
  channel?: 'phone' | 'email';
  realServiceConfigured?: boolean;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onChangePhone: () => void;
}

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');

  if (digits.length !== 13) {
    return phone;
  }

  return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
}

export function VerificationStep({
  phone,
  channel = 'phone',
  realServiceConfigured = false,
  onVerify,
  onResend,
  onChangePhone,
}: VerificationStepProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [remaining, setRemaining] = useState(RESEND_SECONDS);
  const [deadline, setDeadline] = useState(
    () => Date.now() + RESEND_SECONDS * 1000
  );

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');

  const busy = useRef(false);

  const isComplete = code.length === CODE_LENGTH;

  useEffect(() => {
    function updateTimer() {
      setRemaining(
        Math.max(
          0,
          Math.ceil((deadline - Date.now()) / 1000)
        )
      );
    }

    updateTimer();

    const timer = setInterval(updateTimer, 250);

    return () => clearInterval(timer);
  }, [deadline]);

  function handleChange(value: string) {
    setCode(
      value.replace(/\D/g, '').slice(0, CODE_LENGTH)
    );

    setMessage('');
  }

  async function handleVerify() {
    if (!isComplete || busy.current) {
      return;
    }

    busy.current = true;
    setLoading(true);
    setMessage('');

    Keyboard.dismiss();

    try {
      await onVerify(code);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível verificar o código.'
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function handleResend() {
    if (remaining > 0 || busy.current) {
      return;
    }

    busy.current = true;
    setResending(true);
    setMessage('');

    try {
      await onResend();

      setCode('');
      setRemaining(RESEND_SECONDS);
      setDeadline(
        Date.now() + RESEND_SECONDS * 1000
      );

      inputRef.current?.focus();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível reenviar o código.'
      );
    } finally {
      busy.current = false;
      setResending(false);
    }
  }

  const minutes = String(
    Math.floor(remaining / 60)
  ).padStart(2, '0');

  const seconds = String(
    remaining % 60
  ).padStart(2, '0');

  return (
    <View style={styles.container}>
      <View style={styles.securityIcon}>
        <Svg
          width={38}
          height={38}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#DDB54A"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z" />
          <Path d="M8 12l3 3 5-6" />
        </Svg>
      </View>

      <Text style={styles.title}>
        {channel === 'email' ? 'Confirme seu e-mail' : 'Confirme seu celular'}
      </Text>

      <Text style={styles.description}>
        {channel === 'email' ? 'Informe o código de 6 dígitos enviado para seu e-mail.' : 'Informe o código de 6 dígitos para verificar seu celular.'}
      </Text>

      <Text style={styles.phone}>
        {channel === 'email' ? phone : formatPhone(phone)}
      </Text>

      <Pressable
        disabled={loading || resending}
        onPress={() => {
          Keyboard.dismiss();
          onChangePhone();
        }}
        style={styles.changePhone}
      >
        <Text style={styles.changePhoneText}>
          {channel === 'email' ? 'Alterar e-mail' : 'Alterar número'}
        </Text>
      </Pressable>

      {!realServiceConfigured && (
        <View
          style={{
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: 'rgba(221,181,74,0.40)',
            backgroundColor: 'rgba(221,181,74,0.08)',
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              color: '#DDB54A',
              fontSize: 11,
              fontWeight: '600',
              textAlign: 'center',
            }}
          >
            MODO DE TESTE
          </Text>

          <Text
            style={{
              color: '#F5E2B8',
              fontSize: 12,
              textAlign: 'center',
              marginTop: 5,
            }}
          >
            {channel === 'email' ? 'Nenhum e-mail real enviado.' : 'Nenhum SMS real enviado.'}
            Use o código 123456.
          </Text>
        </View>
      )}

      <View style={styles.codeContainer}>
        <View
          pointerEvents="none"
          style={styles.codeRow}
        >
          {Array.from(
            { length: CODE_LENGTH },
            (_, index) => {
              const digit = code[index];

              const active =
                focused &&
                index === Math.min(
                  code.length,
                  CODE_LENGTH - 1
                );

              return (
                <View
                  key={index}
                  style={[
                    styles.codeBox,
                    digit && styles.filledBox,
                    active && styles.activeBox,
                  ]}
                >
                  <Text style={styles.codeDigit}>
                    {digit || '\u2013'}
                  </Text>
                </View>
              );
            }
          )}
        </View>

        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={handleChange}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          accessibilityLabel="Código de verificação"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleVerify}
          caretHidden
          editable={!loading && !resending}
          style={styles.hiddenInput}
        />
      </View>

      <Text style={styles.resendDescription}>
        {'N\u00e3o recebeu o c\u00f3digo?'}
      </Text>

      {remaining > 0 ? (
        <Text style={styles.timer}>
          {`Reenviar em ${minutes}:${seconds}`}
        </Text>
      ) : (
        <Pressable
          disabled={resending || loading}
          onPress={handleResend}
          style={styles.resendButton}
        >
          <Text style={styles.resendText}>
            {resending
              ? 'Reenviando...'
              : 'Reenviar código'}
          </Text>
        </Pressable>
      )}

      {message !== '' && (
        <Text
          accessibilityLiveRegion="polite"
          style={styles.message}
        >
          {message}
        </Text>
      )}

      <Pressable
        disabled={!isComplete || loading || resending}
        onPress={handleVerify}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          (!isComplete || loading || resending) &&
            styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !isComplete && styles.disabledText,
          ]}
        >
          {loading
            ? 'Verificando...'
            : 'Confirmar código'}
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

  securityIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(221,181,74,0.45)',
    backgroundColor: 'rgba(221,181,74,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 18,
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
    marginTop: 12,
  },

  phone: {
    color: '#DDB54A',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },

  changePhone: {
    alignSelf: 'center',
    paddingVertical: 10,
    marginBottom: 18,
  },

  changePhoneText: {
    color: '#CDBBD5',
    fontSize: 12,
    textDecorationLine: 'underline',
  },

  codeContainer: {
    position: 'relative',
    width: '100%',
  },

  codeRow: {
    flexDirection: 'row',
    gap: 8,
  },

  codeBox: {
    flex: 1,
    minWidth: 0,
    height: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.65)',
    backgroundColor: 'rgba(25,10,45,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  filledBox: {
    borderColor: '#DDB54A',
  },

  activeBox: {
    borderColor: '#DDB54A',
    borderWidth: 2,
    backgroundColor: 'rgba(221,181,74,0.10)',
  },

  codeDigit: {
    color: '#F5E2B8',
    fontSize: 24,
    fontWeight: '500',
  },

  hiddenInput: {
    ...StyleSheet.absoluteFill,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 16,
    padding: 0,
  },

  resendDescription: {
    color: '#CDBBD5',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
  },

  timer: {
    color: '#DDB54A',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },

  resendButton: {
    alignSelf: 'center',
    paddingVertical: 10,
    marginBottom: 16,
  },

  resendText: {
    color: '#DDB54A',
    fontSize: 13,
    fontWeight: '600',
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
});


