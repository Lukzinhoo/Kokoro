import { useRouter } from 'expo-router';

import { RegisterScreen } from '../../src/features/onboarding/RegisterScreen';

export default function RegisterRoute() {
  const router = useRouter();

  return (
    <RegisterScreen
      onFinish={() => router.replace('/(app)/discover')}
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
