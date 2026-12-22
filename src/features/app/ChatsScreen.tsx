import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppScreen, EmptyState, TopBar, useIsDesktop } from './components';
import { ConnectionList } from './ConnectionList';

export function ChatsScreen() {
  const router = useRouter();
  if (useIsDesktop()) {
    // As conversas já estão na barra lateral.
    return (
      <AppScreen>
        <EmptyState
          icon="chat"
          face="(・ω・)ノ"
        title="Suas conversas"
          description="Escolha alguém na lista ao lado para conversar."
          actionLabel="Descobrir pessoas"
          onAction={() => router.push('/discover')}
        />
      </AppScreen>
    );
  }
  return (
    <AppScreen>
      <TopBar />
      <View style={{ flex: 1 }}>
        <ConnectionList />
      </View>
    </AppScreen>
  );
}
