import { useWindowDimensions } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Icon,
  type IconName,
} from '../../../src/components/icons/Icon';
import { useIsDesktop } from '../../../src/features/app/components';
import { unreadCount, useInbox } from '../../../src/store/inbox';
import { useColors } from '../../../src/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'discover', title: 'Descobrir', icon: 'cards' },
  { name: 'explore', title: 'Explorar', icon: 'compass' },
  { name: 'likes', title: 'Curtidas', icon: 'heart' },
  { name: 'chats', title: 'Conversas', icon: 'chat' },
  { name: 'profile', title: 'Perfil', icon: 'user' },
];

export default function TabsLayout() {
  const colors = useColors();
  const isDesktop = useIsDesktop();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const badges: Record<string, number> = {
    likes: useInbox((state) => state.received.length),
    chats: useInbox(unreadCount),
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: isDesktop
          ? { display: 'none' }
          : {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              height: 70 + bottom,
              paddingTop: 6,
              paddingBottom: 8 + bottom,
            },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          flexShrink: 0,
          // Em telas de 320 px, "Conversas" não cabe no tamanho normal.
          fontSize: width < 360 ? 10 : 11,
          lineHeight: 16,
          fontWeight: '600',
        },
        tabBarBadgeStyle: {
          backgroundColor: colors.accentStrong,
          color: '#FFFFFF',
          fontWeight: '700',
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarBadge: badges[name] || undefined,
            tabBarIcon: ({ focused }) => (
              <Icon
                name={icon}
                size={25}
                color={focused ? colors.accent : colors.muted}
                filled={focused && icon !== 'compass'}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
