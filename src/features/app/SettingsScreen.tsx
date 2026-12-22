import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';

import { api } from '../../data';
import { AppError } from '../../data/errors';
import {
  DEFAULT_SETTINGS,
  type NotificationType,
  type Settings,
  type ShowMe,
} from '../../data/types';
import { LEGAL } from '../../domain/legal';
import {
  ARCHETYPE_OPTIONS,
  INTENTION_OPTIONS,
  INTEREST_OPTIONS,
} from '../../domain/options';
import { planOf } from '../../domain/plans';
import { SEARCH_LABELS } from '../../domain/profile';
import { dayLabel } from '../../domain/time';
import { refreshAccount, useAccount } from '../../store/account';
import { refreshInbox } from '../../store/inbox';
import { showError, showToast } from '../../store/toast';
import {
  makeStyles,
  useThemePreference,
  type ThemePreference,
} from '../../theme';
import {
  AppScreen,
  BackHeader,
  Button,
  ChoiceChips,
  Dialog,
  EmptyState,
  Field,
  Group,
  IconButton,
  LinkRow,
  Section,
  SwitchRow,
} from './components';

const THEMES: { id: ThemePreference; label: string }[] = [
  { id: 'system', label: 'Igual ao aparelho' },
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Escuro' },
];

/** Aplica na hora e volta atrás se o servidor recusar. */
async function change(patch: Partial<Settings>): Promise<void> {
  const { account } = useAccount.getState();
  if (!account) {
    return;
  }
  useAccount.setState({
    account: { ...account, settings: { ...account.settings, ...patch } },
  });
  try {
    await api.saveSettings(patch);
  } catch (error) {
    showError(error);
    await refreshAccount().catch(() => {});
  }
}

function useSettings(): Settings {
  return useAccount((state) => state.account?.settings) ?? DEFAULT_SETTINGS;
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <AppScreen edges={['top', 'bottom']}>
      <BackHeader title={title} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        {children}
      </ScrollView>
    </AppScreen>
  );
}

export function SettingsScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { email, account } = useAccount();
  const { preference, setPreference } = useThemePreference();
  const [busy, setBusy] = useState(false);
  const paused = account?.paused ?? false;

  const open = (section: string) => () =>
    router.push({ pathname: '/settings/[section]', params: { section } });

  async function togglePause(next: boolean) {
    try {
      await api.setPaused(next);
      await refreshAccount();
      showToast(next ? 'Perfil pausado.' : 'Perfil reativado.');
    } catch (error) {
      showError(error);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await api.signOut('local');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Configurações">
      <Group title={email ?? 'Conta'}>
        <LinkRow
          icon="pencil"
          label="Editar perfil"
          onPress={() => router.push('/edit-profile')}
        />
        <LinkRow
          icon="lock"
          label="Senha e sessões"
          onPress={open('security')}
        />
        <LinkRow
          icon="download"
          label="Meus dados e exclusão"
          onPress={open('data')}
        />
      </Group>
      <Group title="Planos">
        <LinkRow
          icon="star"
          label="Meu plano"
          value={planOf(account?.membership.plan ?? 'free').name}
          onPress={() => router.push('/plans')}
        />
        <LinkRow
          icon="image"
          label="Estilo do perfil"
          onPress={() => router.push('/style')}
        />
      </Group>
      <Group title="Descoberta">
        <LinkRow
          icon="cards"
          label="Quem eu quero conhecer"
          onPress={open('discovery')}
        />
        <LinkRow
          icon="pin"
          label="Localização"
          value={account?.locationUpdatedAt ? 'Ativada' : 'Desativada'}
          onPress={open('location')}
        />
        <SwitchRow
          label="Pausar perfil"
          description="Você deixa de aparecer para pessoas novas. As conversas continuam."
          value={paused}
          onChange={togglePause}
        />
      </Group>
      <Group title="Privacidade e avisos">
        <LinkRow icon="eye" label="Privacidade" onPress={open('privacy')} />
        <LinkRow
          icon="bell"
          label="Notificações"
          onPress={open('notifications')}
        />
        <LinkRow
          icon="ban"
          label="Pessoas bloqueadas"
          onPress={open('blocked')}
        />
      </Group>
      <Section title="Aparência">
        <ChoiceChips
          options={THEMES}
          selected={[preference]}
          onChange={([next]) => setPreference(next as ThemePreference)}
        />
      </Section>
      <Group title="Ajuda">
        <LinkRow
          icon="help"
          label="Ajuda e segurança"
          onPress={open('help')}
        />
        {(['terms', 'privacy', 'community'] as const).map((id) => (
          <LinkRow
            key={id}
            icon="shield"
            label={LEGAL[id].title}
            onPress={() =>
              router.push({
                pathname: '/legal/[document]',
                params: { document: id },
              })
            }
          />
        ))}
      </Group>
      <View style={styles.signOut}>
        <Button
          label="Sair"
          icon="logout"
          variant="secondary"
          busy={busy}
          onPress={signOut}
        />
      </View>
    </Page>
  );
}

