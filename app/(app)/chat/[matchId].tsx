import { useLocalSearchParams } from 'expo-router';

import { ChatScreen } from '../../../src/features/app/ChatScreen';

export default function ChatRoute() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  // `key`: trocar de endereço na barra lateral recomeça a tela.
  return <ChatScreen key={matchId} matchId={matchId} />;
}
