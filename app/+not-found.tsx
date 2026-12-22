import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SakuraBackground } from '../src/components/layout/SakuraBackground';
import { EmptyState } from '../src/features/app/components';

export default function NotFound() {
  const router = useRouter();

  return (
    <SakuraBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <EmptyState
          symbol="🌸"
          title="Página não encontrada"
          description="Este endereço não existe no Kokoro. Volte ao início para continuar sua história."
          actionLabel="Voltar ao início"
          onAction={() => router.replace('/')}
        />
      </SafeAreaView>
    </SakuraBackground>
  );
}
