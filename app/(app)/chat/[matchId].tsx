import { useLocalSearchParams } from 'expo-router';

import { ChatScreen } from '../../../src/features/app/ChatScreen';

export default function ChatRoute() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  return <ChatScreen matchId={matchId ?? ''} />;
}
