import { useLocalSearchParams } from 'expo-router';

import { ConfirmScreen } from '../src/features/auth/ConfirmScreen';

/** Destino dos links enviados por e-mail. */
export default function ConfirmRoute() {
  const { code, kind, error_code } = useLocalSearchParams<{
    code?: string;
    kind?: string;
    error_code?: string;
  }>();
  return (
    <ConfirmScreen
      code={code ?? ''}
      recovery={kind === 'recovery'}
      failed={Boolean(error_code)}
    />
  );
}
