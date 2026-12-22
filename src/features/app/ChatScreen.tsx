import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useKokoroStore, type ChatMessage } from '../../store/useKokoroStore';
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { demoProfileById } from './demoProfiles';
import {
  DemoAvatar,
  DemoBadge,
  EmptyState,
  palette,
  serif,
} from './components';

const NO_MESSAGES: ChatMessage[] = [];

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const demo = demoProfileById(matchId);
  const isMatch = useKokoroStore((state) =>
    state.matches.some((match) => match.profileId === matchId),
  );
  const messages = useKokoroStore(
    (state) => state.messages[matchId] ?? NO_MESSAGES,
  );
  const sendMessage = useKokoroStore((state) => state.sendMessage);
  const receiveDemoReply = useKokoroStore(
    (state) => state.receiveDemoReply,
  );

  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (replyTimer.current) {
        clearTimeout(replyTimer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages.length, typing]);

  if (!demo || !isMatch) {
    return (
      <SakuraBackground>
        <SafeAreaView style={styles.safeArea}>
          <EmptyState
            symbol="🌸"
            title="Conversa não encontrada"
            description="Este match não existe (ou a demonstração foi reiniciada). Volte para os seus matches."
            actionLabel="Ver matches"
            onAction={() => router.replace('/(app)/matches')}
          />
        </SafeAreaView>
      </SakuraBackground>
    );
  }

  function handleSend() {
    const text = draft.trim();
    if (!text) {
      return;
    }

    sendMessage(matchId, text);
    setDraft('');
    setTyping(true);

    if (replyTimer.current) {
      clearTimeout(replyTimer.current);
    }

    replyTimer.current = setTimeout(() => {
      receiveDemoReply(matchId);
      setTyping(false);
    }, 1400);
  }

  return (
    <SakuraBackground>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.container}>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                hitSlop={10}
                onPress={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace('/(app)/matches');
                  }
                }}
                style={styles.backButton}
              >
                <Text style={styles.backText}>‹</Text>
              </Pressable>

              <DemoAvatar demo={demo} size={48} />

              <View style={styles.headerBody}>
                <Text style={styles.headerName}>
                  {demo.name}, {demo.age}
                </Text>
                <Text style={styles.headerStatus}>
                  {typing
                    ? 'digitando… (simulação)'
                    : 'Conversa simulada • perfil fictício'}
                </Text>
              </View>

              <DemoBadge compact />
            </View>

            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.messages}
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.bubble,
                    item.from === 'me'
                      ? styles.bubbleMine
                      : styles.bubbleDemo,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      item.from === 'me' && styles.bubbleTextMine,
                    ]}
                  >
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      styles.bubbleTime,
                      item.from === 'me' && styles.bubbleTimeMine,
                    ]}
                  >
                    {formatTime(item.sentAt)}
                  </Text>
                </View>
              )}
              ListFooterComponent={
                typing ? (
                  <View style={[styles.bubble, styles.bubbleDemo]}>
                    <Text style={styles.bubbleText}>•••</Text>
                  </View>
                ) : undefined
              }
            />

            <View style={styles.composer}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={`Mensagem para ${demo.name}…`}
                placeholderTextColor={palette.muted}
                accessibilityLabel="Escrever mensagem"
                multiline
                // No computador: Enter envia, Shift+Enter quebra a linha.
                onKeyPress={(event) => {
                  if (Platform.OS !== 'web') {
                    return;
                  }
                  const key = event.nativeEvent as unknown as KeyboardEvent;
                  if (
                    key.key === 'Enter' &&
                    !key.shiftKey &&
                    !key.isComposing
                  ) {
                    event.preventDefault();
                    handleSend();
                  }
                }}
                maxLength={500}
                style={styles.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enviar mensagem"
                disabled={draft.trim() === ''}
                onPress={handleSend}
                style={({ pressed }) => [
                  styles.sendButton,
                  draft.trim() === '' && styles.sendDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.sendText}>Enviar</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(229,220,235,0.16)',
  },
  backButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: palette.goldLight,
    fontSize: 36,
    lineHeight: 38,
  },
  headerBody: {
    flex: 1,
    minWidth: 0,
  },
  headerName: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 21,
  },
  headerStatus: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 2,
  },
  messages: {
    paddingVertical: 18,
    gap: 10,
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: palette.sakura,
    borderBottomRightRadius: 6,
  },
  bubbleDemo: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(45,32,64,0.92)',
    borderWidth: 1,
    borderColor: palette.border,
    borderBottomLeftRadius: 6,
  },
  bubbleText: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 21,
  },
  bubbleTextMine: {
    color: palette.dark,
  },
  bubbleTime: {
    color: palette.muted,
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  bubbleTimeMine: {
    color: 'rgba(40,22,46,0.65)',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingVertical: 12,
  },
  input: {
    flex: 1,
    minHeight: 50,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(25,10,45,0.65)',
    borderRadius: 25,
    color: palette.text,
    fontSize: 15,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  sendButton: {
    minHeight: 50,
    borderRadius: 25,
    backgroundColor: palette.sakura,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sendDisabled: {
    opacity: 0.45,
  },
  sendText: {
    color: palette.dark,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
});
