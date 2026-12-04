import {
  useEffect,
  useRef,
  type ReactNode,
} from 'react';

import {
  Animated,
  Easing,
  View,
  Text,

  Pressable,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';

import Svg, { Path } from 'react-native-svg';

import {
  useReducedMotion,
} from 'react-native-reanimated';

// ==========================================
// TIPOS
// ==========================================

export type SearchPreference =
  | 'men'
  | 'women'
  | 'everyone';

export type SexualOrientation =
  | 'heterosexual'
  | 'homosexual'
  | 'bisexual'
  | 'other';

export type RelationshipIntention =
  | 'serious'
  | 'casual'
  | 'friendship'
  | 'discovering';

export interface ConnectionPreferences {
  searchPreference: SearchPreference | '';
  orientation: SexualOrientation | '';
  customOrientation: string;
  showOrientation: boolean;
  intention: RelationshipIntention | '';
}

interface ConnectionBuilderStepProps {
  step: number;
  connection: ConnectionPreferences;
  onChange: (
    connection: ConnectionPreferences
  ) => void;
  onNext: () => void;
  onReveal?: () => void;
}

// ==========================================
// OPCOES
// ==========================================

const SEARCH_OPTIONS: {
  value: SearchPreference;
  label: string;
}[] = [
  { value: 'men', label: 'Homens' },
  { value: 'women', label: 'Mulheres' },
  { value: 'everyone', label: 'Todos' },
];



const INTENTIONS: {
  value: RelationshipIntention;
  label: string;
}[] = [
  {
    value: 'serious',
    label: 'Relacionamento sério',
  },
  {
    value: 'casual',
    label: 'Algo casual',
  },
  {
    value: 'friendship',
    label: 'Novas amizades',
  },
  {
    value: 'discovering',
    label: 'Ainda estou descobrindo',
  },
];

// ==========================================
// ANIMACAO
// ==========================================

function Reveal({
  children,
}: {
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();

  const opacity = useRef(
    new Animated.Value(
      reducedMotion ? 1 : 0
    )
  ).current;

  const translateY = useRef(
    new Animated.Value(
      reducedMotion ? 0 : 16
    )
  ).current;

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(translateY, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, [
    opacity,
    translateY,
    reducedMotion,
  ]);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ translateY }],
      }}
    >
      {children}
    </Animated.View>
  );
}

// ==========================================
// ICONE DE CONFIRMACAO
// ==========================================

function CheckIcon({
  color = '#EAA2C8',
  size = 22,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="m5 12 4 4L19 6" />
    </Svg>
  );
}

// ==========================================
// LISTA DE SELECAO UNICA
// ==========================================

function SelectionList<T extends string>({
  options,
  value,
  onSelect,
}: {
  options: {
    value: T;
    label: string;
  }[];
  value: T | '';
  onSelect: (value: T) => void;
}) {
  return (
    <View>
      {options.map((option) => {
        const selected =
          value === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() =>
              onSelect(option.value)
            }
            accessibilityRole="radio"
            accessibilityState={{
              checked: selected,
            }}
            style={({ pressed }) => [
              styles.option,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                selected &&
                  styles.selectedText,
              ]}
            >
              {option.label}
            </Text>

            {selected && <CheckIcon />}
          </Pressable>
        );
      })}
    </View>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export function ConnectionBuilderStep({
  step,
  connection,
  onChange,
  onNext,
  onReveal,
}: ConnectionBuilderStepProps) {
  const validPreference =
    connection.searchPreference !== '';

  const canContinue =
    validPreference &&
    (
      step < 10 ||
      connection.intention !== ''
    );

  function handleContinue() {
    if (!canContinue) {
      return;
    }

    Keyboard.dismiss();

    onChange({
      ...connection,
      customOrientation:
        connection.orientation === 'other'
          ? connection.customOrientation.trim()
          : '',
    });

    onNext();
  }

  return (
    <View style={styles.container}>

      {/* CABECALHO */}

      <Text style={styles.chapter}>
        {'第二章  •  CAPÍTULO 02'}
      </Text>

      <Text style={styles.title}>
        Sua conexão
      </Text>

      <Text style={styles.description}>
        Em tantos universos, talvez alguém
        esteja procurando por você.
      </Text>

      {/* PREFERENCIA DE BUSCA */}

      <Reveal>
        <View style={styles.section}>
          <Text style={styles.question}>
            Quem você deseja conhecer?
          </Text>

          <SelectionList
            options={SEARCH_OPTIONS}
            value={
              connection.searchPreference
            }
            onSelect={(searchPreference) =>
              onChange({
                ...connection,
                searchPreference,
              })
            }
          />

          <Text style={styles.hint}>
            Você poderá alterar essa
            preferência posteriormente.
          </Text>
        </View>
      </Reveal>

      {/* INTENCOES */}

      {step >= 10 && (
        <Reveal>
          <View
            style={styles.section}
            onLayout={() => onReveal?.()}
          >
            <Text style={styles.question}>
              O que você está buscando?
            </Text>

            <SelectionList
              options={INTENTIONS}
              value={connection.intention}
              onSelect={(intention) =>
                onChange({
                  ...connection,
                  intention,
                })
              }
            />
          </View>
        </Reveal>
      )}

      {/* BOTAO PRINCIPAL */}

      <Pressable
        disabled={!canContinue}
        onPress={handleContinue}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !canContinue,
        }}
        style={({ pressed }) => [
          styles.button,
          !canContinue &&
            styles.disabledButton,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            !canContinue &&
              styles.disabledText,
          ]}
        >
          {step === 10
            ? 'Próximo capítulo'
            : 'CONTINUAR'}
        </Text>
      </Pressable>

      

      <Text style={styles.footer}>
        Cada conexão é o início de uma
        nova história.
      </Text>
    </View>
  );
}

// ==========================================
// ESTILOS
// ==========================================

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

  chapter: {
    color: '#EAA2C8',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2.5,
    textAlign: 'center',
    marginBottom: 12,
  },

  title: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 44,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 32,
  },

  section: {
    marginBottom: 30,
  },

  question: {
    color: '#F5E2B8',
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '500',
    marginBottom: 14,
  },

  option: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor:
      'rgba(229,220,235,0.12)',
    paddingHorizontal: 4,
    paddingVertical: 14,
  },

  optionText: {
    color: '#E5DCEB',
    fontSize: 15,
    flex: 1,
  },

  selectedText: {
    color: '#EAA2C8',
    fontWeight: '600',
  },

  hint: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 12,
  },

  customSection: {
    marginTop: 22,
  },

  label: {
    color: '#F5E2B8',
    fontSize: 13,
    marginBottom: 10,
  },

  inputContainer: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor:
      'rgba(234,162,200,0.55)',
    borderRadius: 14,
    backgroundColor:
      'rgba(25,10,45,0.45)',
    paddingHorizontal: 16,
    gap: 10,
  },

  validInput: {
    borderColor: '#DDB54A',
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    color: '#FFF3F8',
    fontSize: 15,
    paddingVertical: 12,
  },

  counter: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 8,
  },

  visibility: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    marginTop: 16,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checked: {
    backgroundColor: '#EAA2C8',
  },

  visibilityText: {
    flex: 1,
    color: '#E5DCEB',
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
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  disabledButton: {
    backgroundColor:
      'rgba(234,162,200,0.30)',
  },

  disabledText: {
    color: '#BDA5BE',
  },

  pressed: {
    opacity: 0.75,
  },

  skipButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },

  skipText: {
    color: '#CDBBD5',
    fontSize: 13,
  },

  footer: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 18,
  },
});

