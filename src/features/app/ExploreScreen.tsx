import { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { api } from '../../data';
import { messageOf } from '../../data/errors';
import { CATEGORIES } from '../../domain/options';
import { makeStyles } from '../../theme';
import {
  AppScreen,
  BackHeader,
  EmptyState,
  ErrorState,
  ScreenTitle,
  Skeleton,
  TopBar,
} from './components';
import { Deck } from './Deck';

export function ExploreScreen() {
  const styles = useStyles();
  const router = useRouter();
  const columns = useWindowDimensions().width >= 720 ? 3 : 2;
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .explore()
      .then((next) => {
        setCounts(next);
        setError('');
      })
      .catch((cause) => setError(messageOf(cause)));
  }, []);
  useFocusEffect(load);

  return (
    <AppScreen maxWidth={860}>
      <TopBar />
      {error && !counts ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
        >
          <ScreenTitle
            title="Explorar"
            subtitle="Pessoas que combinam com suas preferências, por interesse e objetivo"
          />
          <View style={styles.grid}>
            {CATEGORIES.map(({ id, label, colors }) => {
              const total = counts?.[id] ?? 0;
              return (
                <View
                  key={id}
                  style={{ width: `${100 / columns}%`, padding: 5 }}
                >
                  {counts === null ? (
                    <Skeleton height={132} />
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${label}, ${total} ${total === 1 ? 'pessoa' : 'pessoas'}`}
                      onPress={() =>
                        router.push({
                          pathname: '/explore/[category]',
                          params: { category: id },
                        })
                      }
                      style={({ pressed }) => [
                        styles.tile,
                        pressed && styles.pressed,
                      ]}
                    >
                      <LinearGradient
                        colors={[...colors]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.fill}
                      />
                      <Text style={styles.count}>
                        {total} {total === 1 ? 'pessoa' : 'pessoas'}
                      </Text>
                      <Text style={styles.label}>{label}</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </AppScreen>
  );
}

export function CategoryScreen({ category }: { category: string }) {
  const router = useRouter();
  const found = CATEGORIES.find((item) => item.id === category);
  if (!found) {
    return (
      <AppScreen>
        <BackHeader title="Explorar" />
        <EmptyState
          icon="compass"
          title="Categoria não encontrada"
          description="Volte e escolha outra área para explorar."
          actionLabel="Ver categorias"
          onAction={() => router.replace('/explore')}
        />
      </AppScreen>
    );
  }
  return (
    <AppScreen maxWidth={440} edges={['top', 'bottom']}>
      <BackHeader title={found.label} />
      <Deck
        category={category}
        empty={
          <EmptyState
            icon="compass"
            title="Ninguém novo nesta área"
            description="Você já viu quem combina com suas preferências aqui. Que tal explorar outro interesse?"
            actionLabel="Ver categorias"
            onAction={() => router.replace('/explore')}
          />
        }
      />
    </AppScreen>
  );
}

const useStyles = makeStyles(() => ({
  container: { paddingHorizontal: 16, paddingBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  tile: {
    height: 132,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 14,
  },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  count: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  label: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
}));
