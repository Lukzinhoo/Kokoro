import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { api } from '../../data';
import { refreshAccount, useAccount } from '../../store/account';
import { showError, showToast } from '../../store/toast';
import { AppScreen, Button, EmptyState, TopBar } from './components';
import { Deck, EmptyDeck } from './Deck';

export function DiscoverScreen() {
  const router = useRouter();
  const settings = useAccount((state) => state.account?.settings);
  const paused = useAccount((state) => state.account?.paused ?? false);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);

  async function resume() {
    try {
      await api.setPaused(false);
      await refreshAccount();
    } catch (error) {
      showError(error);
    }
  }

  async function seePassedAgain() {
    setBusy(true);
    try {
      const total = await api.resetPasses();
      if (total === 0) {
        showToast('Não há perfis passados para rever.');
      } else {
        setRound(round + 1);
      }
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  // Preferências novas recomeçam a fila.
  const deckKey = `${round}:${JSON.stringify([
    settings?.showMe,
    settings?.minAge,
    settings?.maxAge,
    settings?.maxDistanceKm,
    settings?.intentions,
    settings?.interests,
  ])}`;

  return (
    <AppScreen maxWidth={440}>
      <TopBar />
      {paused ? (
        <EmptyState
          icon="pause"
          face="(－ω－) zzZ"
        title="Seu perfil está pausado"
          description="Você não aparece para ninguém novo, mas suas conversas continuam. Reative para voltar a descobrir pessoas."
          actionLabel="Reativar perfil"
          onAction={resume}
        />
      ) : (
        <Deck
          key={deckKey}
          empty={
            <>
              <EmptyDeck
                onAdjust={() => router.push('/settings/discovery')}
              />
              <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <Button
                  label="Rever quem eu passei"
                  variant="plain"
                  busy={busy}
                  onPress={seePassedAgain}
                />
              </View>
            </>
          }
        />
      )}
    </AppScreen>
  );
}
