import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useKokoroStore } from '../../store/useKokoroStore';
import { demoProfileById } from './demoProfiles';
import {
  AppScreen,
  DemoAvatar,
  EmptyState,
  ScreenTitle,
  TopBar,
  palette,
} from './components';

export function ChatsScreen() {
  const router = useRouter();
  const matches = useKokoroStore((state) => state.matches);
  const messages = useKokoroStore((state) => state.messages);

  const items = matches
    .map((match) => ({
      demo: demoProfileById(match.profileId),
      thread: messages[match.profileId] ?? [],
    }))
    .filter((item) => item.demo !== undefined)
    .reverse();

  // Match novo é aquele em que você ainda não escreveu.
  const fresh = items.filter(
    (item) => !item.thread.some((message) => message.from === 'me'),
  );
  const talking = items
    .filter((item) => item.thread.some((message) => message.from === 'me'))
    .sort((a, b) =>
      b.thread[b.thread.length - 1].sentAt.localeCompare(
        a.thread[a.thread.length - 1].sentAt,
      ),
    );

  function open(matchId: string) {
    router.push({ pathname: '/chat/[matchId]', params: { matchId } });
  }

  return (
    <AppScreen>
      <TopBar />
      {items.length === 0 ? (
        <EmptyState
          icon="chat"
          title="Nenhuma conversa ainda"
          description="Quando alguém curtir você de volta, vocês podem conversar por aqui."
          actionLabel="Descobrir perfis"
          onAction={() => router.push('/(app)/discover')}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
        >
          <View style={styles.padded}>
            <ScreenTitle
              title="Conversas"
              subtitle="Perfis fictícios com respostas automáticas"
            />
          </View>

          {fresh.length > 0 && (
            <>
              <Text style={styles.heading}>Novos matches</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.fresh}
              >
                {fresh.map(({ demo }) => (
                  <Pressable
                    key={demo!.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Conversar com ${demo!.name}`}
                    onPress={() => open(demo!.id)}
                    style={({ pressed }) => [
                      styles.freshItem,
                      pressed && styles.pressed,
                    ]}
                  >
                    <DemoAvatar demo={demo!} size={70} ring />
                    <Text style={styles.freshName} numberOfLines={1}>
                      {demo!.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          <Text style={styles.heading}>Mensagens</Text>
          {talking.length === 0 ? (
            <Text style={styles.hint}>
              Escolha um match acima e mande a primeira mensagem.
            </Text>
          ) : (
            talking.map(({ demo, thread }) => {
              const last = thread[thread.length - 1];
              return (
                <Pressable
                  key={demo!.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Conversar com ${demo!.name}`}
                  onPress={() => open(demo!.id)}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <DemoAvatar demo={demo!} size={62} />
                  <View style={styles.rowBody}>
                    <Text style={styles.name}>{demo!.name}</Text>
                    <Text style={styles.preview} numberOfLines={1}>
                      {last.from === 'me' ? 'Você: ' : ''}
                      {last.text}
                    </Text>
                  </View>
                  {last.from === 'demo' && (
                    <View style={styles.turn}>
                      <Text style={styles.turnText}>Sua vez</Text>
                    </View>
                  )}
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 24 },
  padded: { paddingHorizontal: 16 },
  heading: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  fresh: { gap: 14, paddingHorizontal: 16, paddingBottom: 26 },
  freshItem: { width: 80, alignItems: 'center' },
  freshName: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 7,
  },
  hint: {
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowPressed: { backgroundColor: palette.surface },
  rowBody: { flex: 1, minWidth: 0 },
  name: { color: palette.text, fontSize: 17, fontWeight: '700' },
  preview: { color: palette.muted, fontSize: 15, marginTop: 3 },
  turn: {
    backgroundColor: palette.surfaceHigh,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  turnText: { color: palette.text, fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