function Stepper({
  label,
  value,
  text,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const styles = useStyles();
  const set = (next: number) =>
    onChange(Math.min(max, Math.max(min, next)));
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <IconButton
        icon="back"
        label={`Diminuir ${label.toLowerCase()}`}
        disabled={value <= min}
        onPress={() => set(value - step)}
      />
      <Text accessibilityLiveRegion="polite" style={styles.stepValue}>
        {text}
      </Text>
      <IconButton
        icon="chevron"
        label={`Aumentar ${label.toLowerCase()}`}
        disabled={value >= max}
        onPress={() => set(value + step)}
      />
    </View>
  );
}

function Discovery() {
  const styles = useStyles();
  const router = useRouter();
  const saved = useSettings();
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const plan = useAccount((state) => state.account?.membership.plan) ?? 'free';
  const patch = (changes: Partial<Settings>) =>
    setDraft((current) => ({ ...current, ...changes }));

  async function save() {
    setBusy(true);
    const { showMe, minAge, maxAge, maxDistanceKm, intentions, interests } =
      draft;
    const { archetypes, watchMode } = draft;
    try {
      await api.saveSettings({
        showMe,
        minAge,
        maxAge,
        maxDistanceKm,
        intentions,
        interests,
        ...(plan !== 'free' && { archetypes, watchMode }),
      });
      await refreshAccount();
      showToast('Preferências salvas.');
      router.replace('/discover');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Quem eu quero conhecer">
      <Section title="Mostrar">
        <ChoiceChips
          options={Object.entries(SEARCH_LABELS).map(([id, label]) => ({
            id,
            label,
          }))}
          selected={[draft.showMe]}
          onChange={([showMe]) => patch({ showMe: showMe as ShowMe })}
        />
        <Text style={styles.hint}>
          Em “Todos” aparecem pessoas de qualquer gênero.
        </Text>
      </Section>
      <Section title="Idade e distância">
        <Stepper
          label="Idade mínima"
          value={draft.minAge}
          text={`${draft.minAge} anos`}
          min={18}
          max={draft.maxAge}
          step={1}
          onChange={(minAge) => patch({ minAge })}
        />
        <Stepper
          label="Idade máxima"
          value={draft.maxAge}
          text={`${draft.maxAge} anos`}
          min={draft.minAge}
          max={99}
          step={1}
          onChange={(maxAge) => patch({ maxAge })}
        />
        <Stepper
          label="Distância máxima"
          value={draft.maxDistanceKm}
          text={`${draft.maxDistanceKm} km`}
          min={5}
          max={500}
          step={draft.maxDistanceKm < 50 ? 5 : 25}
          onChange={(maxDistanceKm) => patch({ maxDistanceKm })}
        />
        <Text style={styles.hint}>
          Quem não informou a localização continua aparecendo, sem distância.
        </Text>
      </Section>
      <Section title="Objetivo (opcional)">
        <ChoiceChips
          options={INTENTION_OPTIONS}
          selected={draft.intentions}
          multiple
          onChange={(intentions) => patch({ intentions })}
        />
      </Section>
      <Section title="Com algum destes interesses (opcional)">
        <ChoiceChips
          options={INTEREST_OPTIONS}
          selected={draft.interests}
          multiple
          onChange={(interests) => patch({ interests })}
        />
      </Section>
      <Section title="Filtros otaku">
        {plan === 'free' ? (
          <>
            <Text style={styles.text}>
              Filtre por arquétipo de personagem e por quem vê legendado ou
              dublado. Faz parte dos planos Senpai e Sensei.
            </Text>
            <View style={styles.save}>
              <Button
                label="Ver planos"
                icon="star"
                variant="secondary"
                onPress={() => router.push('/plans')}
              />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.filter}>Arquétipos (vazio mostra todos)</Text>
            <ChoiceChips
              options={ARCHETYPE_OPTIONS}
              selected={draft.archetypes}
              multiple
              onChange={(archetypes) => patch({ archetypes })}
            />
            <Text style={styles.filter}>Como assiste</Text>
            <ChoiceChips
              options={[
                { id: '', label: 'Qualquer jeito' },
                { id: 'sub', label: 'Legendado' },
                { id: 'dub', label: 'Dublado' },
              ]}
              selected={[draft.watchMode]}
              onChange={([watchMode]) => patch({ watchMode })}
            />
            <Text style={styles.hint}>
              Quem respondeu “Tanto faz” aparece nos dois. Quem não preencheu
              a ficha não aparece com estes filtros ligados.
            </Text>
          </>
        )}
      </Section>
      <Section title="Como escolhemos quem aparece">
        <Text style={styles.text}>
          Mostramos só quem combina com as suas preferências e em cujas
          preferências você também se encaixa. Quem supercurtiu você vem
          primeiro; depois, quem está com o destaque do plano Sensei, sempre
          com o aviso “Em destaque”; em seguida, quem tem mais animes, gêneros e interesses em
          comum; por fim, quem usou o app há menos tempo.
        </Text>
      </Section>
      <View style={styles.save}>
        <Button label="Salvar" busy={busy} onPress={save} />
      </View>
    </Page>
  );
}

