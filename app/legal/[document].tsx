import { useLocalSearchParams } from 'expo-router';

import { LegalScreen } from '../../src/features/app/LegalScreen';

export default function LegalRoute() {
  const { document } = useLocalSearchParams<{ document: string }>();
  // `key`: trocar de endereço na barra lateral recomeça a tela.
  return <LegalScreen key={document} document={document} />;
}
