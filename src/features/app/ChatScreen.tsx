import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { Image } from 'expo-image';

import { Icon } from '../../components/icons/Icon';
import { api } from '../../data';
import { messageOf, toAppError } from '../../data/errors';
import type {
  MatchChannel,
  Message,
  OutgoingMessage,
} from '../../data/types';
import { icebreakers } from '../../domain/icebreakers';
import { REACTIONS } from '../../domain/options';
import { clockTime, dayLabel } from '../../domain/time';
import {
  persistProfilePhoto,
  selectProfilePhoto,
} from '../../services/photoService';
import { newId } from '../../services/id';
import { useAccount } from '../../store/account';
import { refreshInbox, useInbox } from '../../store/inbox';
import { showError, showToast } from '../../store/toast';
import { makeStyles, useColors } from '../../theme';
import { PersonMenu, ReportDialog } from './PersonMenu';
import {
  AppScreen,
  Avatar,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Group,
  IconButton,
  LinkRow,
  Skeleton,
} from './components';

const PAGE = 40;
const TYPING_MS = 3000;

function preview(message: Message | undefined): string {
  if (!message || message.deleted) {
    return 'Mensagem apagada';
  }
  return message.text || 'Imagem';
}

function Bubble({
  message,
  replied,
  onPress,
}: {
  message: Message;
  replied: Message | null | undefined;
  onPress: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  // Imagens recebidas só abrem quando a pessoa quer.
  const [revealed, setRevealed] = useState(message.mine);
  const hidden = message.image !== null && !revealed;

  return (
    <View style={message.mine ? styles.mineWrap : styles.otherWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${message.mine ? 'Você' : 'Recebida'}: ${preview(message)}. ${hidden ? 'Ver imagem' : 'Abrir opções'}`}
        disabled={message.deleted}
        onPress={hidden ? () => setRevealed(true) : onPress}
        style={({ pressed }) => [
          styles.bubble,
          message.mine ? styles.mine : styles.other,
          message.deleted && styles.deleted,
          pressed && styles.pressed,
        ]}
      >
        {replied !== undefined && !message.deleted && (
          <Text
            style={[styles.quote, message.mine && styles.quoteMine]}
            numberOfLines={2}
          >
            {replied ? preview(replied) : 'Mensagem anterior'}
          </Text>
        )}
        {message.image &&
          (revealed ? (
            <Image
              source={message.image}
              style={styles.image}
              contentFit="cover"
              accessibilityLabel="Imagem da conversa"
            />
          ) : (
            <View style={styles.hiddenImage}>
              <Icon name="eye" size={24} color={colors.text} />
              <Text style={styles.text}>Toque para ver a imagem</Text>
            </View>
          ))}
        {message.deleted ? (
          <Text style={styles.deletedText}>Mensagem apagada</Text>
        ) : (
          message.text !== '' && (
            <Text style={[styles.text, message.mine && styles.textMine]}>
              {message.text}
            </Text>
          )
        )}
        <Text style={[styles.time, message.mine && styles.timeMine]}>
          {message.pending === 'sending'
            ? 'Enviando…'
            : message.pending === 'failed'
              ? 'Não enviada. Toque para tentar de novo'
              : clockTime(message.at)}
        </Text>
      </Pressable>
      {message.reactions.length > 0 && !message.deleted && (
        <View style={styles.reactions}>
          <Text style={styles.reactionText}>
            {message.reactions.map((reaction) => reaction.emoji).join(' ')}
          </Text>
        </View>
      )}
    </View>
  );
}

export function ChatScreen({ matchId }: { matchId: string }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const isFocused = useIsFocused();
  const inboxLoaded = useInbox((state) => state.loaded);
  const connection = useInbox((state) =>
    state.connections.find((item) => item.matchId === matchId),
  );
  const readReceipts = useAccount(
    (state) => state.account?.settings.readReceipts ?? false,
  );

  const myAnimes = useAccount((state) => state.account?.profile?.animes);

  const [messages, setMessages] = useState<Message[] | null>(null);
  const [outbox, setOutbox] = useState<
    (Message & { outgoing: OutgoingMessage })[]
  >([]);
  const [readAt, setReadAt] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [gone, setGone] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [typing, setTyping] = useState(false);
  const [selected, setSelected] = useState<Message | null>(null);
  const [reporting, setReporting] = useState<Message | null>(null);
  const [deleting, setDeleting] = useState<Message | null>(null);
  const [attaching, setAttaching] = useState(false);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const listRef = useRef<FlatList<Message>>(null);
  const channel = useRef<MatchChannel | null>(null);
  const stickToEnd = useRef(true);
  const lastSeen = useRef('');

  const load = useCallback(async () => {
    try {
      const page = await api.messages(matchId);
      setReadAt(page.readAt);
      setError('');
      setMessages((current) => {
        // Mantém as páginas antigas já abertas e troca o trecho recente.
        const oldest = page.messages[0]?.at ?? '';
        const older = (current ?? []).filter((item) => item.at < oldest);
        if (older.length === 0) {
          setHasOlder(page.messages.length === PAGE);
        }
        return [...older, ...page.messages];
      });
      const arrived = new Set(page.messages.map((item) => item.id));
      setOutbox((items) => items.filter((item) => !arrived.has(item.id)));
    } catch (cause) {
      const problem = toAppError(cause);
      if (problem.code === 'not_available') {
        setGone(true);
      } else {
        setError(problem.message);
      }
    }
  }, [matchId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    void load();
    channel.current = api.watchMatch(matchId, {
      onChange: () => void load(),
      onTyping: () => {
        setTyping(true);
        if (timer) {
          clearTimeout(timer);
        }
        timer = setTimeout(() => setTyping(false), TYPING_MS);
      },
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      channel.current?.stop();
      channel.current = null;
    };
  }, [load, matchId]);

  // Abrir a conversa já limpa o aviso do match; depois, cada mensagem nova
  // da outra pessoa é marcada como lida ao aparecer.
  const newest = messages?.filter((item) => !item.mine).at(-1);
  const seenKey = messages && (newest?.id ?? 'aberta');
  useEffect(() => {
    if (!isFocused || !seenKey || lastSeen.current === seenKey) {
      return;
    }
    lastSeen.current = seenKey;
    setTyping(false);
    api
      .markRead(matchId)
      .then(() => {
        if (readReceipts) {
          channel.current?.read();
        }
        return refreshInbox();
      })
      .catch(() => {
        // Sem conexão: tenta de novo na próxima atualização.
        lastSeen.current = '';
      });
  }, [isFocused, seenKey, matchId, readReceipts]);

  const all = useMemo<Message[]>(
    () => [...(messages ?? []), ...outbox],
    [messages, outbox],
  );
  const byId = useMemo(
    () => new Map(all.map((item) => [item.id, item])),
    [all],
  );
  const lastMine = messages?.filter((item) => item.mine).at(-1);

  async function deliver(outgoing: OutgoingMessage) {
    setOutbox((items) =>
      items.map((item) =>
        item.id === outgoing.id ? { ...item, pending: 'sending' } : item,
      ),
    );
    try {
      await api.send(matchId, outgoing);
      await load();
      void refreshInbox();
    } catch (cause) {
      setOutbox((items) =>
        items.map((item) =>
          item.id === outgoing.id ? { ...item, pending: 'failed' } : item,
        ),
      );
      showError(cause);
    }
  }

  function send(text: string, imageUri?: string) {
    const outgoing: OutgoingMessage = {
      id: newId(),
      text: text.trim(),
      imageUri,
      replyTo: replyTo?.id,
    };
    if (!outgoing.text && !imageUri) {
      return;
    }
    stickToEnd.current = true;
    setOutbox((items) => [
      ...items,
      {
        id: outgoing.id,
        mine: true,
        text: outgoing.text,
        image: imageUri ? { uri: imageUri } : null,
        replyTo: outgoing.replyTo ?? null,
        at: new Date().toISOString(),
        deleted: false,
        reactions: [],
        pending: 'sending',
        outgoing,
      },
    ]);
    setReplyTo(null);
    void deliver(outgoing);
  }

  function submit() {
    if (draft.trim() !== '') {
      send(draft);
      setDraft('');
    }
  }

  async function attach() {
    setAttaching(true);
    try {
      const photo = await selectProfilePhoto('gallery');
      if (photo) {
        send('', (await persistProfilePhoto(photo)).uri);
      }
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : messageOf(cause),
        'error',
      );
    } finally {
      setAttaching(false);
    }
  }

  async function loadOlder() {
    const oldest = messages?.[0];
    if (!oldest || loadingOlder) {
      return;
    }
    setLoadingOlder(true);
    stickToEnd.current = false;
    try {
      const page = await api.messages(matchId, oldest.at);
      setMessages((current) => [...page.messages, ...(current ?? [])]);
      setHasOlder(page.messages.length === PAGE);
    } catch (cause) {
      showError(cause);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function react(message: Message, emoji: string) {
    setSelected(null);
    const mine = message.reactions.find((item) => item.mine)?.emoji;
    try {
      await api.react(message.id, mine === emoji ? null : emoji);
      await load();
    } catch (cause) {
      showError(cause);
    }
  }

  async function remove(message: Message) {
    setDeleting(null);
    try {
      await api.deleteMessage(message.id);
      await load();
      void refreshInbox();
    } catch (cause) {
      showError(cause);
    }
  }

  function leave() {
    router.replace('/chats');
  }

  if (gone || (inboxLoaded && !connection && error === '')) {
    return (
      <AppScreen>
        <EmptyState
          icon="chat"
          title="Conversa não encontrada"
          description="Este match não existe mais ou foi desfeito."
          actionLabel="Ver conversas"
          onAction={leave}
        />
      </AppScreen>
    );
  }

  const person = connection?.person;
  // Só enquanto a pessoa ainda não escreveu nada nesta conversa.
  const ideas =
    person && messages && !hasOlder && draft === '' && !all.some((m) => m.mine)
      ? icebreakers((myAnimes ?? []).map((anime) => anime.title), person.animes)
      : [];
  const seen =
    lastMine && readAt && readAt >= lastMine.at && outbox.length === 0;

  return (
    <AppScreen maxWidth={760} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <IconButton
            icon="back"
            label="Voltar"
            color={colors.accent}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/chats')
            }
          />
          {person ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver perfil de ${person.name}`}
                onPress={() =>
                  router.push({
                    pathname: '/person/[id]',
                    params: { id: person.id },
                  })
                }
                style={styles.headerPerson}
              >
                <Avatar
                  source={person.photos[0]?.source}
                  name={person.name}
                  size={42}
                  frame={person.frame}
                />
                <View style={styles.flex}>
                  <Text style={styles.headerName} numberOfLines={1}>
                    {person.name}
                  </Text>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={styles.headerStatus}
                  >
                    {typing
                      ? 'digitando…'
                      : person.fictional
                        ? 'Perfil fictício • conversa simulada'
                        : 'Ver perfil'}
                  </Text>
                </View>
              </Pressable>
              <PersonMenu person={person} matchId={matchId} onGone={leave} />
            </>
          ) : (
            <View style={styles.flex}>
              <Skeleton height={42} width={180} />
            </View>
          )}
        </View>

        {messages === null ? (
          error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <View style={styles.loading}>
              <Skeleton height={48} width="60%" />
              <Skeleton height={48} width="45%" />
              <Skeleton height={48} width="70%" />
            </View>
          )
        ) : (
          <FlatList
            ref={listRef}
            data={all}
            keyExtractor={(item) => item.id}
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            onContentSizeChange={() => {
              if (stickToEnd.current) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            onScroll={({ nativeEvent: event }) => {
              stickToEnd.current =
                event.contentOffset.y + event.layoutMeasurement.height >
                event.contentSize.height - 80;
            }}
            scrollEventThrottle={100}
            ListHeaderComponent={
              hasOlder ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={loadOlder}
                  style={styles.older}
                >
                  {loadingOlder ? (
                    <ActivityIndicator color={colors.accent} />
                  ) : (
                    <Text style={styles.olderText}>
                      Carregar mensagens anteriores
                    </Text>
                  )}
                </Pressable>
              ) : (
                <Text style={styles.safety}>
                  Nunca envie dinheiro, senhas ou códigos. Se algo incomodar,
                  use “…” para bloquear ou denunciar.
                </Text>
              )
            }
            renderItem={({ item, index }) => {
              const day = dayLabel(item.at);
              const before = all[index - 1];
              return (
                <>
                  {(!before || dayLabel(before.at) !== day) && (
                    <Text style={styles.day}>{day}</Text>
                  )}
                  <Bubble
                    message={item}
                    replied={
                      item.replyTo
                        ? (byId.get(item.replyTo) ?? null)
                        : undefined
                    }
                    onPress={() => {
                      const waiting = outbox.find((x) => x.id === item.id);
                      if (!waiting) {
                        setSelected(item);
                      } else if (waiting.pending === 'failed') {
                        void deliver(waiting.outgoing);
                      }
                    }}
                  />
                </>
              );
            }}
            ListFooterComponent={
              typing ? (
                <View style={[styles.bubble, styles.other]}>
                  <Text style={styles.text}>•••</Text>
                </View>
              ) : seen ? (
                <Text style={styles.seen}>Lida</Text>
              ) : undefined
            }
          />
        )}

        {ideas.length > 0 && (
          <View style={styles.ideas}>
            <Text style={styles.ideasTitle}>Ideias para começar</Text>
            {ideas.map((idea) => (
              <Pressable
                key={idea}
                accessibilityRole="button"
                accessibilityHint="Coloca o texto no campo para você editar e enviar"
                onPress={() => {
                  setDraft(idea);
                  inputRef.current?.focus();
                }}
                style={({ pressed }) => [
                  styles.idea,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.ideaText}>{idea}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {replyTo && (
          <View style={styles.replying}>
            <Icon name="reply" size={18} color={colors.accent} />
            <Text style={styles.replyingText} numberOfLines={1}>
              {preview(replyTo)}
            </Text>
            <IconButton
              icon="close"
              label="Cancelar resposta"
              size={18}
              color={colors.muted}
              onPress={() => setReplyTo(null)}
            />
          </View>
        )}

        <View style={styles.composer}>
          <IconButton
            icon="image"
            label="Enviar imagem"
            color={colors.accent}
            disabled={attaching || !person}
            onPress={attach}
          />
          <TextInput
            ref={inputRef}
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              if (text) {
                channel.current?.typing();
              }
            }}
            placeholder={person ? `Mensagem para ${person.name}…` : 'Mensagem…'}
            placeholderTextColor={colors.muted}
            accessibilityLabel="Escrever mensagem"
            multiline
            // No computador: Enter envia, Shift+Enter quebra a linha.
            onKeyPress={(event) => {
              if (Platform.OS !== 'web') {
                return;
              }
              const key = event.nativeEvent as unknown as KeyboardEvent;
              if (key.key === 'Enter' && !key.shiftKey && !key.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            maxLength={1000}
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar mensagem"
            aria-disabled={draft.trim() === ''}
            disabled={draft.trim() === ''}
            onPress={submit}
            style={({ pressed }) => [
              styles.send,
              draft.trim() === '' && styles.sendDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Icon name="send" size={22} strokeWidth={2.8} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Dialog
        visible={selected !== null}
        title="Mensagem"
        onClose={() => setSelected(null)}
      >
        {selected && (
          <>
            <View style={styles.reactionPicker}>
              {REACTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  accessibilityRole="button"
                  accessibilityLabel={`Reagir com ${emoji}`}
                  onPress={() => react(selected, emoji)}
                  style={[
                    styles.reactionOption,
                    selected.reactions.some(
                      (item) => item.mine && item.emoji === emoji,
                    ) && styles.reactionActive,
                  ]}
                >
                  <Text style={styles.reactionEmoji}>{emoji}</Text>
                </Pressable>
              ))}
            </View>
            <Group>
              <LinkRow
                icon="reply"
                label="Responder"
                onPress={() => {
                  setReplyTo(selected);
                  setSelected(null);
                }}
              />
              {selected.mine ? (
                <LinkRow
                  icon="trash"
                  label="Apagar para os dois"
                  danger
                  onPress={() => {
                    setDeleting(selected);
                    setSelected(null);
                  }}
                />
              ) : (
                <LinkRow
                  icon="flag"
                  label="Denunciar mensagem"
                  danger
                  onPress={() => {
                    setReporting(selected);
                    setSelected(null);
                  }}
                />
              )}
            </Group>
          </>
        )}
      </Dialog>
      <ConfirmDialog
        visible={deleting !== null}
        title="Apagar mensagem?"
        text="Ela some da conversa para vocês dois."
        confirmLabel="Apagar"
        onConfirm={() => deleting && remove(deleting)}
        onClose={() => setDeleting(null)}
      />
      {person && (
        <ReportDialog
          person={person}
          messageId={reporting?.id}
          visible={reporting !== null}
          onClose={() => setReporting(null)}
          onBlocked={() => {
            void refreshInbox();
            leave();
          }}
        />
      )}
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerPerson: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerName: { color: c.text, fontSize: 17, fontWeight: '700' },
  headerStatus: { color: c.muted, fontSize: 13 },
  loading: { gap: 12, padding: 16 },
  list: { padding: 14, gap: 6 },
  older: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  olderText: { color: c.accent, fontSize: 14, fontWeight: '600' },
  safety: {
    color: c.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  day: {
    color: c.muted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 10,
  },
  mineWrap: { alignSelf: 'flex-end', maxWidth: '80%' },
  otherWrap: { alignSelf: 'flex-start', maxWidth: '80%' },
  bubble: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: c.accentStrong,
    borderBottomRightRadius: 5,
  },
  other: {
    alignSelf: 'flex-start',
    backgroundColor: c.surfaceHigh,
    borderBottomLeftRadius: 5,
  },
  deleted: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: c.border,
  },
  deletedText: { color: c.muted, fontSize: 15, fontStyle: 'italic' },
  text: { color: c.text, fontSize: 16, lineHeight: 22 },
  textMine: { color: '#FFFFFF' },
  time: { color: c.muted, fontSize: 11, alignSelf: 'flex-end', marginTop: 2 },
  timeMine: { color: '#FFFFFF' },
  quote: {
    color: c.textSoft,
    fontSize: 13,
    borderLeftWidth: 3,
    borderLeftColor: c.accent,
    paddingLeft: 8,
    marginBottom: 6,
  },
  quoteMine: { color: '#FFFFFF', borderLeftColor: '#FFFFFF' },
  image: { width: 220, height: 260, borderRadius: 12, marginBottom: 4 },
  hiddenImage: {
    width: 220,
    height: 130,
    gap: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    marginBottom: 4,
  },
  reactions: {
    alignSelf: 'flex-end',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginTop: -8,
    marginRight: 8,
    marginBottom: 4,
  },
  reactionText: { fontSize: 13 },
  seen: { color: c.muted, fontSize: 12, alignSelf: 'flex-end' },
  ideas: { gap: 8, paddingHorizontal: 14, paddingBottom: 6 },
  ideasTitle: { color: c.muted, fontSize: 13, fontWeight: '600' },
  idea: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  ideaText: { color: c.text, fontSize: 15, lineHeight: 20 },
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 16,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  replyingText: { flex: 1, color: c.textSoft, fontSize: 14 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    borderRadius: 24,
    color: c.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.accentStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { backgroundColor: c.muted, opacity: 0.5 },
  reactionPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reactionOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionActive: { backgroundColor: c.surfaceHigh },
  reactionEmoji: { fontSize: 26 },
}));
