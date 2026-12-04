import {
  useEffect,
  useRef,
} from 'react';

import {
  Animated,
  Easing,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Keyboard,
  Platform,
} from 'react-native';

import Svg, {
  Path,
  Circle,
} from 'react-native-svg';

import { useReducedMotion } from 'react-native-reanimated';

import type {
  UniversePreferences,
} from './UniverseBuilderStep';

type LifestyleField =
  | 'exercise'
  | 'drinking'
  | 'smoking'
  | 'pets'
  | 'bio';

interface LifestyleStepProps {
  step: number;
  universe: UniversePreferences;
  onChange: (universe: UniversePreferences) => void;
  onNext: () => void;
  onReveal?: () => void;
}

interface Question {
  field: LifestyleField;
  title: string;
  description: string;
  options: {
    value: string;
    label: string;
  }[];
}

const QUESTIONS: Question[] = [
  {
    field: 'exercise',
    title: 'Você pratica atividade física?',
    description: 'Como é a sua rotina de exercícios?',
    options: [
      { value: 'daily', label: 'Todos os dias' },
      { value: 'frequently', label: 'Frequentemente' },
      { value: 'sometimes', label: 'Às vezes' },
      { value: 'never', label: 'Não pratico' },
    ],
  },
  {
    field: 'drinking',
    title: 'Você consome bebidas alcoólicas?',
    description: 'Escolha a opção que combina com você.',
    options: [
      { value: 'socially', label: 'Socialmente' },
      { value: 'occasionally', label: 'Ocasionalmente' },
      { value: 'frequently', label: 'Frequentemente' },
      { value: 'never', label: 'Não bebo' },
    ],
  },
  {
    field: 'smoking',
    title: 'Você fuma?',
    description: 'Conte um pouco sobre seus hábitos.',
    options: [
      { value: 'never', label: 'Não fumo' },
      { value: 'socially', label: 'Socialmente' },
      { value: 'frequently', label: 'Frequentemente' },
      { value: 'quitting', label: 'Estou tentando parar' },
    ],
  },
  {
    field: 'pets',
    title: 'Você tem animais de estimação?',
    description: 'Você pode selecionar mais de uma opção.',
    options: [
      { value: 'dog', label: 'Cachorro' },
      { value: 'cat', label: 'Gato' },
      { value: 'other', label: 'Outros animais' },
      { value: 'none', label: 'Não tenho' },
      { value: 'want', label: 'Gostaria de ter' },
    ],
  },
  {
    field: 'bio',
    title: 'Conte um pouco sobre você',
    description: 'Toda história merece ser contada.',
    options: [],
  },
];

function LifestyleIcon({
  field,
}: {
  field: LifestyleField;
}) {
  return (
    <Svg
      width={34}
      height={34}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#DDB54A"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {field === 'exercise' && (
        <>
          <Path d="M6 5v14M18 5v14" />
          <Path d="M3 8v8M21 8v8" />
          <Path d="M6 12h12M1 12h2M21 12h2" />
        </>
      )}

      {field === 'drinking' && (
        <>
          <Path d="M8 3h8l2 7a6 6 0 0 1-12 0l2-7Z" />
          <Path d="M6 10h12M12 16v5M8 21h8" />
        </>
      )}

      {field === 'smoking' && (
        <>
          <Path d="M3 14h18v4H3zM16 14v4" />
          <Path d="M17 10c0-2 3-2 3-4" />
          <Path d="M13 10c0-2 3-2 3-5" />
        </>
      )}

      {field === 'pets' && (
        <>
          <Circle cx="5" cy="8" r="2" />
          <Circle cx="10" cy="5" r="2" />
          <Circle cx="15" cy="5" r="2" />
          <Circle cx="20" cy="8" r="2" />
          <Path d="M12 11c-3 0-7 4-7 7 0 4 5 2 7 1 2 1 7 3 7-1 0-3-4-7-7-7Z" />
        </>
      )}

      {field === 'bio' && (
        <>
          <Path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2" />
          <Path d="M12 6c3-3 7-3 10-2v15c-4-1-7-1-10 2V6Z" />
        </>
      )}
    </Svg>
  );
}

function CheckIcon() {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#EAA2C8"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="m5 12 4 4L19 6" />
    </Svg>
  );
}

