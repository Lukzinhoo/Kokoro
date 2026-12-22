import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { refreshInbox } from '../store/inbox';
import { useAccount } from '../store/account';
import { useToast } from '../store/toast';

const TOAST_MS = 4000;

export function ToastHost() {
  const toast = useToast((state) => state.toast);
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(
      () => useToast.setState({ toast: null }),
      TOAST_MS,
    );
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.host, { top: top + 14 }]}
    >
      {toast && (
        <Animated.View
          key={toast.id}
          entering={FadeInUp.duration(180)}
          exiting={FadeOutUp.duration(150)}
          style={[styles.toast, toast.tone === 'error' && styles.error]}
        >
          <Text style={styles.text}>{toast.text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

/** Na web o navegador avisa quando a conexão cai e volta. */
export function OfflineBanner() {
  const { top } = useSafeAreaInsets();
  const [offline, setOffline] = useState(
    () => Platform.OS === 'web' && !navigator.onLine,
  );

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    const lost = () => setOffline(true);
    const back = () => {
      setOffline(false);
      if (useAccount.getState().status === 'ready') {
        void refreshInbox();
      }
    };
    window.addEventListener('offline', lost);
    window.addEventListener('online', back);
    return () => {
      window.removeEventListener('offline', lost);
      window.removeEventListener('online', back);
    };
  }, []);

  if (!offline) {
    return null;
  }
  return (
    <View
      accessibilityRole="alert"
      style={[styles.offline, { paddingTop: top + 8 }]}
    >
      <Text style={styles.text}>
        Sem conexão. Vamos tentar de novo quando ela voltar.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toast: {
    maxWidth: 460,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: '#2F2A3B',
    borderWidth: 1,
    borderColor: '#4A4359',
  },
  error: { backgroundColor: '#7E1D26', borderColor: '#A93641' },
  text: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  offline: {
    paddingBottom: 8,
    paddingHorizontal: 16,
    backgroundColor: '#7E1D26',
  },
});
