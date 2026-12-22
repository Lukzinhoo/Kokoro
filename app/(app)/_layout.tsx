import { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect, Stack } from 'expo-router';

import { KokoroSymbol } from '../../src/components/branding/KokoroLogo';
import { api } from '../../src/data';
import {
  AppScreen,
  EmptyState,
  ErrorState,
  useIsDesktop,
} from '../../src/features/app/components';
import { Sidebar } from '../../src/features/app/Sidebar';
import { refreshAccount, useAccount } from '../../src/store/account';
import { startInbox } from '../../src/store/inbox';
import { useColors } from '../../src/theme';

export const unstable_settings = { anchor: '(tabs)' };

/** Só passa daqui quem entrou e concluiu o perfil. */
export default function AppLayout() {
  const colors = useColors();
  const isDesktop = useIsDesktop();
  const status = useAccount((state) => state.status);
  const errorMessage = useAccount((state) => state.errorMessage);
  const ready = status === 'ready';

  useEffect(() => (ready ? startInbox() : undefined), [ready]);

  if (status === 'loading') {
    return (
      <View
        accessibilityLabel="Carregando o Kokoro"
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <KokoroSymbol size={120} />
      </View>
    );
  }
  if (status === 'out') {
    return <Redirect href="/" />;
  }
  if (status === 'onboarding') {
    return <Redirect href="/register" />;
  }
  if (status === 'suspended') {
    return (
      <AppScreen>
        <EmptyState
          icon="ban"
          title="Conta suspensa"
          description="Sua conta foi suspensa por descumprir as diretrizes da comunidade."
          actionLabel="Sair"
          onAction={() => void api.signOut('local')}
        />
      </AppScreen>
    );
  }
  if (status === 'error') {
    return (
      <AppScreen>
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            useAccount.setState({ status: 'loading' });
            void refreshAccount().catch(() => {});
          }}
        />
      </AppScreen>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        backgroundColor: colors.background,
      }}
    >
      {isDesktop && <Sidebar />}
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
      </View>
    </View>
  );
}
