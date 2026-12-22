import { useEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';

import { Icon, type IconName } from '../../components/icons/Icon';
import { api } from '../../data';
import type { Notice, NotificationType } from '../../data/types';
import { shortWhen } from '../../domain/time';
import { newNotices, refreshInbox, useInbox } from '../../store/inbox';
import { makeStyles, useColors } from '../../theme';
import {
  AppScreen,
  Avatar,
  BackHeader,
  EmptyState,
  IconButton,
} from './components';

const ICONS: Record<NotificationType, IconName> = {
  like: 'heart',
  super: 'star',
  match: 'heart',
  message: 'chat',
  account: 'shield',
};

export function NotificationsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const isFocused = useIsFocused();
  const notices = useInbox((state) => state.notices);
  const pending = useInbox(newNotices);

  // Abrir a tela é o bastante para marcar como lidas.
  useEffect(() => {
    if (isFocused && pending > 0) {
      const timer = setTimeout(() => {
        api
          .readNotices()
          .then(refreshInbox)
          .catch(() => {});
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isFocused, pending]);

  function open(notice: Notice) {
    if (notice.matchId) {
      router.push({
        pathname: '/chat/[matchId]',
        params: { matchId: notice.matchId },
      });
    } else if (notice.type === 'account') {
      router.push('/edit-profile');
    } else {
      router.push('/likes');
    }
  }

  return (
    <AppScreen>
      <BackHeader
        title="Notificações"
        right={
          <IconButton
            icon="settings"
            label="Escolher notificações"
            color={colors.textSoft}
            onPress={() => router.push('/settings/notifications')}
          />
        }
      />
      <FlatList
        data={notices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="bell"
            face="(￣ω￣)"
        title="Nada novo por aqui"
            description="Curtidas, matches e mensagens novas aparecem nesta tela."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => open(item)}
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <Avatar source={item.photo} name="" size={50} />
            <View style={styles.type}>
              <Icon name={ICONS[item.type]} size={12} filled />
            </View>
            <View style={styles.body}>
              <Text style={[styles.text, !item.read && styles.unread]}>
                {item.text}
              </Text>
              <Text style={styles.when}>{shortWhen(item.at)}</Text>
            </View>
            {!item.read && (
              <View style={styles.dot} accessibilityLabel="Não lida" />
            )}
          </Pressable>
        )}
      />
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  list: { flexGrow: 1, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  rowPressed: { backgroundColor: c.surface },
  type: {
    position: 'absolute',
    left: 50,
    bottom: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accentStrong,
    borderWidth: 2,
    borderColor: c.background,
  },
  body: { flex: 1 },
  text: { color: c.textSoft, fontSize: 15, lineHeight: 21 },
  unread: { color: c.text, fontWeight: '700' },
  when: { color: c.muted, fontSize: 13, marginTop: 1 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: c.accent },
}));
