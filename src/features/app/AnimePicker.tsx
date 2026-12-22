import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  searchAnimes,
  type Anime,
} from '../onboarding/services/anilist';
import { makeStyles } from '../../theme';
import { ChoiceChips, Field } from './components';

const MAX = 12;
const WAIT_MS = 500;

/** Busca na AniList para trocar os favoritos depois do cadastro. */
export function AnimePicker({
  selected,
  onChange,
}: {
  selected: Anime[];
  onChange: (animes: Anime[]) => void;
}) {
  const styles = useStyles();
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<Anime[]>([]);
  const [error, setError] = useState('');

  const term = search.trim();
  useEffect(() => {
    if (term.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchAnimes(term, controller.signal)
        .then((animes) => {
          setFound(animes);
          setError(animes.length === 0 ? 'Nenhum anime encontrado.' : '');
        })
        .catch((cause) => {
          if (!controller.signal.aborted) {
            setError(
              cause instanceof Error && !/fetch|network/i.test(cause.message)
                ? cause.message
                : 'Não foi possível buscar agora.',
            );
          }
        });
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  return (
    <View>
      <ChoiceChips
        options={selected.map((anime) => ({
          id: String(anime.id),
          label: `${anime.title}  ×`,
        }))}
        selected={[]}
        onChange={([id]) =>
          onChange(selected.filter((anime) => String(anime.id) !== id))
        }
      />
      <View style={styles.search}>
        <Field
          label="Adicionar anime"
          placeholder="Digite o nome"
          value={search}
          onChangeText={setSearch}
          error={term.length >= 2 ? error : ''}
          editable={selected.length < MAX}
        />
      </View>
      {term.length >= 2 &&
        found
          .filter((anime) => !selected.some((item) => item.id === anime.id))
          .slice(0, 6)
          .map((anime) => (
            <Pressable
              key={anime.id}
              accessibilityRole="button"
              onPress={() => {
                onChange([...selected, anime]);
                setSearch('');
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.title}>{anime.title}</Text>
              {anime.year && <Text style={styles.year}>{anime.year}</Text>}
            </Pressable>
          ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  search: { marginTop: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 46,
  },
  pressed: { opacity: 0.6 },
  title: { flex: 1, color: c.text, fontSize: 15 },
  year: { color: c.muted, fontSize: 14 },
}));
