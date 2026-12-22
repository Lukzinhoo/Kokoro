import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';

import { api } from '../../data';
import { messageOf } from '../../data/errors';
import type { AdminQueue } from '../../data/types';
import { REPORT_REASONS } from '../../domain/options';
import { labelOf } from '../../domain/profile';
import { dayLabel } from '../../domain/time';
import { showError, showToast } from '../../store/toast';
import { makeStyles } from '../../theme';
import {
  AppScreen,
  BackHeader,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Section,
  Segmented,
  Skeleton,
} from './components';

type Tab = 'reports' | 'photos' | 'restricted' | 'audit';

const OVERVIEW: [string, string][] = [
  ['users', 'Perfis'],
  ['active_7d', 'Ativos em 7 dias'],
  ['matches', 'Matches'],
  ['messages_7d', 'Mensagens em 7 dias'],
  ['open_reports', 'Denúncias abertas'],
  ['pending_photos', 'Fotos a revisar'],
  ['suspended', 'Suspensos'],
  ['banned', 'Banidos'],
];

const REASONS = Object.fromEntries(
  REPORT_REASONS.map(({ id, label }) => [id, label]),
);

const STATUS: Record<string, string> = {
  active: 'Ativo',
  paused: 'Pausado',
  suspended: 'Suspenso',
  banned: 'Banido',
};

const ACTIONS: Record<string, string> = {
  'status:active': 'Conta reativada',
  'status:suspended': 'Conta suspensa',
  'status:banned': 'Conta banida',
  'report:actioned': 'Denúncia procedente',
  'report:dismissed': 'Denúncia arquivada',
  'photo:approved': 'Foto aprovada',
  'photo:rejected': 'Foto removida',
};

interface Decision {
  title: string;
  run: (note: string) => Promise<void>;
}

