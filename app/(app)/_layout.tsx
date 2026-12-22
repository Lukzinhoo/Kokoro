import { Redirect, Tabs } from 'expo-router';
import { Text, useWindowDimensions } from 'react-native';

import { useKokoroStore } from '../../src/store/useKokoroStore';

function TabIcon({
  symbol,
  focused,
}: {
  symbol: string;
  focused: boolean;
}) {
  return (
    <Text
      style={{
        fontSize: 21,
        color: focused ? '#EAA2C8' : '#82788F',
      }}
    >
      {symbol}
    </Text>
  );
}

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
          backgroundColor: '#1B1029',
          borderTopColor: 'rgba(234,162,200,0.35)',
          height: 76,
          // Em telas largas, mantém as abas juntas no centro.
          paddingHorizontal: Math.max(0, (width - 640) / 2),
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarActiveTintColor: '#EAA2C8',
        tabBarInactiveTintColor: '#82788F',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        sceneStyle: {
          backgroundColor: '#100B19',
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Descobrir',
          tabBarIcon: ({ focused }) => (
            <TabIcon symbol="🌸" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: 'Matches',
          tabBarIcon: ({ focused }) => (
            <TabIcon symbol="♥" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => (
            <TabIcon symbol="💬" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <TabIcon symbol="☺" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