function LocationSection() {
  const styles = useStyles();
  const updatedAt = useAccount((state) => state.account?.locationUpdatedAt);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  async function update() {
    setBusy(true);
    setDenied(false);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        setDenied(true);
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      }).catch(() => {
        throw new AppError(
          'location',
          'Não foi possível obter sua localização agora.',
        );
      });
      await api.setLocation(coords.latitude, coords.longitude);
      await refreshAccount();
      showToast('Localização atualizada.');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    try {
      await api.clearLocation();
      await refreshAccount();
      showToast('Localização removida.');
    } catch (error) {
      showError(error);
    }
  }

  return (
    <Page title="Localização">
      <Section title={updatedAt ? 'Ativada' : 'Desativada'}>
        <Text style={styles.text}>
          {updatedAt
            ? `Atualizada: ${dayLabel(updatedAt).toLowerCase()}. `
            : ''}
          Usamos sua posição só para calcular distâncias. Antes de sair do
          aparelho ela é arredondada para cerca de 1 km, e as outras pessoas
          veem apenas uma faixa, como “a cerca de 10 km”.
        </Text>
        {api.mode === 'demo' && (
          <Text style={styles.hint}>
            Na demonstração a posição não é usada nem guardada.
          </Text>
        )}
        {denied && (
          <Text accessibilityLiveRegion="polite" style={styles.warning}>
            A permissão foi negada. Libere a localização para o Kokoro nas
            configurações do {Platform.OS === 'web' ? 'navegador' : 'aparelho'}{' '}
            e tente de novo.
          </Text>
        )}
        <View style={styles.stack}>
          <Button
            label={updatedAt ? 'Atualizar agora' : 'Ativar localização'}
            icon="pin"
            busy={busy}
            onPress={update}
          />
          {updatedAt && (
            <Button
              label="Desativar e apagar"
              variant="secondary"
              onPress={clear}
            />
          )}
        </View>
      </Section>
      <Text style={styles.hint}>
        Para esconder só a distância, use Editar perfil → O que aparece no seu
        perfil.
      </Text>
    </Page>
  );
}

