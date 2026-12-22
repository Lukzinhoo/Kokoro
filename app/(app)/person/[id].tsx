import { useLocalSearchParams } from 'expo-router';

import { PersonScreen } from '../../../src/features/app/PersonScreen';

export default function PersonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // `key`: trocar de endereço na barra lateral recomeça a tela.
  return <PersonScreen key={id} id={id} />;
}
