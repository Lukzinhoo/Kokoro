import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { api } from '../../data';
import { showError, showToast } from '../../store/toast';
import {
  AppScreen,
  Button,
  EmptyState,
  Field,
  ScreenTitle,
  Skeleton,
} from '../app/components';

/** Conclui o que o link do e-mail pediu: confirmar a conta ou nova senha. */
export function ConfirmScreen({
  code,
  recovery,
  failed,
}: {
  code: string;
  recovery: boolean;
  failed: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<'working' | 'password' | 'other'>(
    failed || !code ? 'other' : 'working',
  );
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const used = useRef(false);

  useEffect(() => {
    // O código só vale uma vez.
    if (phase !== 'working' || used.current) {
      return;
    }
    used.current = true;
    api
      .openLink(code)
      .then(() => {
        if (recovery) {
          setPhase('password');
        } else {
          showToast('E-mail confirmado.');
          router.replace('/');
        }
      })
      // Aberto em outro navegador ou aparelho: não dá para iniciar a sessão.
      .catch(() => setPhase('other'));
  }, [phase, code, recovery, router]);

  async function save() {
    setBusy(true);
    try {
      await api.setPassword(password);
      showToast('Senha alterada.');
      router.replace('/');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'working') {
    return (
      <AppScreen maxWidth={420}>
        <View style={{ padding: 24 }}>
          <Skeleton height={120} />
        </View>
      </AppScreen>
    );
  }

  if (phase === 'password') {
    return (
      <AppScreen maxWidth={420}>
        <View style={{ padding: 24 }}>
          <ScreenTitle title="Nova senha" />
          <Field
            label="Nova senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            hint="8 ou mais caracteres, com maiúscula, minúscula, número e símbolo."
            onSubmitEditing={save}
          />
          <Button
            label="Salvar nova senha"
            busy={busy}
            disabled={password.length < 8}
            onPress={save}
          />
        </View>
      </AppScreen>
    );
  }

  const [title, description] = failed
    ? [
        'Este link não vale mais',
        'Ele expirou ou já foi usado. Se você já confirmou o e-mail, é só entrar; senão, peça uma nova mensagem.',
      ]
    : recovery
      ? [
          'Abra no mesmo navegador',
          'Por segurança, o link de nova senha só funciona no navegador em que foi pedido.',
        ]
      : [
          'E-mail confirmado',
          'Agora volte ao aparelho em que você começou o cadastro ou entre com seu e-mail e senha.',
        ];

  return (
    <AppScreen maxWidth={480}>
      <EmptyState
        icon={failed || recovery ? 'help' : 'check'}
        title={title}
        description={description}
        actionLabel="Ir para o início"
        onAction={() => router.replace('/')}
      />
    </AppScreen>
  );
}
