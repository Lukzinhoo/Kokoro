import { useRouter } from 'expo-router';

import { AppScreen, EmptyState } from '../src/features/app/components';

export default function NotFound() {
  const router = useRouter();

  return (
    <AppScreen>
        <EmptyState
          icon="heart"
          title="Página não encontrada"
          description="Este endereço não existe no Kokoro. Volte ao início para continuar sua história."
          actionLabel="Voltar ao início"
          onAction={() => router.replace('/')}
        />
      </AppScreen>
  );
}