function Privacy() {
  const router = useRouter();
  const { readReceipts } = useSettings();
  return (
    <Page title="Privacidade">
      <Group>
        <SwitchRow
          label="Confirmação de leitura"
          description="Desligada, ninguém sabe se você leu, e você também não vê se leram."
          value={readReceipts}
          onChange={(next) => change({ readReceipts: next })}
        />
        <LinkRow
          icon="eye"
          label="O que aparece no seu perfil"
          onPress={() => router.push('/edit-profile')}
        />
      </Group>
    </Page>
  );
}

const NOTIFY: { id: NotificationType; label: string }[] = [
  { id: 'like', label: 'Novas curtidas' },
  { id: 'super', label: 'Supercurtidas' },
  { id: 'match', label: 'Novos matches' },
  { id: 'message', label: 'Mensagens' },
  { id: 'account', label: 'Conta e segurança' },
];

function Notifications() {
  const styles = useStyles();
  const { notify } = useSettings();
  return (
    <Page title="Notificações">
      <Group>
        {NOTIFY.map(({ id, label }) => (
          <SwitchRow
            key={id}
            label={label}
            value={notify[id]}
            onChange={(next) => change({ notify: { ...notify, [id]: next } })}
          />
        ))}
      </Group>
      <Text style={styles.hint}>
        Os avisos aparecem dentro do Kokoro, no sino. Um assunto gera um aviso
        só, mesmo que se repita.
      </Text>
    </Page>
  );
}

function Blocked() {
  const styles = useStyles();
  const [people, setPeople] = useState<{ id: string; name: string }[] | null>(
    null,
  );
  const load = useCallback(() => {
    api.blocked().then(setPeople).catch(showError);
  }, []);
  useFocusEffect(load);

  async function unblock(id: string) {
    try {
      await api.unblock(id);
      load();
      void refreshInbox();
    } catch (error) {
      showError(error);
    }
  }

  return (
    <Page title="Pessoas bloqueadas">
      {people?.length === 0 && (
        <EmptyState
          icon="ban"
          title="Ninguém bloqueado"
          description="Quem você bloquear aparece aqui. Vocês deixam de se ver no Kokoro."
        />
      )}
      {people?.map(({ id, name }) => (
        <View key={id} style={styles.blocked}>
          <Text style={styles.blockedName}>{name}</Text>
          <Button
            label="Desbloquear"
            variant="secondary"
            onPress={() => unblock(id)}
          />
        </View>
      ))}
    </Page>
  );
}

