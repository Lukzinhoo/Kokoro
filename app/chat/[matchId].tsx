import { Redirect, useLocalSearchParams } from 'expo-router';

import { ChatScreen } from '../../src/features/app/ChatScreen';
import { useKokoroStore } from '../../src/store/useKokoroStore';

/**
 * Fica fora do grupo de abas: como aba oculta, abrir ou recarregar
 * /chat/<id> no navegador caía em Descobrir.
 */
export default function ChatRoute() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const hydrated = useKokoroStore((state) => state.hydrated);
  const sessionEmail = useKokoroStore((state) => state.sessionEmail);
  const hasProfile = useKokoroStore((state) => state.profile !== null);

  if (!hydrated) {
    return null;
  }

  if (!sessionEmail || !hasProfile) {
    return <Redirect href="/" />;
  }

  return <ChatScreen matchId={matchId ?? ''} />;
}
