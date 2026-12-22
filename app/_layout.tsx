import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { OfflineBanner, ToastHost } from '../src/components/Feedback';
import { startSession } from '../src/store/account';
import { useColors, useScheme } from '../src/theme';

export { ErrorBoundary } from '../src/components/ErrorBoundary';

export default function RootLayout() {
  const colors = useColors();
  const scheme = useScheme();

  useEffect(() => startSession(), []);

  // Mantém o fundo da página igual ao tema, inclusive na sobra da tela.
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.className = scheme === 'light' ? 'light' : '';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', colors.background);
    }
  }, [scheme, colors]);

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          title: 'Kokoro',
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <ToastHost />
    </GestureHandlerRootView>
  );
}
