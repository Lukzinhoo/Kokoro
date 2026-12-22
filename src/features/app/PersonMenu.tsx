import { useState } from 'react';
import { Text, View } from 'react-native';

import { api } from '../../data';
import { REPORT_REASONS } from '../../domain/options';
import { refreshInbox } from '../../store/inbox';
import { showError, showToast } from '../../store/toast';
import { makeStyles } from '../../theme';
import {
  Button,
  ChoiceChips,
  ConfirmDialog,
  Dialog,
  Field,
  Group,
  IconButton,
  LinkRow,
  SwitchRow,
} from './components';

export function ReportDialog({
  person,
  messageId,
  visible,
  onClose,
  onBlocked,
}: {
  person: { id: string; name: string };
  messageId?: string;
  visible: boolean;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const styles = useStyles();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await api.report({ id: person.id, reason, details, messageId });
      if (alsoBlock) {
        await api.block(person.id);
      }
      showToast(
        alsoBlock
          ? 'Denúncia enviada e pessoa bloqueada.'
          : 'Denúncia enviada. Obrigado por avisar.',
      );
      setReason('');
      setDetails('');
      onClose();
      if (alsoBlock) {
        onBlocked();
      }
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      visible={visible}
      title={messageId ? 'Denunciar mensagem' : `Denunciar ${person.name}`}
      onClose={onClose}
    >
      <Text style={styles.text}>
        A denúncia é sigilosa: {person.name} não fica sabendo.
      </Text>
      <ChoiceChips
        options={REPORT_REASONS}
        selected={[reason]}
        onChange={([next]) => setReason(next)}
      />
      <View style={styles.gap}>
        <Field
          label="Detalhes (opcional)"
          value={details}
          onChangeText={setDetails}
          maxLength={500}
          multiline
        />
      </View>
      <SwitchRow
        label={`Bloquear ${person.name} também`}
        value={alsoBlock}
        onChange={setAlsoBlock}
      />
      <View style={styles.gap}>
        <Button
          label="Enviar denúncia"
          busy={busy}
          disabled={reason === ''}
          onPress={submit}
        />
      </View>
    </Dialog>
  );
}

/** Botão “…” com as ações de segurança sobre uma pessoa. */
export function PersonMenu({
  person,
  matchId,
  color,
  onGone,
}: {
  person: { id: string; name: string };
  matchId?: string;
  color?: string;
  /** A pessoa foi bloqueada ou o match desfeito. */
  onGone: () => void;
}) {
  const [open, setOpen] = useState<
    '' | 'menu' | 'report' | 'block' | 'unmatch'
  >('');
  const [busy, setBusy] = useState(false);
  const close = () => setOpen('');

  function gone() {
    close();
    void refreshInbox();
    onGone();
  }

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await action();
      showToast(done);
      gone();
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <IconButton
        icon="more"
        label={`Mais opções sobre ${person.name}`}
        color={color}
        onPress={() => setOpen('menu')}
      />
      <Dialog visible={open === 'menu'} title={person.name} onClose={close}>
        <Group>
          {matchId && (
            <LinkRow
              icon="close"
              label="Desfazer match"
              onPress={() => setOpen('unmatch')}
            />
          )}
          <LinkRow
            icon="flag"
            label="Denunciar"
            onPress={() => setOpen('report')}
          />
          <LinkRow
            icon="ban"
            label="Bloquear"
            danger
            onPress={() => setOpen('block')}
          />
        </Group>
      </Dialog>
      <ReportDialog
        person={person}
        visible={open === 'report'}
        onClose={close}
        onBlocked={gone}
      />
      <ConfirmDialog
        visible={open === 'block'}
        title={`Bloquear ${person.name}?`}
        text="Vocês deixam de se ver no Kokoro e a conversa é encerrada. Desbloquear depois não traz o match de volta."
        confirmLabel="Bloquear"
        busy={busy}
        onConfirm={() =>
          run(() => api.block(person.id), `${person.name} foi bloqueado(a).`)
        }
        onClose={close}
      />
      <ConfirmDialog
        visible={open === 'unmatch'}
        title={`Desfazer o match com ${person.name}?`}
        text="A conversa some para vocês dois e isso não pode ser revertido. A outra pessoa não recebe aviso."
        confirmLabel="Desfazer match"
        busy={busy}
        onConfirm={() =>
          run(() => api.unmatch(matchId!), 'O match foi desfeito.')
        }
        onClose={close}
      />
    </>
  );
}

const useStyles = makeStyles((c) => ({
  text: {
    color: c.textSoft,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 14,
  },
  gap: { marginTop: 18 },
}));
