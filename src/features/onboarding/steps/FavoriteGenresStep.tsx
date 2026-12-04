import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';

import Svg, { Path } from 'react-native-svg';

const MAX_GENRES = 6;

interface FavoriteGenresStepProps {
  genres: string[];
  onChange: (genres: string[]) => void;
  onNext: () => void;
}

const GENRES = [
  { id: 'action', label: 'Ação', emoji: '⚔️' },
  { id: 'adventure', label: 'Aventura', emoji: '🗺️' },
  { id: 'romance', label: 'Romance', emoji: '💕' },
  { id: 'comedy', label: 'Comédia', emoji: '😂' },
  { id: 'fantasy', label: 'Fantasia', emoji: '🐉' },
  { id: 'isekai', label: 'Isekai', emoji: '🚪' },
  { id: 'drama', label: 'Drama', emoji: '🎭' },
  { id: 'horror', label: 'Terror', emoji: '👻' },
  { id: 'mystery', label: 'Mistério', emoji: '🔍' },
  { id: 'psychological', label: 'Psicológico', emoji: '🧠' },
  { id: 'sci_fi', label: 'Ficção científica', emoji: '🚀' },
  { id: 'slice_of_life', label: 'Slice of Life', emoji: '🌸' },
  { id: 'mecha', label: 'Mecha', emoji: '🤖' },
  { id: 'sports', label: 'Esportes', emoji: '🏆' },
  { id: 'music', label: 'Musical', emoji: '🎵' },
  { id: 'supernatural', label: 'Sobrenatural', emoji: '🔮' },
  { id: 'shounen', label: 'Shounen', emoji: '🔥' },
  { id: 'shoujo', label: 'Shoujo', emoji: '🌹' },
  { id: 'seinen', label: 'Seinen', emoji: '🌙' },
  { id: 'josei', label: 'Josei', emoji: '✨' },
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

export function FavoriteGenresStep({
  genres,
  onChange,
  onNext,
}: FavoriteGenresStepProps) {
  const count = genres.length;

  function toggleGenre(id: string) {
    if (genres.includes(id)) {
      onChange(
        genres.filter((item) => item !== id)
      );
      return;
    }

    if (count >= MAX_GENRES) return;

    onChange([...genres, id]);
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
        Existem histórias para todos os corações.
        {'\n'}
        Quais são as suas favoritas?
      </Text>

      <Text style={styles.question}>
        Quais estilos de anime você mais gosta?
      </Text>

      <View style={styles.counterRow}>
        <Text style={styles.hint}>
          Escolha até 6 opções.
        </Text>

        <Text style={styles.counter}>
          {count}/{MAX_GENRES}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: (`${(count / MAX_GENRES) * 100}%` as `${number}%`),
            },
          ]}
        />
      </View>

      <View style={styles.genres}>
        {GENRES.map((item) => {
          const selected =
            genres.includes(item.id);

          const disabled =
            count >= MAX_GENRES &&
            !selected;

          return (
            <Pressable
              key={item.id}
              disabled={disabled}
              onPress={() =>
                toggleGenre(item.id)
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

      {count === MAX_GENRES && (
        <Text style={styles.limitMessage}>
          Você atingiu o limite de 6 opções.
        </Text>
      )}

      <Pressable
        onPress={onNext}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.buttonText}>
          {count > 0
            ? 'Continuar'
            : 'Pular por enquanto'}
        </Text>
      </Pressable>

      <Text style={styles.footer}>
        Gostos em comum podem ser o início
        de uma grande história.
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
    lineHeight: 30,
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
    marginBottom: 24,
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#EAA2C8',
    borderRadius: 4,
  },

  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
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
