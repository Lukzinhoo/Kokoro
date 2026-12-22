import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import { SakuraBackground } from '../../src/components/layout/SakuraBackground';
import {
  RegisterScreen,
  type RegistrationAnswers,
} from '../../src/features/onboarding/RegisterScreen';
import { readDraft } from '../../src/services/registrationDraft';
import { useAccount } from '../../src/store/account';

export default function RegisterRoute() {
  const router = useRouter();
  const loading = useAccount((state) => state.status === 'loading');
  const [draft, setDraft] = useState<RegistrationAnswers | null | undefined>();

  // Espera a sessão e as respostas guardadas antes de escolher a etapa.
  const waiting = loading && draft === undefined;
  useEffect(() => {
    if (!waiting) {
      const { status, email } = useAccount.getState();
      const reading =
        status === 'onboarding' && email
          ? readDraft<RegistrationAnswers>(email)
          : Promise.resolve(null);
      void reading.then((found) =>
        setDraft((current) => (current === undefined ? found : current)),
      );
    }
  }, [waiting]);

  if (draft === undefined) {
    return <SakuraBackground>{null}</SakuraBackground>;
  }
  return (
    <RegisterScreen
      draft={draft}
      onLeave={() => router.replace('/')}
      onFinish={() => router.replace('/discover')}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/');
        }
      }}
    />
  );
}
