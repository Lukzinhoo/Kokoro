import { Redirect } from 'expo-router';

/** Endereço antigo: os matches agora ficam em Curtidas. */
export default function MatchesRoute() {
  return <Redirect href={{ pathname: '/likes', params: { tab: 'matches' } }} />;
}
