import { create } from 'zustand';

import { api } from '../data';
import { toAppError } from '../data/errors';
import type { Account } from '../data/types';
import { clearDraft } from '../services/registrationDraft';

interface AccountState {
  /**
   * loading: lendo a sessão; out: sem login; onboarding: login sem perfil
   * completo; ready: pode usar o app; error: não deu para carregar.
   */
  status: 'loading' | 'out' | 'onboarding' | 'ready' | 'suspended' | 'error';
  email: string | null;
  account: Account | null;
  errorMessage: string;
}

export const useAccount = create<AccountState>(() => ({
  status: 'loading',
  email: null,
  account: null,
  errorMessage: '',
}));

/** Recarrega a conta. Lança erro só para quem chamou querer tratar. */
export async function refreshAccount(): Promise<Account | null> {
  const { email } = useAccount.getState();
  if (!email) {
    return null;
  }
  try {
    const account = await api.account();
    // A pessoa pode ter saído enquanto a resposta não chegava.
    if (useAccount.getState().email !== email) {
      return null;
    }
    useAccount.setState({
      account,
      status: account.suspended
        ? 'suspended'
        : account.complete
          ? 'ready'
          : 'onboarding',
      errorMessage: '',
    });
    return account;
  } catch (cause) {
    const error = toAppError(cause);
    if (error.code === 'not_authenticated') {
      await api.signOut('local').catch(() => {});
      return null;
    }
    // Com dados já na tela, uma queda de rede não derruba o app.
    if (useAccount.getState().account === null) {
      useAccount.setState({ status: 'error', errorMessage: error.message });
    }
    throw error;
  }
}

export function startSession(): () => void {
  return api.watchSession((email) => {
    const previous = useAccount.getState();
    if (email === null) {
      if (previous.email) {
        // Saiu da conta: as respostas não ficam para quem usar o aparelho.
        clearDraft();
      }
      useAccount.setState({ status: 'out', email: null, account: null });
      return;
    }
    if (email !== previous.email) {
      useAccount.setState({ status: 'loading', email, account: null });
      // Fora do aviso de sessão: o cliente ainda segura a trava dela.
      setTimeout(() => void refreshAccount().catch(() => {}), 0);
    }
  });
}
