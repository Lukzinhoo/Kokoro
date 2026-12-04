import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  Animated,
  Easing,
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
  Circle,
  Rect,
} from 'react-native-svg';

import {
  useReducedMotion,
} from 'react-native-reanimated';

// ==========================================
// TIPOS
// ==========================================

export type Gender =
  | 'heterosexual'
  | 'homosexual'
  | 'bisexual'
  | 'other';

export interface ProfileBasics {
  firstName: string;
  birthDate: string;
  gender: Gender | '';
  customGender: string;
  showGender: boolean;
}

interface ProfileBuilderStepProps {
  step: number;
  profile: ProfileBasics;
  onChange: (profile: ProfileBasics) => void;
  onNext: () => void;
  onReveal?: () => void;
}

const GENDERS: {
  value: Gender;
  label: string;
}[] = [
  {
    value: 'heterosexual',
    label: 'Heterossexual',
  },
  {
    value: 'homosexual',
    label: 'Homossexual',
  },
  {
    value: 'bisexual',
    label: 'Bissexual',
  },
  {
    value: 'other',
    label: 'Outros',
  },
];

// ==========================================
// ANIMACAO DOS CAMPOS
// ==========================================

function Reveal({
  children,
}: {
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();

  const opacity = useRef(
    new Animated.Value(reducedMotion ? 1 : 0)
  ).current;

  const translateY = useRef(
    new Animated.Value(reducedMotion ? 0 : 18)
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
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, [opacity, translateY, reducedMotion]);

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
// ICONES
// ==========================================

function Icon({
  name,
  color = '#DDB54A',
  size = 22,
}: {
  name: 'user' | 'calendar' | 'check' | 'shield';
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
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'user' && (
        <>
          <Circle cx="12" cy="7" r="4" />
          <Path d="M4 22v-3a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3" />
        </>
      )}

      {name === 'calendar' && (
        <>
          <Rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="3"
          />
          <Path d="M7 3v4M17 3v4M3 10h18" />
        </>
      )}

      {name === 'check' && (
        <Path d="m5 12 4 4L19 6" />
      )}

      {name === 'shield' && (
        <>
          <Path d="M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z" />
          <Path d="m8 12 3 3 5-6" />
        </>
      )}
    </Svg>
  );
}

// ==========================================
// VALIDACOES
// ==========================================

function normalizeName(value: string) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFC');
}

function validateName(value: string) {
  const name = normalizeName(value);

  return (
    name.length >= 2 &&
    name.length <= 30 &&
    /^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+)*$/u.test(name)
  );
}

function formatDate(value: string) {
  const digits = value
    .replace(/\D/g, '')
    .slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 4) {
    return (
      digits.slice(0, 2) +
      '/' +
      digits.slice(2)
    );
  }

  return (
    digits.slice(0, 2) +
    '/' +
    digits.slice(2, 4) +
    '/' +
    digits.slice(4)
  );
}

function validateDate(value: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    return null;
  }

  const [day, month, year] = value
    .split('/')
    .map(Number);

  const today = new Date();

  if (
    year < 1900 ||
    year > today.getFullYear() ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const birth = new Date(
    year,
    month - 1,
    day
  );

  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day ||
    birth > today
  ) {
    return null;
  }

  let age = today.getFullYear() - year;

  if (
    today.getMonth() < month - 1 ||
    (
      today.getMonth() === month - 1 &&
      today.getDate() < day
    )
  ) {
    age -= 1;
  }

  return {
    age,
    isAdult: age >= 18,
    isoDate:
      String(year).padStart(4, '0') +
      '-' +
      String(month).padStart(2, '0') +
      '-' +
      String(day).padStart(2, '0'),
  };
}