export function LifestyleStep({
  step,
  universe,
  onChange,
  onNext,
  onReveal,
}: LifestyleStepProps) {
  const index = Math.max(
    0,
    Math.min(step - 14, QUESTIONS.length - 1)
  );

  const question = QUESTIONS[index];
  const field = question.field;

  const reducedMotion = useReducedMotion();

  const opacity = useRef(
    new Animated.Value(1)
  ).current;

  const translateY = useRef(
    new Animated.Value(0)
  ).current;

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    opacity.setValue(0);
    translateY.setValue(16);

    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, [
    step,
    reducedMotion,
    opacity,
    translateY,
  ]);

  function isSelected(value: string) {
    if (field === 'pets') {
      return universe.pets.includes(value);
    }

    return universe[field] === value;
  }

  function selectOption(value: string) {
    if (field === 'bio') return;

    if (field === 'pets') {
      const current = universe.pets;

      const exclusive = ['none', 'want'];

      let pets: string[];

      if (current.includes(value)) {
        pets = current.filter(
          (item) => item !== value
        );
      } else if (exclusive.includes(value)) {
        pets = [value];
      } else {
        pets = [
          ...current.filter(
            (item) => !exclusive.includes(item)
          ),
          value,
        ];
      }

      onChange({
        ...universe,
        pets,
      });

      return;
    }

    onChange({
      ...universe,
      [field]:
        universe[field] === value
          ? ''
          : value,
    });
  }

  function handleContinue() {
    Keyboard.dismiss();

    if (field === 'bio') {
      onChange({
        ...universe,
        bio: universe.bio.trim(),
      });
    }

    onNext();
  }

  function handleSkip() {
    Keyboard.dismiss();

    if (field === 'pets') {
      onChange({
        ...universe,
        pets: [],
      });
    } else {
      onChange({
        ...universe,
        [field]: '',
      });
    }

    onNext();
  }

  function handleInputFocus() {
    if (Platform.OS === 'web') {
      const element = document.activeElement;

      setTimeout(() => {
        if (
          element instanceof HTMLElement &&
          document.activeElement === element
        ) {
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
      }, 350);

      return;
    }

    onReveal?.();
  }

  const hasAnswer =
    field === 'pets'
      ? universe.pets.length > 0
      : universe[field].trim().length > 0;

  return (
    <View style={styles.container}>
      <Text style={styles.chapter}>
        {'第三章  •  CAPÍTULO 03'}
      </Text>

      <Text style={styles.title}>
        Seu universo
      </Text>

      <Text style={styles.subtitle}>
        Estilo de vida
      </Text>

      <View style={styles.progress}>
        {QUESTIONS.map((item, position) => (
          <View
            key={item.field}
            style={[
              styles.progressSegment,
              position <= index &&
                styles.activeSegment,
            ]}
          />
        ))}
      </View>

      <Text style={styles.counter}>
        {index + 1}/{QUESTIONS.length}
      </Text>

      <Animated.View
        style={{
          opacity,
          transform: [{ translateY }],
        }}
      >
        <View style={styles.iconContainer}>
          <LifestyleIcon field={field} />
        </View>

        <Text style={styles.question}>
          {question.title}
        </Text>

        <Text style={styles.description}>
          {question.description}
        </Text>

        {field === 'bio' ? (
          <View style={styles.bioSection}>
            <TextInput
              value={universe.bio}
              onChangeText={(bio) =>
                onChange({
                  ...universe,
                  bio,
                })
              }
              placeholder="Escreva um pouco sobre sua personalidade, seus sonhos e o que você gosta..."
              placeholderTextColor="#BDA6C9"
              accessibilityLabel="Sobre mim"
              multiline
              maxLength={500}
              textAlignVertical="top"
              onFocus={handleInputFocus}
              style={styles.bioInput}
            />

            <Text style={styles.characterCount}>
              {universe.bio.length}/500
            </Text>

            <Text style={styles.privacyHint}>
              Evite compartilhar telefone,
              endereço ou informações pessoais.
            </Text>
          </View>
        ) : (
          <View style={styles.options}>
            {question.options.map((option) => {
              const selected =
                isSelected(option.value);

              return (
                <Pressable
                  key={option.value}
                  onPress={() =>
                    selectOption(option.value)
                  }
                  accessibilityRole={
                    field === 'pets'
                      ? 'checkbox'
                      : 'radio'
                  }
                  accessibilityState={{
                    checked: selected,
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    selected &&
                      styles.selectedOption,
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

                  {selected ? (
                    <CheckIcon />
                  ) : (
                    <View style={styles.radio} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        <Pressable
          disabled={!hasAnswer}
          onPress={handleContinue}
          accessibilityRole="button"
          accessibilityState={{
            disabled: !hasAnswer,
          }}
          style={({ pressed }) => [
            styles.button,
            !hasAnswer &&
              styles.disabledButton,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              !hasAnswer &&
                styles.disabledButtonText,
            ]}
          >
            {field === 'bio'
              ? 'Próximo capítulo'
              : 'Continuar'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSkip}
          accessibilityRole="button"
          style={styles.skipButton}
        >
          <Text style={styles.skipText}>
            Pular por enquanto
          </Text>
        </Pressable>

        <Text style={styles.footer}>
          Sua história. Seu ritmo. Seu universo.
        </Text>
      </Animated.View>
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

  subtitle: {
    color: '#B3A1BC',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },

  progress: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },

  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 3,
    backgroundColor: 'rgba(234,162,200,0.20)',
  },

  activeSegment: {
    backgroundColor: '#DDB54A',
  },

  counter: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 22,
  },

  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: '#DDB54A',
    backgroundColor: 'rgba(221,181,74,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },

  question: {
    color: '#F5E2B8',
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '500',
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 28,
  },

  options: {
    gap: 12,
    marginBottom: 24,
  },

  option: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.40)',
    backgroundColor: 'rgba(25,10,45,0.45)',
  },

  selectedOption: {
    borderColor: '#EAA2C8',
    backgroundColor: 'rgba(234,162,200,0.15)',
  },

  optionText: {
    color: '#E5DCEB',
    fontSize: 15,
    flex: 1,
    marginRight: 12,
  },

  selectedText: {
    color: '#EAA2C8',
    fontWeight: '600',
  },

  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#B3A1BC',
  },

  bioSection: {
    marginBottom: 24,
  },

  bioInput: {
    minHeight: 180,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.55)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    color: '#FFF3F8',
    fontSize: 15,
    lineHeight: 24,
    padding: 16,
  },

  characterCount: {
    color: '#DDB54A',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 10,
  },

  privacyHint: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 12,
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

  disabledButtonText: {
    color: '#BDA5BE',
  },

  skipButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },

  skipText: {
    color: '#B3A1BC',
    fontSize: 13,
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  footer: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 14,
  },
});
