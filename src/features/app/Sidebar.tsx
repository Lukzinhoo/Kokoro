import { Pressable, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';

import { KokoroSymbol } from '../../components/branding/KokoroLogo';
import { Icon, type IconName } from '../../components/icons/Icon';
import { useAccount } from '../../store/account';
import { newNotices, unreadCount, useInbox } from '../../store/inbox';
import { makeStyles, useColors } from '../../theme';
import { ConnectionList } from './ConnectionList';
import { Avatar, Badge } from './components';

const LINKS: { href: string; icon: IconName; label: string }[] = [
  { href: '/discover', icon: 'cards', label: 'Descobrir' },
  { href: '/explore', icon: 'compass', label: 'Explorar' },
  { href: '/likes', icon: 'heart', label: 'Curtidas' },
  { href: '/notifications', icon: 'bell', label: 'Notificações' },
  { href: '/settings', icon: 'settings', label: 'Configurações' },
];

/** Navegação do computador, sempre com matches e conversas à vista. */
export function Sidebar() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const pathname = usePathname();
  const me = useAccount((state) => state.account?.profile);
  const likes = useInbox((state) => state.received.length);
  const notices = useInbox(newNotices);
  const unread = useInbox(unreadCount);
  const counts: Record<string, number> = {
    '/likes': likes,
    '/notifications': notices,
  };

  return (
    <View style={styles.sidebar} role="navigation">
      <View style={styles.top}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Kokoro, ir para Descobrir"
          onPress={() => router.navigate('/discover')}
          style={styles.brand}
        >
          <KokoroSymbol size={36} />
          <Text style={styles.wordmark}>kokoro</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Meu perfil"
          onPress={() => router.navigate('/profile')}
          style={[
            styles.me,
            pathname === '/profile' && styles.linkActive,
          ]}
        >
          <Avatar
            source={me?.photos[0]?.source}
            name={me?.firstName ?? ''}
            size={34}
          />
          <Text style={styles.meName} numberOfLines={1}>
            {me?.firstName}
          </Text>
        </Pressable>
      </View>

      <View style={styles.links}>
        {LINKS.map(({ href, icon, label }) => {
          const active = pathname.startsWith(href);
          return (
            <Pressable
              key={href}
              accessibilityRole="link"
              {...(active && { 'aria-current': 'page' })}
              onPress={() => router.navigate(href as '/discover')}
              style={({ hovered }) => [
                styles.link,
                (active || hovered) && styles.linkActive,
              ]}
            >
              <Icon
                name={icon}
                size={21}
                color={active ? colors.accent : colors.textSoft}
                filled={active && icon !== 'compass' && icon !== 'settings'}
              />
              <Text
                style={[styles.linkText, active && styles.linkTextActive]}
              >
                {label}
              </Text>
              <Badge count={counts[href] ?? 0} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          Conversas
        </Text>
        <Badge count={unread} />
      </View>
      <View style={styles.flex}>
        <ConnectionList />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  sidebar: {
    width: 350,
    backgroundColor: c.background,
    borderRightWidth: 1,
    borderRightColor: c.border,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    height: 68,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wordmark: {
    color: c.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -1,
  },
  me: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 170,
    padding: 5,
    paddingRight: 12,
    borderRadius: 24,
  },
  meName: { flexShrink: 1, color: c.text, fontSize: 15, fontWeight: '700' },
  links: { paddingHorizontal: 10, gap: 2, marginBottom: 14 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  linkActive: { backgroundColor: c.surface },
  linkText: { flex: 1, color: c.textSoft, fontSize: 16, fontWeight: '500' },
  linkTextActive: { color: c.text, fontWeight: '700' },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  title: { color: c.text, fontSize: 18, fontWeight: '800' },
}));
