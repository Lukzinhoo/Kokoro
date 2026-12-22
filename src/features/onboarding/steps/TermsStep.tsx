import { useState } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

import { useRouter } from 'expo-router';

import { LEGAL } from '../../../domain/legal';

import Svg, { Path, Circle } from 'react-native-svg';

interface TermsStepProps {
  onContinue: () => void;
}

const RULES = [
  {
    icon: 'user',
    title: 'Seja você mesmo',
    description:
      'Utilize informações verdadeiras e fotos suas.',
  },
  {
    icon: 'heart',
    title: 'Respeite as diferenças',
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
    title: 'Não pratique assédio',
    description:
      'Não toleramos ameaças, discriminação, violência ou abuso.',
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
      stroke="#FFFFFF"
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
            stroke="#FFFFFF"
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
  const router = useRouter();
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
        Toda conexão começa com respeito.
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

      <View style={styles.links}>
        {(['terms', 'privacy', 'community'] as const).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="link"
            onPress={() =>
              router.push({
                pathname: '/legal/[document]',
                params: { document: id },
              })
            }
            style={styles.link}
          >
            <Text style={styles.linkText}>Ler {LEGAL[id].title}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.acceptances}>
        <Acceptance
          checked={terms}
          onChange={() => setTerms(!terms)}
          label="Aceito os Termos de Uso."
        />

        <Acceptance
          checked={privacy}
          onChange={() => setPrivacy(!privacy)}
          label="Li a Política de Privacidade."
        />

        <Acceptance
          checked={community}
          onChange={() => setCommunity(!community)}
          label="Concordo com as Diretrizes da Comunidade."
        />
      </View>

      <Pressable
        disabled={!isValid}
        onPress={() => {
          if (isValid) {
            onContinue();
          }
        }}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !isValid,
        }}
        style={({ pressed }) => [
          styles.button,
          !isValid &&
            styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !isValid &&
              styles.disabledText,
          ]}
        >
          Concordar e continuar
        </Text>
      </Pressable>

      <Text style={styles.footer}>
        Seu universo. Sua história. Sua conexão.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '800',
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
    backgroundColor: 'rgba(255,111,163,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,111,163,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ruleContent: {
    flex: 1,
  },

  ruleTitle: {
    color: '#FFFFFF',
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
    backgroundColor: 'rgba(255,111,163,0.25)',
    marginVertical: 24,
  },

  links: {
    gap: 2,
    marginBottom: 10,
  },

  link: {
    minHeight: 40,
    justifyContent: 'center',
  },

  linkText: {
    color: '#FF9DBF',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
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
    borderColor: '#FF6FA3',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checked: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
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
    backgroundColor: '#D6245F',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },

  disabledButton: {
    backgroundColor: 'rgba(255,111,163,0.30)',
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