function displayDate(value: string) {
  if (!value) {
    return '';
  }

  const parts = value.split('-');

  return parts.length === 3
    ? `${parts[2]}/${parts[1]}/${parts[0]}`
    : '';
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export function ProfileBuilderStep({
  step,
  profile,
  onChange,
  onNext,
  onReveal,
}: ProfileBuilderStepProps) {
  const [name, setName] = useState(
    profile.firstName
  );

  const [birthDate, setBirthDate] = useState(
    displayDate(profile.birthDate)
  );

  const validName = validateName(name);

  const dateResult = validateDate(birthDate);

  const validDate =
    dateResult !== null &&
    dateResult.isAdult;

  const canContinue =
    validName &&
    (step < 7 || validDate) &&
    (
      step < 8 ||
      (
        profile.gender !== '' &&
        (
          profile.gender !== 'other' ||
          profile.customGender.trim().length >= 2
        )
      )
    );

  function handleName(value: string) {
    setName(value);

    onChange({
      ...profile,
      firstName: normalizeName(value),
    });
  }

  function handleDate(value: string) {
    const formatted = formatDate(value);

    setBirthDate(formatted);

    const result = validateDate(formatted);

    onChange({
      ...profile,
      birthDate:
        result && result.isAdult
          ? result.isoDate
          : '',
    });
  }

  function handleGender(gender: Gender) {
    onChange({
      ...profile,
      gender,
      customGender:
        gender === 'other'
          ? profile.customGender
          : '',
    });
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
            inline: 'nearest',
          });
        }
      }, 350);

      return;
    }

    onReveal?.();
  }

  function handleContinue() {
    if (!canContinue) {
      return;
    }

    Keyboard.dismiss();

    onChange({
      ...profile,
      firstName: normalizeName(name),
      birthDate:
        dateResult?.isAdult
          ? dateResult.isoDate
          : '',
    });

    onNext();
  }

  return (
    <View style={styles.container}>

      {/* CABECALHO FIXO */}

      <Text style={styles.chapter}>
        {'第一章  •  CAPÍTULO 01'}
      </Text>

      <Text style={styles.title}>
        Crie seu protagonista
      </Text>

      <Text style={styles.description}>
        Toda grande história tem um protagonista.
        {'\n'}
        Agora é a sua vez.
      </Text>

      {/* PRIMEIRO NOME */}

      <Reveal>
        <View style={styles.section}>
          <Text style={styles.label}>
            Qual é o seu nome?
          </Text>

          <View
            style={[
              styles.inputContainer,
              validName && styles.validInput,
            ]}
          >
            <Icon name="user" />

            <TextInput
              value={name}
              onChangeText={handleName}
              placeholder="Seu primeiro nome"
              placeholderTextColor="#BDA6C9"
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="given-name"
              maxLength={30}
              accessibilityLabel="Primeiro nome"
              returnKeyType="done"
              style={styles.input}
            />

            {validName && (
              <Icon name="check" />
            )}
          </View>

          <Text style={styles.hint}>
            Seu nome será exibido no perfil.
          </Text>

          {name.trim().length > 0 &&
            !validName && (
              <Text style={styles.error}>
                Informe um nome válido.
              </Text>
            )}
        </View>
      </Reveal>

      {/* DATA DE NASCIMENTO */}

      {step >= 7 && (
        <Reveal>
          <View
            style={styles.section}
            onLayout={() => onReveal?.()}
          >
            <Text style={styles.label}>
              Quando é seu aniversário?
            </Text>

            <View
              style={[
                styles.inputContainer,
                validDate && styles.validInput,
              ]}
            >
              <Icon name="calendar" />

              <TextInput
                value={birthDate}
                onChangeText={handleDate}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#BDA6C9"
                keyboardType="number-pad"
                autoCorrect={false}
                maxLength={10}
                accessibilityLabel="Data de nascimento"
                returnKeyType="done"
                style={styles.input}
              />

              {validDate && (
                <Icon name="check" />
              )}
            </View>

            {dateResult && (
              <Text
                style={
                  dateResult.isAdult
                    ? styles.age
                    : styles.error
                }
              >
                {dateResult.isAdult
                  ? `${dateResult.age} anos`
                  : 'Você precisa ter pelo menos 18 anos.'}
              </Text>
            )}

            {birthDate.length === 10 &&
              !dateResult && (
                <Text style={styles.error}>
                  Informe uma data válida.
                </Text>
              )}

            <Text style={styles.hint}>
              Apenas sua idade será exibida no perfil.
            </Text>
          </View>
        </Reveal>
      )}

      {/* ORIENTACAO SEXUAL */}

      {step >= 8 && (
        <Reveal>
          <View
            style={styles.section}
            onLayout={() => onReveal?.()}
          >
            <Text style={styles.orientationTitle}>
              Como você se identifica?
            </Text>

            <View style={styles.options}>
              {GENDERS.map((item) => {
                const selected =
                  profile.gender === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() =>
                      handleGender(item.value)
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
                      {item.label}
                    </Text>

                    {selected && (
                      <Icon
                        name="check"
                        color="#EAA2C8"
                        size={24}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>

            {profile.gender === 'other' && (
              <Reveal>
                <View style={styles.customSection}>
                  <Text style={styles.label}>
                    Qual é a sua orientação sexual?
                  </Text>

                  <View
                    style={[
                      styles.inputContainer,
                      profile.customGender
                        .trim().length >= 2 &&
                        styles.validInput,
                    ]}
                  >
                    <TextInput
                      value={profile.customGender}
                      onChangeText={(value) =>
                        onChange({
                          ...profile,
                          customGender: value,
                        })
                      }
                      placeholder="Escreva sua orientação"
                      placeholderTextColor="#BDA6C9"
                      maxLength={50}
                      autoCorrect={false}
                      autoCapitalize="sentences"
                      returnKeyType="done"
                      accessibilityLabel="Orientação sexual personalizada"
                      onFocus={handleInputFocus}
                      onSubmitEditing={() =>
                        Keyboard.dismiss()
                      }
                      style={styles.input}
                    />

                    {profile.customGender
                      .trim().length >= 2 && (
                        <Icon
                          name="check"
                          color="#EAA2C8"
                        />
                      )}
                  </View>

                  <Text style={styles.counter}>
                    {profile.customGender.length}/50
                  </Text>
                </View>
              </Reveal>
            )}

            <Pressable
              onPress={() =>
                onChange({
                  ...profile,
                  showGender: !profile.showGender,
                })
              }
              accessibilityRole="checkbox"
              accessibilityState={{
                checked: profile.showGender,
              }}
              style={styles.visibility}
            >
              <View
                style={[
                  styles.checkbox,
                  profile.showGender &&
                    styles.checked,
                ]}
              >
                {profile.showGender && (
                  <Icon
                    name="check"
                    size={16}
                    color="#28162E"
                  />
                )}
              </View>

              <Text style={styles.visibilityText}>
                Mostrar minha orientação no perfil
              </Text>
            </Pressable>
          </View>
        </Reveal>
      )}

      {/* BOTAO */}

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
          {step === 8
            ? 'Próximo capítulo'
            : 'Continuar'}
        </Text>
      </Pressable>

      <View style={styles.footer}>
        <Icon name="shield" size={16} />

        <Text style={styles.footerText}>
          Sua história começa aqui.
        </Text>
      </View>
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
    fontSize: 32,
    lineHeight: 42,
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
    marginBottom: 26,
  },

  label: {
    color: '#F5E2B8',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
    marginLeft: 3,
  },

  inputContainer: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.55)',
    borderRadius: 16,
    backgroundColor: 'rgba(25,10,45,0.45)',
    paddingHorizontal: 16,
    gap: 12,
  },

  validInput: {
    borderColor: '#DDB54A',
  },

  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    color: '#FFF3F8',
    fontSize: 16,
    paddingVertical: 12,
  },

  hint: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
    marginLeft: 3,
  },

  error: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },

  age: {
    color: '#DDB54A',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    marginLeft: 3,
  },

  orientationTitle: {
    color: '#F5E2B8',
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '500',
    marginBottom: 14,
  },

  options: {
    gap: 0,
  },

  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor:
      'rgba(229,220,235,0.15)',
  },

  optionText: {
    color: '#E5DCEB',
    fontSize: 16,
    flex: 1,
  },

  selectedText: {
    color: '#EAA2C8',
    fontWeight: '600',
  },

  customSection: {
    marginTop: 22,
    marginBottom: 8,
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
    marginTop: 18,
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
    marginTop: 4,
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

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },

  footerText: {
    color: '#B3A1BC',
    fontSize: 11,
  },
});

