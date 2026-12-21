import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { compatibilityWith } from '../../domain/compatibility';
import { useKokoroStore } from '../../store/useKokoroStore';
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { demoProfileById } from './demoProfiles';
import {
  AppHeader,
  DemoAvatar,
  DemoBadge,
  EmptyState,
  palette,
  serif,
} from './components';

export function ChatsScreen() {
  const router = useRouter();
  const profile = useKokoroStore((state) => state.profile);
  const matches = useKokoroStore((state) => state.matches);
  const messages = useKokoroStore((state) => state.messages);

  const items = matches
    .map((match) => ({
      match,
      demo: demoProfileById(match.profileId),
    }))
    .filter((item) => item.demo !== undefined)
    .reverse();

  return (
    <SakuraBackground>
      <SakuraPetals />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          <AppHeader
            title="Chat"
            subtitle="Conversas simuladas com os seus matches de demonstração. As mensagens ficam salvas neste aparelho."
          />

          {items.length === 0 ? (
            <EmptyState
              symbol="💞"
              title="Nenhuma conversa ainda"
              description="Quando um perfil fictício curtir você de volta, a conversa simulada aparece aqui."
              actionLabel="Descobrir perfis"
              onAction={() => router.push('/(app)/discover')}
            />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.match.profileId}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const demo = item.demo!;
                const lastMessage =
                  messages[demo.id]?.[
                    (messages[demo.id]?.length ?? 1) - 1
                  ];
                const score = profile
                  ? compatibilityWith(profile, demo).score
                  : null;

                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Conversar com ${demo.name}`}
                    onPress={() =>
                      router.push({
                        pathname: '/(app)/chat/[matchId]',
                        params: { matchId: demo.id },
                      })
                    }
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.pressed,
                    ]}
                  >
                    <DemoAvatar demo={demo} size={60} />

                    <View style={styles.rowBody}>
                      <View style={styles.rowTitle}>
                        <Text style={styles.name}>
                          {demo.name}, {demo.age}
                        </Text>
                        <DemoBadge compact />
                      </View>
                      <Text style={styles.preview} numberOfLines={1}>
                        {lastMessage
                          ? `${lastMessage.from === 'me' ? 'Você: ' : ''}${lastMessage.text}`
                          : 'Diga oi para começar a conversa simulada.'}
                      </Text>
                      {score !== null && (
                        <Text style={styles.score}>
                          {score}% compatível • {demo.city}
                        </Text>
                      )}
                    </View>

                    <Text style={styles.chevron}>›</Text>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 22,
  },
  list: {
    paddingBottom: 24,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
    borderRadius: 22,
    padding: 14,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  name: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 20,
  },
  preview: {
    color: palette.textSoft,
    fontSize: 13,
    marginTop: 5,
  },
  score: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 4,
  },
  chevron: {
    color: palette.sakura,
    fontSize: 28,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
});
