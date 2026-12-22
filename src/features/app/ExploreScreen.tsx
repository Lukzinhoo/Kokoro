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

import { SpeedLines } from '../../components/animations/SpeedLines';
import { api } from '../../data';
import { messageOf } from '../../data/errors';
import { CATEGORIES, CATEGORY_GROUPS } from '../../domain/options';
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
            kanji="探索"
            subtitle="Encontre gente do seu universo, dentro das suas preferências"
          />
          {CATEGORY_GROUPS.map((group) => (
            <View key={group.id} style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>
                {group.title}
              </Text>
              <View style={styles.grid}>
                {CATEGORIES.filter((item) => item.group === group.id).map(
                  ({ id, label, kanji, colors, sameAnime }) => {
                    const total = counts?.[id] ?? 0;
                    return (
                      <View
                        key={id}
                        style={{
                          width: sameAnime ? '100%' : `${100 / columns}%`,
                          padding: 5,
                        }}
                      >
                        {counts === null ? (
                          <Skeleton height={124} />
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
                            {sameAnime && <SpeedLines />}
                            <Text aria-hidden style={styles.kanji}>
                              {kanji}
                            </Text>
                            <Text style={styles.count}>
                              {total} {total === 1 ? 'pessoa' : 'pessoas'}
                            </Text>
                            <Text style={styles.label}>{label}</Text>
                          </Pressable>
                        )}
                      </View>
                    );
                  },
                )}
              </View>
            </View>
          ))}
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
            face="(´･ω･`)"
            title="Ninguém novo nesta área"
            description="Você já viu quem combina com suas preferências aqui. Que tal explorar outro universo?"
            actionLabel="Ver categorias"
            onAction={() => router.replace('/explore')}
          />
        }
      />
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  tile: {
    height: 124,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 14,
  },
  group: { marginBottom: 22 },
  groupTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  kanji: {
    position: 'absolute',
    right: 6,
    bottom: -12,
    color: 'rgba(255,255,255,0.14)',
    fontSize: 92,
    lineHeight: 120,
    fontWeight: '800',
  },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  count: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  label: {
    color: '#FFFFFF',
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '800',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
}));
