import {
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  Platform,
} from 'react-native';

import { Image } from 'expo-image';

import Svg, {
  Path,
  Circle,
} from 'react-native-svg';

import {
  searchAnimes,
  type Anime,
} from '../services/anilist';

const MAX_ANIMES = 6;

interface FavoriteAnimesStepProps {
  favorites: Anime[];
  onChange: (favorites: Anime[]) => void;
  onNext: () => void;
}

function Icon({
  name,
  color = '#DDB54A',
  size = 22,
}: {
  name: 'search' | 'check' | 'plus' | 'close';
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
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'search' && (
        <>
          <Circle cx="10.5" cy="10.5" r="6.5" />
          <Path d="m16 16 5 5" />
        </>
      )}

      {name === 'check' && (
        <Path d="m5 12 4 4L19 6" />
      )}

      {name === 'plus' && (
        <Path d="M12 5v14M5 12h14" />
      )}

      {name === 'close' && (
        <Path d="m6 6 12 12M18 6 6 18" />
      )}
    </Svg>
  );
}

export function FavoriteAnimesStep({
  favorites,
  onChange,
  onNext,
}: FavoriteAnimesStepProps) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const count = favorites.length;

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setError('');
    setResults([]);

    const term = search.trim();

    if (term.length === 1) {
      setLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    setLoading(true);

    const timer = setTimeout(async () => {
      const timeout = setTimeout(() => {
        controller.abort();
      }, 12000);

      try {
        const data = await searchAnimes(
          term,
          controller.signal
        );

        if (active) {
          setResults(data);
        }
      } catch (err) {
        if (!active) return;

        setError(
          controller.signal.aborted
            ? 'A consulta demorou demais. Tente novamente.'
            : err instanceof Error
              ? err.message
              : 'Não foi possível carregar os animes.'
        );
      } finally {
        clearTimeout(timeout);

        if (active) {
          setLoading(false);
        }
      }
    }, term ? 800 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, retry]);

  function toggleAnime(anime: Anime) {
    const selected = favorites.some(
      (item) => item.id === anime.id
    );

    if (selected) {
      onChange(
        favorites.filter(
          (item) => item.id !== anime.id
        )
      );

      return;
    }

    if (count >= MAX_ANIMES) return;

    onChange([...favorites, anime]);
  }

  function handleContinue() {
    Keyboard.dismiss();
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
        Toda história deixa uma marca.
        {'\n'}
        Quais marcaram a sua?
      </Text>

      <Text style={styles.question}>
        Quais são seus animes favoritos?
      </Text>

      <View style={styles.counterRow}>
        <Text style={styles.hint}>
          Escolha até 6 animes.
        </Text>

        <Text style={styles.counter}>
          {count}/{MAX_ANIMES}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: (`${(count / MAX_ANIMES) * 100}%` as `${number}%`),
            },
          ]}
        />
      </View>

      {favorites.length > 0 && (
        <View style={styles.selectedSection}>
          <Text style={styles.sectionLabel}>
            Seus favoritos
          </Text>

          <View style={styles.selectedGrid}>
            {favorites.map((anime) => (
              <Pressable
                key={anime.id}
                onPress={() => toggleAnime(anime)}
                accessibilityLabel={
                  `Remover ${anime.title}`
                }
                style={styles.favoriteCard}
              >
                <View style={styles.favoriteCover}>
                  {anime.coverImage ? (
                    <Image
                      source={{ uri: anime.coverImage }}
                      style={styles.coverImage}
                      contentFit="cover"
                      transition={200}
                    />
                  ) : (
                    <Text style={styles.placeholder}>
                      Anime
                    </Text>
                  )}

                  <View style={styles.removeButton}>
                    <Icon
                      name="close"
                      color="#FFFFFF"
                      size={14}
                    />
                  </View>
                </View>

                <Text
                  style={styles.favoriteTitle}
                  numberOfLines={2}
                >
                  {anime.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={styles.searchContainer}>
        <Icon name="search" />

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar anime..."
          placeholderTextColor="#BDA6C9"
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={() => Keyboard.dismiss()}
          accessibilityLabel="Pesquisar anime"
          style={styles.searchInput}
        />

        {search !== '' && (
          <Pressable
            onPress={() => setSearch('')}
            accessibilityLabel="Limpar pesquisa"
            hitSlop={10}
          >
            <Icon name="close" color="#B3A1BC" />
          </Pressable>
        )}
      </View>

      <Text style={styles.sectionLabel}>
        {search.trim()
          ? 'Resultados da pesquisa'
          : 'Animes populares'}
      </Text>

      {loading ? (
        <View style={styles.status}>
          <ActivityIndicator
            size="large"
            color="#DDB54A"
          />

          <Text style={styles.hint}>
            Buscando animes...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.status}>
          <Text style={styles.error}>
            {error}
          </Text>

          <Pressable
            onPress={() =>
              setRetry((value) => value + 1)
            }
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.status}>
          <Text style={styles.hint}>
            {search.trim().length === 1
              ? 'Digite pelo menos 2 caracteres.'
              : 'Nenhum anime encontrado.'}
          </Text>
        </View>
      ) : (
        <View style={styles.results}>
          {results.map((anime) => {
            const selected = favorites.some(
              (item) => item.id === anime.id
            );

            const disabled =
              count >= MAX_ANIMES &&
              !selected;

            return (
              <Pressable
                key={anime.id}
                disabled={disabled}
                onPress={() => toggleAnime(anime)}
                accessibilityRole="checkbox"
                accessibilityState={{
                  checked: selected,
                  disabled,
                }}
                style={({ pressed }) => [
                  styles.animeRow,
                  selected && styles.selectedRow,
                  disabled && styles.disabledRow,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.thumbnail}>
                  {anime.coverImage && (
                    <Image
                      source={{ uri: anime.coverImage }}
                      style={styles.coverImage}
                      contentFit="cover"
                      transition={200}
                    />
                  )}
                </View>

                <View style={styles.animeInfo}>
                  <Text
                    style={[
                      styles.animeTitle,
                      selected && styles.selectedTitle,
                    ]}
                    numberOfLines={2}
                  >
                    {anime.title}
                  </Text>

                  {anime.year !== null && (
                    <Text style={styles.year}>
                      {anime.year}
                    </Text>
                  )}
                </View>

                <Icon
                  name={selected ? 'check' : 'plus'}
                  color={
                    selected
                      ? '#EAA2C8'
                      : '#B3A1BC'
                  }
                />
              </Pressable>
            );
          })}
        </View>
      )}

      {count === MAX_ANIMES && (
        <Text style={styles.limitMessage}>
          Você atingiu o limite de 6 animes.
        </Text>
      )}

      <Pressable
        onPress={handleContinue}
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
        Catálogo fornecido pelo AniList.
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
    marginBottom: 28,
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
    lineHeight: 20,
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

  selectedSection: {
    marginBottom: 24,
  },

  sectionLabel: {
    color: '#F5E2B8',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 12,
  },

  selectedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  favoriteCard: {
    width: '30%',
  },

  favoriteCover: {
    width: '100%',
    aspectRatio: 0.72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#35213F',
    borderWidth: 1,
    borderColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  coverImage: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    color: '#B3A1BC',
    fontSize: 12,
  },

  removeButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(16,11,25,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  favoriteTitle: {
    color: '#E5DCEB',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 6,
  },

  searchContainer: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.55)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    marginBottom: 24,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    color: '#FFF3F8',
    fontSize: 15,
  },

  results: {
    gap: 8,
    marginBottom: 20,
  },

  animeRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.18)',
    backgroundColor: 'rgba(25,10,45,0.45)',
  },

  selectedRow: {
    borderColor: '#EAA2C8',
    backgroundColor: 'rgba(234,162,200,0.12)',
  },

  disabledRow: {
    opacity: 0.35,
  },

  thumbnail: {
    width: 46,
    height: 64,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#35213F',
  },

  animeInfo: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  animeTitle: {
    color: '#E5DCEB',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },

  selectedTitle: {
    color: '#EAA2C8',
  },

  year: {
    color: '#B3A1BC',
    fontSize: 11,
  },

  status: {
    minHeight: 130,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 24,
  },

  error: {
    color: '#F5B8CE',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },

  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#EAA2C8',
    borderRadius: 20,
  },

  retryText: {
    color: '#EAA2C8',
    fontSize: 13,
  },

  limitMessage: {
    color: '#DDB54A',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
  },

  button: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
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
    textAlign: 'center',
    marginTop: 20,
  },
});