function Security() {
  const styles = useStyles();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const strong =
    next.length >= 8 &&
    [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9\s]/].every((rule) =>
      rule.test(next),
    );

  async function save() {
    setBusy(true);
    try {
      await api.changePassword(current, next);
      setCurrent('');
      setNext('');
      showToast('Senha alterada. As outras sessões foram encerradas.');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  async function endOthers() {
    try {
      await api.signOut('others');
      showToast('Você saiu dos outros aparelhos.');
    } catch (error) {
      showError(error);
    }
  }

  return (
    <Page title="Senha e sessões">
      <Section title="Mudar senha">
        <Field
          label="Senha atual"
          value={current}
          onChangeText={setCurrent}
          secureTextEntry
          autoComplete="current-password"
          autoCapitalize="none"
        />
        <Field
          label="Nova senha"
          value={next}
          onChangeText={setNext}
          secureTextEntry
          autoComplete="new-password"
          autoCapitalize="none"
          hint="8 ou mais caracteres, com maiúscula, minúscula, número e símbolo."
        />
        <Button
          label="Salvar nova senha"
          busy={busy}
          disabled={!current || !strong}
          onPress={save}
        />
      </Section>
      {api.mode === 'live' && (
        <Section title="Outros aparelhos">
          <Text style={styles.text}>
            Se você entrou em um aparelho que não usa mais, encerre as outras
            sessões. Esta continua aberta.
          </Text>
          <View style={styles.stack}>
            <Button
              label="Sair dos outros aparelhos"
              variant="secondary"
              onPress={endOthers}
            />
          </View>
        </Section>
      )}
    </Page>
  );
}

function MyData() {
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');

  async function download() {
    setBusy(true);
    try {
      const text = JSON.stringify(await api.exportData(), null, 2);
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(
          new Blob([text], { type: 'application/json' }),
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = 'meus-dados-kokoro.json';
        link.click();
        URL.revokeObjectURL(url);
      } else {
        const { Share } = await import('react-native');
        await Share.share({ message: text });
      }
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.deleteAccount(password);
      showToast('Sua conta foi excluída.');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
      setPassword('');
    }
  }

  return (
    <Page title="Meus dados e exclusão">
      <Section title="Baixar meus dados">
        <Text style={styles.text}>
          Uma cópia do seu perfil, preferências, curtidas, matches e mensagens
          que você enviou, em um arquivo JSON.
        </Text>
        <View style={styles.stack}>
          <Button
            label="Baixar meus dados"
            icon="download"
            variant="secondary"
            busy={busy && !deleting}
            onPress={download}
          />
        </View>
      </Section>
      <Section title="Excluir conta">
        <Text style={styles.text}>
          Apaga perfil, fotos, curtidas, matches e conversas. Não dá para
          desfazer. Se quiser só uma pausa, use “Pausar perfil”.
        </Text>
        <View style={styles.stack}>
          <Button
            label="Excluir minha conta"
            icon="trash"
            variant="danger"
            onPress={() => setDeleting(true)}
          />
        </View>
      </Section>
      <Dialog
        visible={deleting}
        title="Excluir sua conta?"
        onClose={() => setDeleting(false)}
      >
        <Text style={styles.text}>
          Tudo será apagado agora e para sempre. Confirme com sua senha.
        </Text>
        <View style={styles.stack}>
          <Field
            label="Sua senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
          />
          <Button
            label="Excluir para sempre"
            variant="danger"
            busy={busy}
            disabled={!password}
            onPress={remove}
          />
        </View>
      </Dialog>
    </Page>
  );
}

const HELP: [string, string][] = [
  [
    'Alguém me incomodou',
    'Abra o perfil ou a conversa, toque em “…” e escolha Bloquear ou Denunciar. A pessoa não fica sabendo da denúncia.',
  ],
  [
    'Pediram dinheiro ou um código',
    'É golpe. Não envie nada, denuncie a mensagem (toque nela) e bloqueie a pessoa.',
  ],
  [
    'Vou encontrar alguém',
    'Marque em lugar público e movimentado, use seu próprio transporte e avise alguém de confiança. Você pode ir embora a qualquer momento.',
  ],
  [
    'Estou em perigo',
    'Ligue 190 (Polícia Militar). Para violência contra a mulher, Ligue 180. Para apoio emocional, CVV no 188.',
  ],
  [
    'Não aparece ninguém para mim',
    'Aumente a faixa de idade ou a distância em Quem eu quero conhecer e confira se seu perfil não está pausado.',
  ],
];

function Help() {
  const styles = useStyles();
  return (
    <Page title="Ajuda e segurança">
      {HELP.map(([title, text]) => (
        <Section key={title} title={title}>
          <Text style={styles.text}>{text}</Text>
        </Section>
      ))}
    </Page>
  );
}

const SECTIONS: Record<string, () => ReactNode> = {
  discovery: Discovery,
  location: LocationSection,
  privacy: Privacy,
  notifications: Notifications,
  blocked: Blocked,
  security: Security,
  data: MyData,
  help: Help,
};

export function SettingsSection({ section }: { section: string }) {
  const router = useRouter();
  const Found = SECTIONS[section];
  useEffect(() => {
    if (!Found) {
      router.replace('/settings');
    }
  }, [Found, router]);
  return Found ? <Found /> : null;
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 36 },
  signOut: { marginTop: 24 },
  save: { marginTop: 20 },
  stack: { gap: 10, marginTop: 16 },
  text: { color: c.textSoft, fontSize: 15, lineHeight: 22 },
  filter: {
    color: c.textSoft,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 10,
  },
  hint: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 12 },
  warning: { color: c.danger, fontSize: 14, lineHeight: 20, marginTop: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  stepLabel: { flex: 1, color: c.text, fontSize: 16 },
  stepValue: {
    minWidth: 76,
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  blocked: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
  },
  blockedName: { color: c.text, fontSize: 17, fontWeight: '600' },
}));