/** Fila de moderação. O servidor recusa quem não é da equipe. */
export function AdminScreen() {
  const styles = useStyles();
  const [tab, setTab] = useState<Tab>('reports');
  const [overview, setOverview] = useState<Record<string, number>>({});
  const [queue, setQueue] = useState<AdminQueue | null>(null);
  const [error, setError] = useState('');
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.adminOverview(), api.adminQueue()])
      .then(([numbers, next]) => {
        setOverview(numbers);
        setQueue(next);
        setError('');
      })
      .catch((cause) => setError(messageOf(cause)));
  }, []);
  useFocusEffect(load);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      showToast('Registrado.');
      setDecision(null);
      setNote('');
      load();
    } catch (cause) {
      showError(cause);
    } finally {
      setBusy(false);
    }
  }

  if (!queue) {
    return (
      <AppScreen>
        <BackHeader title="Moderação" />
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <View style={styles.container}>
            <Skeleton height={160} />
          </View>
        )}
      </AppScreen>
    );
  }

  return (
    <AppScreen maxWidth={860} edges={['top', 'bottom']}>
      <BackHeader title="Moderação" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.numbers}>
          {OVERVIEW.map(([id, label]) => (
            <View key={id} style={styles.number}>
              <Text style={styles.value}>{overview[id] ?? 0}</Text>
              <Text style={styles.small}>{label}</Text>
            </View>
          ))}
        </View>
        <Segmented<Tab>
          options={[
            { id: 'reports', label: 'Denúncias', count: queue.reports.length },
            { id: 'photos', label: 'Fotos', count: queue.photos.length },
            { id: 'restricted', label: 'Restritos' },
            { id: 'audit', label: 'Registro' },
          ]}
          selected={tab}
          onChange={setTab}
        />

        {tab !== 'audit' && queue[tab].length === 0 && (
          <EmptyState
            icon="check"
            title="Nada pendente"
            description="Itens novos aparecem aqui."
          />
        )}

        {tab === 'reports' &&
          queue.reports.map((report) => (
            <Section
              key={report.id}
              title={labelOf(REASONS, report.reason)}
            >
              <Text style={styles.text}>
                {report.name} • {STATUS[report.status]} • denunciado(a) por{' '}
                {report.total} {report.total === 1 ? 'pessoa' : 'pessoas'} •{' '}
                {dayLabel(report.at)}
              </Text>
              {report.details !== '' && (
                <Text style={styles.text}>Detalhes: {report.details}</Text>
              )}
              {report.excerpt && (
                <Text style={styles.quote}>{report.excerpt}</Text>
              )}
              <View style={styles.photos}>
                {report.photos.map((photo) => (
                  <Image
                    key={photo.key}
                    source={photo.source}
                    style={styles.photo}
                    contentFit="cover"
                    accessibilityLabel={`Foto de ${report.name}`}
                  />
                ))}
              </View>
              <View style={styles.actions}>
                <Button
                  label="Arquivar"
                  variant="secondary"
                  onPress={() =>
                    setDecision({
                      title: 'Arquivar denúncia',
                      run: (text) => api.adminResolve(report.id, false, text),
                    })
                  }
                />
                {(
                  [
                    ['suspended', 'Suspender'],
                    ['banned', 'Banir'],
                  ] as const
                ).map(([status, label]) => (
                  <Button
                    key={status}
                    label={label}
                    variant="danger"
                    onPress={() =>
                      setDecision({
                        title: `${label} ${report.name}`,
                        run: async (text) => {
                          await api.adminSetStatus(
                            report.reported,
                            status,
                            text,
                          );
                          await api.adminResolve(report.id, true, text);
                        },
                      })
                    }
                  />
                ))}
              </View>
            </Section>
          ))}

        {tab === 'photos' && (
          <View style={styles.photos}>
            {queue.photos.map(({ id, name, photo }) => (
              <View key={id} style={styles.review}>
                <Image
                  source={photo.source}
                  style={styles.reviewPhoto}
                  contentFit="cover"
                  accessibilityLabel={`Foto de ${name}`}
                />
                <Text style={styles.small}>{name}</Text>
                <Button
                  label="Aprovar"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => run(() => api.adminReviewPhoto(id, true))}
                />
                <Button
                  label="Remover"
                  variant="danger"
                  disabled={busy}
                  onPress={() => run(() => api.adminReviewPhoto(id, false))}
                />
              </View>
            ))}
          </View>
        )}

        {tab === 'restricted' &&
          queue.restricted.map(({ id, name, status }) => (
            <Section key={id} title={`${name} • ${STATUS[status]}`}>
              <Button
                label="Reativar conta"
                variant="secondary"
                onPress={() =>
                  setDecision({
                    title: `Reativar ${name}`,
                    run: (text) => api.adminSetStatus(id, 'active', text),
                  })
                }
              />
            </Section>
          ))}

        {tab === 'audit' &&
          queue.audit.map((entry, index) => (
            <View key={index} style={styles.entry}>
              <Text style={styles.text}>
                {ACTIONS[entry.action] ?? entry.action}
                {entry.details.note ? `: ${entry.details.note}` : ''}
              </Text>
              <Text style={styles.small}>{dayLabel(entry.at)}</Text>
            </View>
          ))}
      </ScrollView>

      <Dialog
        visible={decision !== null}
        title={decision?.title ?? ''}
        onClose={() => setDecision(null)}
      >
        <Field
          label="Motivo (fica no registro)"
          value={note}
          onChangeText={setNote}
          maxLength={300}
          multiline
        />
        <Button
          label="Confirmar"
          busy={busy}
          disabled={note.trim().length < 3}
          onPress={() => decision && run(() => decision.run(note.trim()))}
        />
      </Dialog>
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 36 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  number: { width: '25%', minWidth: 120, paddingVertical: 10 },
  value: { color: c.text, fontSize: 26, fontWeight: '800' },
  small: { color: c.muted, fontSize: 13 },
  text: { color: c.textSoft, fontSize: 15, lineHeight: 21 },
  quote: {
    color: c.text,
    fontSize: 15,
    lineHeight: 21,
    borderLeftWidth: 3,
    borderLeftColor: c.accent,
    paddingLeft: 10,
    marginTop: 10,
  },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  photo: { width: 84, height: 112, borderRadius: 10 },
  review: { width: 160, gap: 8, marginBottom: 14 },
  reviewPhoto: { width: 160, height: 210, borderRadius: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  entry: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
}));
