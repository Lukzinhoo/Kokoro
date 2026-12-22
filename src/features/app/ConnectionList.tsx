import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';

import { Icon } from '../../components/icons/Icon';
import type { Connection } from '../../data/types';
import { shortWhen } from '../../domain/time';
import { refreshInbox, useInbox } from '../../store/inbox';
import { makeStyles, useColors } from '../../theme';
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorState,
  Skeleton,
} from './components';

/** Já houve conversa de verdade: eu escrevi ou há mais que a saudação. */
function hasStarted({ last }: Connection): boolean {
  return last !== null;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Matches novos e conversas: aba no celular, barra lateral no computador. */
export function ConnectionList() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState('');
  const { loaded, error, connections } = useInbox();

  function open(matchId: string) {
    router.push({ pathname: '/chat/[matchId]', params: { matchId } });
  }

  if (!loaded) {
    return (
      <View style={styles.loading}>
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} height={62} />
        ))}
      </View>
    );
  }
  if (error && connections.length === 0) {
    return <ErrorState message={error} onRetry={refreshInbox} />;
  }
  if (connections.length === 0) {
    return (
      <EmptyState
        icon="chat"
        face="(・ω・)ノ"
        title="Nenhuma conversa ainda"
        description="Quando alguém curtir você de volta, vocês podem conversar por aqui."
        actionLabel="Descobrir pessoas"
        onAction={() => router.push('/discover')}
      />
    );
  }

  const term = normalize(search.trim());
  const shown = connections.filter(
    ({ person, last }) =>
      term === '' ||
      normalize(person.name).includes(term) ||
      normalize(last?.text ?? '').includes(term),
  );
  const fresh = shown.filter((item) => !hasStarted(item));
  const talking = shown
    .filter(hasStarted)
    .sort((a, b) => b.last!.at.localeCompare(a.last!.at));

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar conversas"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Buscar conversas"
          style={styles.searchInput}
        />
      </View>

      {shown.length === 0 && (
        <Text style={styles.hint}>Nada encontrado para “{search}”.</Text>
      )}

      {fresh.length > 0 && (
        <>
          <Text style={styles.heading}>Novos matches</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.fresh}
          >
            {fresh.map(({ matchId, person }) => (
              <Pressable
                key={matchId}
                accessibilityRole="button"
                accessibilityLabel={`Conversar com ${person.name}`}
                onPress={() => open(matchId)}
                style={({ pressed }) => [
                  styles.freshItem,
                  pressed && styles.pressed,
                ]}
              >
                <Avatar
                  source={person.photos[0]?.source}
                  name={person.name}
                  size={68}
                  ring
                  frame={person.frame}
                />
                <Text style={styles.freshName} numberOfLines={1}>
                  {person.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      {talking.length > 0 && <Text style={styles.heading}>Mensagens</Text>}
      {talking.map(({ matchId, person, last, unread }) => (
        <Pressable
          key={matchId}
          accessibilityRole="button"
          accessibilityLabel={`Conversar com ${person.name}${unread > 0 ? `, ${unread} não lidas` : ''}`}
          onPress={() => open(matchId)}
          style={({ pressed }) => [
            styles.row,
            (pressed || pathname === `/chat/${matchId}`) && styles.rowActive,
          ]}
        >
          <Avatar
            source={person.photos[0]?.source}
            name={person.name}
            size={56}
            frame={person.frame}
          />
          <View style={styles.rowBody}>
            <View style={styles.rowTop}>
              <Text style={styles.name} numberOfLines={1}>
                {person.name}
              </Text>
              <Text style={styles.when}>{shortWhen(last!.at)}</Text>
            </View>
            <View style={styles.rowTop}>
              <Text
                style={[styles.preview, unread > 0 && styles.previewUnread]}
                numberOfLines={1}
              >
                {last!.mine ? 'Você: ' : ''}
                {last!.text}
              </Text>
              <Badge count={unread} />
            </View>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingBottom: 24 },
  loading: { gap: 12, padding: 16 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 18,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: c.surface,
  },
  searchInput: { flex: 1, height: 44, color: c.text, fontSize: 16 },
  heading: {
    color: c.accent,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  fresh: { gap: 12, paddingHorizontal: 16, paddingBottom: 22 },
  freshItem: { width: 78, alignItems: 'center' },
  freshName: {
    color: c.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  hint: { color: c.muted, fontSize: 15, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowActive: { backgroundColor: c.surface },
  rowBody: { flex: 1, minWidth: 0 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  name: { flexShrink: 1, color: c.text, fontSize: 17, fontWeight: '700' },
  when: { color: c.muted, fontSize: 12 },
  preview: { flex: 1, color: c.muted, fontSize: 15, marginTop: 2 },
  previewUnread: { color: c.text, fontWeight: '600' },
  pressed: { opacity: 0.8 },
}));
