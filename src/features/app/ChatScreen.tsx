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
import { LinearGradient } from 'expo-linear-gradient';

import { useKokoroStore, type ChatMessage } from '../../store/useKokoroStore';
import { Icon } from '../../components/icons/Icon';
import { demoProfileById } from './demoProfiles';
import {
  AppScreen,
  BRAND_GRADIENT,
  DemoAvatar,
  EmptyState,
  palette,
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
      <AppScreen>
          <EmptyState
            icon="chat"
            title="Conversa não encontrada"
            description="Este match não existe (ou a demonstração foi reiniciada). Volte para os seus matches."
            actionLabel="Ver matches"
            onAction={() => router.replace('/(app)/matches')}
          />
      </AppScreen>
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
    <AppScreen maxWidth={720} edges={['top', 'bottom']}>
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
                <Icon name="back" size={28} color={palette.accent} strokeWidth={2.6} />
              </Pressable>

              <DemoAvatar demo={demo} size={44} />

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
                  {item.from === 'me' && (
                    <LinearGradient
                      colors={[...BRAND_GRADIENT]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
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
                <Icon name="send" size={22} strokeWidth={2.8} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  backButton: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBody: { flex: 1, minWidth: 0 },
  headerName: { color: palette.text, fontSize: 18, fontWeight: '700' },
  headerStatus: { color: palette.muted, fontSize: 13, marginTop: 1 },
  messages: { paddingVertical: 18, gap: 8 },
  bubble: {
    maxWidth: '80%',
    borderRadius: 20,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: palette.accentStrong,
    borderBottomRightRadius: 5,
  },
  bubbleDemo: {
    alignSelf: 'flex-start',
    backgroundColor: palette.surfaceHigh,
    borderBottomLeftRadius: 5,
  },
  bubbleText: { color: palette.text, fontSize: 16, lineHeight: 22 },
  bubbleTextMine: { color: palette.text },
  bubbleTime: {
    color: palette.muted,
    fontSize: 11,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  bubbleTimeMine: { color: 'rgba(255,255,255,0.85)' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingVertical: 12,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    borderRadius: 24,
    color: palette.text,
    fontSize: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: palette.accentStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { backgroundColor: palette.surfaceHigh, opacity: 0.6 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
});
