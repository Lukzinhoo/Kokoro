import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { api } from '../../data';
import { messageOf } from '../../data/errors';
import { isValidEmail } from '../../domain/contact';
import { emailHasLink, isLocalServer } from '../../services/supabase';
import { showToast } from '../../store/toast';

/** Recuperação de senha por código enviado ao e-mail. */
export function ResetPassword({
  initialEmail,
  onClose,
}: {
  initialEmail: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(initialEmail.trim());
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) {
      return;
    }
    if (!isValidEmail(email)) {
      setMessage('Informe um e-mail válido.');
      return;
    }
    if (sent && code.length !== 6) {
      setMessage('Informe o código de 6 dígitos.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const target = email.trim().toLowerCase();
      if (sent) {
        await api.resetPassword(target, code, password);
        showToast('Senha alterada. Você já está conectado(a).');
      } else {
        await api.requestPasswordReset(target);
        setSent(true);
        // Não revela se o e-mail tem conta.
        setMessage(isLocalServer ? 'Teste local: nenhum e-mail é enviado. Use o código 123456.' : `Se houver uma conta com este e-mail, a mensagem chega em instantes. Digite o código${emailHasLink ? ' ou toque no link' : ''} que veio nela.`);
      }
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nova senha</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        editable={!sent}
        placeholder="E-mail"
        placeholderTextColor="#C9AECF"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        accessibilityLabel="E-mail da conta"
        style={[styles.input, sent && styles.disabled]}
      />
      {sent && (
        <>
          <TextInput
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
            placeholder="Código de 6 dígitos"
            placeholderTextColor="#C9AECF"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            accessibilityLabel="Código recebido"
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Nova senha"
            placeholderTextColor="#C9AECF"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            accessibilityLabel="Nova senha"
            onSubmitEditing={submit}
            style={styles.input}
          />
          <Text style={styles.hint}>
            8 ou mais caracteres, com maiúscula, minúscula, número e símbolo.
          </Text>
        </>
      )}
      {message !== '' && (
        <Text accessibilityLiveRegion="polite" style={styles.message}>
          {message}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        aria-disabled={busy}
        disabled={busy}
        onPress={submit}
        style={({ pressed }) => [
          styles.button,
          (busy || pressed) && styles.disabled,
        ]}
      >
        <Text style={styles.buttonText}>
          {busy ? 'Aguarde…' : sent ? 'Salvar nova senha' : 'Enviar e-mail'}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        style={styles.back}
      >
        <Text style={styles.backText}>Voltar para entrar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', gap: 12 },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: 'rgba(255,111,163,0.75)',
    borderRadius: 16,
    backgroundColor: 'rgba(29,26,37,0.40)',
    color: '#FFF3F8',
    fontSize: 16,
    paddingHorizontal: 16,
  },
  hint: { color: '#E5DCEB', fontSize: 13, lineHeight: 18 },
  message: {
    color: '#F5B8CE',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  button: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: '#D6245F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  back: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
