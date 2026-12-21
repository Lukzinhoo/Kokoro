import { useEffect } from 'react';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  GestureHandlerRootView,
} from 'react-native-gesture-handler';

import { readSession } from '../src/services/localAuth';
import { useKokoroStore } from '../src/store/useKokoroStore';

export default function RootLayout() {
  const setSessionEmail = useKokoroStore(
    (state) => state.setSessionEmail
  );

  // O SecureStore é a fonte da verdade da sessão local.
  useEffect(() => {
    readSession()
      .then((email) => setSessionEmail(email))
      .catch(() => setSessionEmail(null));
  }, [setSessionEmail]);

  return (
    <GestureHandlerRootView
      style={{
        flex: 1,
        backgroundColor: '#100B19',
      }}
    >
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: {
            backgroundColor: '#100B19',
          },
        }}
      />
    </GestureHandlerRootView>
  );
}
