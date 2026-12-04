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

const MAX_INTERESTS = 6;

export interface UniversePreferences {
  interests: string[];
  customInterest: string;
  favoriteAnimes: string[];
  favoriteGenres: string[];
  exercise: string;
  drinking: string;
  smoking: string;
  pets: string[];
  bio: string;
}

interface UniverseBuilderStepProps {
  universe: UniversePreferences;
  onChange: (universe: UniversePreferences) => void;
  onNext: () => void;
}

const INTERESTS = [
  { id: 'anime', label: 'Animes', emoji: '🌸' },
  { id: 'manga', label: 'Mangás', emoji: '📚' },
  { id: 'games', label: 'Games', emoji: '🎮' },
  { id: 'cosplay', label: 'Cosplay', emoji: '🎭' },
  { id: 'drawing', label: 'Desenho', emoji: '🎨' },
  { id: 'music', label: 'Música', emoji: '🎵' },
  { id: 'japan', label: 'Cultura japonesa', emoji: '🇯🇵' },
  { id: 'movies', label: 'Filmes e séries', emoji: '🎬' },
  { id: 'reading', label: 'Leitura', emoji: '📖' },
  { id: 'travel', label: 'Viagens', emoji: '✈️' },
  { id: 'food', label: 'Gastronomia', emoji: '🍜' },
  { id: 'animals', label: 'Animais', emoji: '🐾' },
  { id: 'technology', label: 'Tecnologia', emoji: '💻' },
  { id: 'gym', label: 'Academia', emoji: '🏋️' },
  { id: 'photography', label: 'Fotografia', emoji: '📷' },
  { id: 'rpg', label: 'RPG', emoji: '🎲' },
  { id: 'kpop', label: 'K-pop', emoji: '🎤' },
  { id: 'instruments', label: 'Instrumentos musicais', emoji: '🎸' },
  { id: 'sports', label: 'Esportes', emoji: '⚽' },
  { id: 'other', label: 'Outros', emoji: '➕' },
];

function CheckIcon() {
  return (
    <Svg
      width={15}
      height={15}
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

export function UniverseBuilderStep({
  universe,
  onChange,
  onNext,
}: UniverseBuilderStepProps) {
  const [message, setMessage] = useState('');

  const count = universe.interests.length;

  const hasOther =
    universe.interests.includes('other');

  const canContinue =
    count > 0 &&
    count <= MAX_INTERESTS &&
    (
      !hasOther ||
      universe.customInterest.trim().length >= 2
    );

  function toggleInterest(id: string) {
    const selected =
      universe.interests.includes(id);

    if (!selected && count >= MAX_INTERESTS) {
      setMessage(
        'Você pode escolher até 6 interesses.'
      );
      return;
    }

    setMessage('');

    const interests = selected
      ? universe.interests.filter(
          (item) => item !== id
        )
      : [...universe.interests, id];

    onChange({
      ...universe,
      interests,
      customInterest:
        interests.includes('other')
          ? universe.customInterest
          : '',
    });
  }

  function handleContinue() {
    if (!canContinue) return;

    Keyboard.dismiss();

    onChange({
      ...universe,
      customInterest: hasOther
        ? universe.customInterest.trim()
        : '',
    });

    onNext();
  }

  return (
    <View style={styles.container}>

      <Text style={styles.chapter}>
        {'第三章  •  CAPÍTULO 03'}
      </Text>

      <Text style={styles.title}>
        Seu universo
      </Text>

      <Text style={styles.description}>
        Cada protagonista tem seu próprio universo.
        {'\n'}
        Conte um pouco sobre o seu.
      </Text>

      <Text style={styles.question}>
        Quais são seus interesses?
      </Text>

      <View style={styles.counterRow}>
        <Text style={styles.hint}>
          Escolha até 6 interesses.
        </Text>

        <Text style={styles.counter}>
          {count}/{MAX_INTERESTS}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: (`${(count / MAX_INTERESTS) * 100}%` as `${number}%`),
            },
          ]}
        />
      </View>

      <View style={styles.interests}>
        {INTERESTS.map((item) => {
          const selected =
            universe.interests.includes(item.id);

          const disabled =
            count >= MAX_INTERESTS &&
            !selected;

          return (
            <Pressable
              key={item.id}
              disabled={disabled}
              onPress={() =>
                toggleInterest(item.id)
              }
              accessibilityRole="checkbox"
              accessibilityState={{
                checked: selected,
                disabled,
              }}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.selectedChip,
                disabled && styles.disabledChip,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.emoji}>
                {item.emoji}
              </Text>

              <Text
                style={[
                  styles.chipText,
                  selected &&
                    styles.selectedText,
                ]}
              >
                {item.label}
              </Text>

              {selected && <CheckIcon />}
            </Pressable>
          );
        })}
      </View>

      {hasOther && (
        <View style={styles.customSection}>
          <Text style={styles.label}>
            Qual outro interesse você possui?
          </Text>

          <TextInput
            value={universe.customInterest}
            onChangeText={(value) =>
              onChange({
                ...universe,
                customInterest: value,
              })
            }
            placeholder="Escreva seu interesse"
            placeholderTextColor="#BDA6C9"
            maxLength={50}
            autoCapitalize="sentences"
            returnKeyType="done"
            onSubmitEditing={() =>
              Keyboard.dismiss()
            }
            style={styles.input}
          />

          <Text style={styles.characterCount}>
            {universe.customInterest.length}/50
          </Text>
        </View>
      )}

      {count === MAX_INTERESTS && (
        <Text style={styles.limitMessage}>
          Você atingiu o limite de 6 interesses.
        </Text>
      )}

      {message !== '' && (
        <Text style={styles.limitMessage}>
          {message}
        </Text>
      )}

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
              styles.disabledButtonText,
          ]}
        >
          Continuar
        </Text>
      </Pressable>

      <Text style={styles.footer}>
        Encontre alguém que compartilha
        o mesmo universo que você.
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
    marginBottom: 30,
  },

  question: {
    color: '#F5E2B8',
    fontSize: 22,
    fontWeight: '500',
    marginBottom: 14,
  },

  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  hint: {
    color: '#B3A1BC',
    fontSize: 12,
  },

  counter: {
    color: '#DDB54A',
    fontSize: 14,
    fontWeight: '600',
  },

  progressTrack: {
    height: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(234,162,200,0.18)',
    overflow: 'hidden',
    marginBottom: 22,
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#EAA2C8',
    borderRadius: 4,
  },

  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 6,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.40)',
    backgroundColor: 'rgba(25,10,45,0.45)',
  },

  selectedChip: {
    borderColor: '#EAA2C8',
    backgroundColor: 'rgba(234,162,200,0.18)',
  },

  disabledChip: {
    opacity: 0.35,
  },

  emoji: {
    fontSize: 15,
  },

  chipText: {
    color: '#E5DCEB',
    fontSize: 13,
  },

  selectedText: {
    color: '#EAA2C8',
    fontWeight: '600',
  },

  customSection: {
    marginBottom: 20,
  },

  label: {
    color: '#F5E2B8',
    fontSize: 14,
    marginBottom: 12,
  },

  input: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.55)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#FFF3F8',
    fontSize: 16,
  },

  characterCount: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 8,
  },

  limitMessage: {
    color: '#DDB54A',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
  },

  button: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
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

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  footer: {
    color: '#B3A1BC',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 22,
  },
});

