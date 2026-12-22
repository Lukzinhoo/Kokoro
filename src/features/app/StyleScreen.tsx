import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { api } from '../../data';
import type { ProfileStyle } from '../../data/types';
import { FRAMES, PROFILE_THEMES } from '../../domain/plans';
import { refreshAccount, useAccount } from '../../store/account';
import { showError, showToast } from '../../store/toast';
import { ON_PHOTO, makeStyles } from '../../theme';
import {
  AppScreen,
  Avatar,
  BackHeader,
  Button,
  PlanBadge,
  Section,
  SwitchRow,
} from './components';

function Swatches({
  options,
  selected,
  onChange,
}: {
  options: Record<
    string,
    { label: string; colors: readonly [string, string, ...string[]] }
  >;
  selected: string;
  onChange: (id: string) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.swatches}>
      {[['', null] as const, ...Object.entries(options)].map(([id, option]) => {
        const active = id === selected;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            aria-checked={active}
            accessibilityLabel={option?.label ?? 'Padrão'}
            onPress={() => onChange(id)}
            style={[styles.swatch, active && styles.swatchActive]}
          >
            {option ? (
              <LinearGradient
                colors={option.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.color}
              />
            ) : (
              <View style={[styles.color, styles.none]} />
            )}
            <Text style={styles.swatchText}>{option?.label ?? 'Padrão'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Moldura, tema e emblema. Quem não tem plano pode ver como ficaria. */
export function StyleScreen() {
  const styles = useStyles();
  const router = useRouter();
  const account = useAccount((state) => state.account);
  const membership = account?.membership;
  const [draft, setDraft] = useState<ProfileStyle | null>(null);
  const [busy, setBusy] = useState(false);
  if (!membership || !account.profile) {
    return <AppScreen>{null}</AppScreen>;
  }
  const { frame, theme, showBadge } = draft ?? membership;
  const look = PROFILE_THEMES[theme];
  const free = membership.plan === 'free';
  const patch = (changes: Partial<ProfileStyle>) =>
    setDraft({ frame, theme, showBadge, ...changes });

  async function save() {
    setBusy(true);
    try {
      await api.saveStyle({ frame, theme, showBadge });
      await refreshAccount();
      showToast('Estilo salvo.');
      router.replace('/profile');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppScreen edges={['top', 'bottom']}>
      <BackHeader title="Estilo do perfil" />
      <View style={styles.preview}>
        {look && (
          <>
            <LinearGradient
              colors={look.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text aria-hidden style={styles.kanji}>
              {look.kanji}
            </Text>
          </>
        )}
        <Avatar
          source={account.profile.photos[0]?.source}
          name={account.profile.firstName}
          size={92}
          frame={frame}
        />
        <View style={styles.previewText}>
          <Text
            style={[styles.name, look && { color: ON_PHOTO.text }]}
            numberOfLines={1}
          >
            {account.profile.firstName}
          </Text>
          <Text style={[styles.caption, look && { color: ON_PHOTO.soft }]}>
            Prévia
          </Text>
          {membership.plan === 'sensei' && showBadge && <PlanBadge />}
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <Section title="Moldura">
          <Swatches
            options={FRAMES}
            selected={frame}
            onChange={(next) => patch({ frame: next })}
          />
        </Section>
        <Section title="Tema da página do perfil">
          <Swatches
            options={PROFILE_THEMES}
            selected={theme}
            onChange={(next) => patch({ theme: next })}
          />
        </Section>
        {membership.plan === 'sensei' && (
          <Section title="Emblema">
            <SwitchRow
              label="Mostrar emblema Sensei"
              description="Aparece ao lado do seu nome. Não é selo de verificação."
              value={showBadge}
              onChange={(next) => patch({ showBadge: next })}
            />
          </Section>
        )}
        {free && (
          <Text style={styles.hint}>
            Molduras e temas fazem parte dos planos Senpai e Sensei. Aqui você
            vê como ficaria, mas ninguém mais vê.
          </Text>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {free ? (
          <Button
            label="Ver planos"
            icon="star"
            onPress={() => router.push('/plans')}
          />
        ) : (
          <Button
            label="Salvar estilo"
            busy={busy}
            disabled={draft === null}
            onPress={save}
          />
        )}
      </View>
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 24 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 14,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: c.surface,
  },
  previewText: { flex: 1, gap: 4 },
  kanji: {
    position: 'absolute',
    right: 6,
    top: -18,
    color: 'rgba(255,255,255,0.14)',
    fontSize: 110,
    lineHeight: 150,
    fontWeight: '800',
  },
  caption: { color: c.muted, fontSize: 14 },
  name: { color: c.text, fontSize: 22, fontWeight: '800' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: {
    width: 96,
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  swatchActive: { borderColor: c.accent, backgroundColor: c.surfaceHigh },
  color: { width: 52, height: 52, borderRadius: 26 },
  none: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.muted },
  swatchText: {
    color: c.text,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  hint: { color: c.muted, fontSize: 14, lineHeight: 20, marginTop: 12 },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
}));
