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

import Svg, { Path } from 'react-native-svg';
import { formatBrazilianPhone, isValidBrazilianPhone, normalizeBrazilianPhone } from '../../../domain/contact';

interface PhoneStepProps {
  onContinue: (phone: string) => void;
}

const formatPhone = formatBrazilianPhone;

export function PhoneStep({
  onContinue,
}: PhoneStepProps) {
  const [phone, setPhone] = useState('');
  const [focused, setFocused] = useState(false);

  const digits = phone.replace(/\D/g, '');

  const isValid = isValidBrazilianPhone(phone);

  function handleChange(value: string) {
    let clean = value.replace(/\D/g, '');

    if (clean.length === 13 && clean.startsWith('55')) {
      clean = clean.slice(2);
    }

    setPhone(formatPhone(clean));
  }

  function handleContinue() {
    if (!isValid) {
      return;
    }

    Keyboard.dismiss();

    onContinue(normalizeBrazilianPhone(phone) as string);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {'Qual \u00e9 o seu n\u00famero?'}
      </Text>

      <Text style={styles.description}>
        {'Enviaremos um c\u00f3digo de confirma\u00e7\u00e3o para verificar seu celular.'}
      </Text>

      <Text style={styles.label}>
        {'N\u00famero de celular'}
      </Text>

      <View
        style={[
          styles.phoneContainer,
          focused && styles.focused,
          isValid && styles.valid,
        ]}
      >
        <View style={styles.country}>
          <Text style={styles.flag}>
            {'\uD83C\uDDE7\uD83C\uDDF7'}
          </Text>

          <Text style={styles.ddi}>
            +55
          </Text>
        </View>

        <View style={styles.separator} />

        <TextInput
          value={phone}
          onChangeText={handleChange}
          placeholder="(00) 00000-0000"
          placeholderTextColor="#BDA6C9"
          keyboardType="phone-pad"
          autoComplete="tel-national"
          accessibilityLabel="Número de celular"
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
            <Path d="M5 12l4 4L19 6" />
          </Svg>
        )}
      </View>

      {digits.length === 11 && !isValid && (
        <Text style={styles.error}>
          {'Informe um n\u00famero de celular v\u00e1lido.'}
        </Text>
      )}

      <View style={styles.security}>
        <Svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#DDB54A"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z" />
          <Path d="M8 12l3 3 5-6" />
        </Svg>

        <Text style={styles.securityText}>
          {'Seu n\u00famero de celular n\u00e3o ser\u00e1 exibido no seu perfil.'}
        </Text>
      </View>

      <Pressable
        disabled={!isValid}
        onPress={handleContinue}
        accessibilityRole="button"
        accessibilityState={{ disabled: !isValid }}
        style={({ pressed }) => [
          styles.button,
          !isValid && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !isValid && styles.disabledText,
          ]}
        >
          {'Enviar c\u00f3digo'}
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

  title: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 42,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 14,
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

  phoneContainer: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.65)',
    borderRadius: 16,
    backgroundColor: 'rgba(25,10,45,0.45)',
    paddingHorizontal: 14,
    gap: 12,
  },

  focused: {
    borderColor: '#EAA2C8',
  },

  valid: {
    borderColor: '#DDB54A',
  },

  country: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  flag: {
    fontSize: 22,
  },

  ddi: {
    color: '#FFF3F8',
    fontSize: 15,
    fontWeight: '500',
  },

  separator: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(234,162,200,0.35)',
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    color: '#FFF3F8',
    fontSize: 16,
    paddingVertical: 12,
  },

  security: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
    marginBottom: 28,
  },

  securityText: {
    flex: 1,
    color: '#CDBBD5',
    fontSize: 12,
    lineHeight: 19,
  },

  error: {
    color: '#F5B8CE',
    fontSize: 12,
    marginTop: 10,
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

  disabled: {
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
