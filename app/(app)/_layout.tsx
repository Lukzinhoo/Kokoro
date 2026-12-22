import { Redirect, Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';

import { Icon } from '../../src/components/icons/Icon';
import { palette } from '../../src/features/app/components';
import { useKokoroStore } from '../../src/store/useKokoroStore';

export default function AppLayout() {
  const { width } = useWindowDimensions();
  const hydrated = useKokoroStore((state) => state.hydrated);
  const sessionEmail = useKokoroStore((state) => state.sessionEmail);
  const hasProfile = useKokoroStore((state) => state.profile !== null);

  if (hydrated && (!sessionEmail || !hasProfile)) {
    return <Redirect href="/" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.background,
          borderTopColor: palette.border,
          height: 70,
          // Em telas largas, mantém as abas juntas no centro.
          paddingHorizontal: Math.max(0, (width - 640) / 2),
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        sceneStyle: {
          backgroundColor: palette.background,
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Descobrir',
          tabBarIcon: ({ focused }) => (
            <Icon name="cards" size={25} color={focused ? palette.accent : palette.muted} filled={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: 'Matches',
          tabBarIcon: ({ focused }) => (
            <Icon name="heart" size={25} color={focused ? palette.accent : palette.muted} filled={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Conversas',
          tabBarIcon: ({ focused }) => (
            <Icon name="chat" size={25} color={focused ? palette.accent : palette.muted} filled={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <Icon name="user" size={25} color={focused ? palette.accent : palette.muted} filled={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
