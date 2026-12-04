import { useState } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';

import Svg, { Path, Circle } from 'react-native-svg';

interface TermsStepProps {
  onContinue: () => void;
}

const RULES = [
  {
    icon: 'user',
    title: 'Seja voce mesmo',
    description:
      'Utilize informacoes verdadeiras e fotos suas.',
  },
  {
    icon: 'heart',
    title: 'Respeite as diferencas',
    description:
      'Trate todas as pessoas com respeito, independentemente de suas escolhas.',
  },
  {
    icon: 'shield',
    title: 'Proteja sua privacidade',
    description:
      'Evite compartilhar dados pessoais ou financeiros com desconhecidos.',
  },
  {
    icon: 'ban',
    title: 'Nao pratique assedio',
    description:
      'Nao toleramos ameacas, discriminacao, violencia ou abuso.',
  },
  {
    icon: 'flag',
    title: 'Ajude nossa comunidade',
    description:
      'Denuncie perfis falsos e comportamentos inadequados.',
  },
];

function RuleIcon({ name }: { name: string }) {
  return (
    <Svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#DDB54A"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'user' && (
        <>
          <Circle cx="10" cy="7" r="4" />
          <Path d="M2 21v-3a5 5 0 0 1 5-5h6a5 5 0 0 1 4 2" />
          <Path d="m16 19 2 2 4-5" />
        </>
      )}

      {name === 'heart' && (
        <Path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
      )}

      {name === 'shield' && (
        <>
          <Path d="M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z" />
          <Path d="m8 12 3 3 5-6" />
        </>
      )}

      {name === 'ban' && (
        <>
          <Circle cx="12" cy="12" r="9" />
          <Path d="m6 6 12 12" />
        </>
      )}

      {name === 'flag' && (
        <>
          <Path d="M5 22V3" />
          <Path d="M5 4c5-5 9 5 15 0v12c-6 5-10-5-15 0" />
        </>
      )}
    </Svg>
  );
}

function Acceptance({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onChange}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.acceptance}
    >
      <View
        style={[
          styles.checkbox,
          checked && styles.checked,
        ]}
      >
        {checked && (
          <Svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#28162E"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="m5 12 4 4L19 6" />
          </Svg>
        )}
      </View>

      <Text style={styles.acceptanceText}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TermsStep({
  onContinue,
}: TermsStepProps) {
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [community, setCommunity] = useState(false);

  const isValid = terms && privacy && community;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Bem-vindo ao nosso universo
      </Text>

      <Text style={styles.description}>
        Toda conexao comeca com respeito.
      </Text>

      <View style={styles.rules}>
        {RULES.map((rule) => (
          <View
            key={rule.icon}
            style={styles.rule}
          >
            <View style={styles.iconContainer}>
              <RuleIcon name={rule.icon} />
            </View>

            <View style={styles.ruleContent}>
              <Text style={styles.ruleTitle}>
                {rule.title}
              </Text>

              <Text style={styles.ruleDescription}>
                {rule.description}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.divider} />

      {__DEV__ && (
        <Text style={styles.testNotice}>
          MODO DE TESTE: documentos legais
          definitivos ainda em elaboracao.
        </Text>
      )}

      <View style={styles.acceptances}>
        <Acceptance
          checked={terms}
          onChange={() => setTerms(!terms)}
          label="Aceito os Termos de Uso."
        />

        <Acceptance
          checked={privacy}
          onChange={() => setPrivacy(!privacy)}
          label="Li a Politica de Privacidade."
        />

        <Acceptance
          checked={community}
          onChange={() => setCommunity(!community)}
          label="Concordo com as Diretrizes da Comunidade."
        />
      </View>

      <Pressable
        disabled={!isValid || !__DEV__}
        onPress={() => {
          if (isValid && __DEV__) {
            onContinue();
          }
        }}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !isValid || !__DEV__,
        }}
        style={({ pressed }) => [
          styles.button,
          (!isValid || !__DEV__) &&
            styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            (!isValid || !__DEV__) &&
              styles.disabledText,
          ]}
        >
          Concordar e continuar
        </Text>
      </Pressable>

      <Text style={styles.footer}>
        Seu universo. Sua historia. Sua conexao.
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
    fontSize: 29,
    lineHeight: 38,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 26,
  },

  rules: {
    gap: 18,
  },

  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(221,181,74,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(221,181,74,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ruleContent: {
    flex: 1,
  },

  ruleTitle: {
    color: '#F5E2B8',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },

  ruleDescription: {
    color: '#CDBBD5',
    fontSize: 12,
    lineHeight: 18,
  },

  divider: {
    height: 1,
    backgroundColor: 'rgba(234,162,200,0.25)',
    marginVertical: 24,
  },

  testNotice: {
    color: '#DDB54A',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
  },

  acceptances: {
    gap: 12,
    marginBottom: 24,
  },

  acceptance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 36,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checked: {
    backgroundColor: '#DDB54A',
    borderColor: '#DDB54A',
  },

  acceptanceText: {
    flex: 1,
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 20,
  },

  button: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  buttonText: {
    color: '#28162E',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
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

  footer: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 18,
  },
});
