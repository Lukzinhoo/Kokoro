import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import {
  GENRE_LABELS,
  INTENTION_LABELS,
  INTEREST_LABELS,
  LIFESTYLE_LABELS,
  SEARCH_LABELS,
  ageFromBirthDate,
  labelOf,
  type UserProfile,
} from '../../domain/profile';
import {
  clearSession,
  deleteLocalAccount,
} from '../../services/localAuth';
import { useKokoroStore } from '../../store/useKokoroStore';
import { Icon } from '../../components/icons/Icon';
import { PhotoCarousel } from './PhotoCarousel';
import {
  AppScreen,
  BRAND_GRADIENT,
  Chips,
  EmptyState,
  Section,
  TopBar,
  palette,
} from './components';

const INTENTIONS = Object.keys(INTENTION_LABELS);

export function ProfileScreen() {
  const router = useRouter();
  const profile = useKokoroStore((state) => state.profile);
  const sessionEmail = useKokoroStore((state) => state.sessionEmail);
  const updateProfile = useKokoroStore((state) => state.updateProfile);
  const setSessionEmail = useKokoroStore(
    (state) => state.setSessionEmail,
  );
  const resetDemoInteractions = useKokoroStore(
    (state) => state.resetDemoInteractions,
  );
  const clearAllLocalData = useKokoroStore(
    (state) => state.clearAllLocalData,
  );

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.firstName ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [intention, setIntention] = useState<string>(
    profile?.intention ?? '',
  );
  const [feedback, setFeedback] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!profile) {
    return (
      <AppScreen>
          <EmptyState
            icon="user"
            title="Perfil não encontrado"
            description="Conclua o cadastro para ver seu perfil aqui."
            actionLabel="Voltar ao início"
            onAction={() => router.replace('/')}
          />
        </AppScreen>
    );
  }

  const age = ageFromBirthDate(profile.birthDate);
  const mainPhoto = profile.photos[0];

  function startEditing() {
    setName(profile!.firstName);
    setBio(profile!.bio);
    setIntention(profile!.intention);
    setFeedback('');
    setEditing(true);
  }

  function save() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFeedback('Informe um nome com pelo menos 2 letras.');
      return;
    }

    updateProfile({
      firstName: trimmedName,
      bio: bio.trim(),
      intention: intention as UserProfile['intention'],
    });
    setEditing(false);
    setFeedback('Perfil atualizado neste aparelho.');
  }

  async function signOut() {
    await clearSession();
    setSessionEmail(null);
    router.replace('/');
  }

  async function deleteAccount() {
    await deleteLocalAccount();
    clearAllLocalData();
    router.replace('/');
  }

  return (
    <AppScreen>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
        >
          <TopBar />

          <View style={styles.hero}>
            <LinearGradient
              colors={[...BRAND_GRADIENT]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ring}
            >
              <View style={styles.ringGap}>
                {mainPhoto ? (
                  <Image
                    source={{ uri: mainPhoto.uri }}
                    style={styles.mainPhoto}
                    contentFit="cover"
                    accessibilityLabel="Sua foto principal"
                  />
                ) : (
                  <View style={[styles.mainPhoto, styles.noPhoto]}>
                    <Icon name="user" size={56} color={palette.muted} />
                  </View>
                )}
              </View>
            </LinearGradient>

            <Text style={styles.name}>
              {profile.firstName}
              {age !== null ? `, ${age}` : ''}
            </Text>
            <Text style={styles.meta}>
              Procura: {labelOf(SEARCH_LABELS, profile.searchPreference)} •{' '}
              {labelOf(INTENTION_LABELS, profile.intention)}
            </Text>
          </View>

          {editing ? (
            <View style={styles.card}>
              <Text style={styles.editTitle}>Editar perfil</Text>

              <Text style={styles.fieldLabel}>Nome</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                accessibilityLabel="Nome"
                maxLength={40}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Bio</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                accessibilityLabel="Bio"
                multiline
                maxLength={300}
                placeholder="Conte um pouco sobre você…"
                placeholderTextColor={palette.muted}
                style={[styles.input, styles.bioInput]}
              />

              <Text style={styles.fieldLabel}>Intenção</Text>
              <View style={styles.intentionRow}>
                {INTENTIONS.map((value) => {
                  const selected = intention === value;
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => setIntention(value)}
                      style={({ pressed }) => [
                        styles.intentionChip,
                        selected && styles.intentionSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.intentionText,
                          selected && styles.intentionTextSelected,
                        ]}
                      >
                        {INTENTION_LABELS[value]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.buttonRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setEditing(false)}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.secondaryText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={save}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.primaryText}>Salvar</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={startEditing}
              style={({ pressed }) => [
                styles.primaryButton,
                styles.fullButton,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="pencil" size={18} />
              <Text style={styles.primaryText}>Editar perfil</Text>
            </Pressable>
          )}

          {feedback !== '' && (
            <Text accessibilityLiveRegion="polite" style={styles.feedback}>
              {feedback}
            </Text>
          )}

          {profile.bio !== '' && !editing && (
            <Section title="Sobre mim">
              <Text style={styles.bio}>{profile.bio}</Text>
            </Section>
          )}

          {profile.photos.length > 0 && (
            <Section title="Minhas fotos">
              <View style={styles.gallery}>
                <PhotoCarousel
                  photos={profile.photos.map(({ uri }) => ({ uri }))}
                  label={profile.firstName}
                  swipeable
                />
              </View>
            </Section>
          )}

          <Section title="Animes favoritos">
            <Chips
              items={profile.favoriteAnimes.map((anime) => anime.title)}
            />
          </Section>

          <Section title="Gêneros favoritos">
            <Chips
              items={profile.favoriteGenres.map((genre) =>
                labelOf(GENRE_LABELS, genre),
              )}
            />
          </Section>

          <Section title="Interesses">
            <Chips
              items={profile.interests.map((interest) =>
                labelOf(INTEREST_LABELS, interest),
              )}
            />
          </Section>

          <Section title="Estilo de vida">
            <Chips
              items={[
                profile.exercise &&
                  `Exercício: ${labelOf(LIFESTYLE_LABELS, profile.exercise)}`,
                profile.drinking &&
                  `Bebida: ${labelOf(LIFESTYLE_LABELS, profile.drinking)}`,
                profile.smoking &&
                  `Fumo: ${labelOf(LIFESTYLE_LABELS, profile.smoking)}`,
                ...profile.pets.map(
                  (pet) => `Pet: ${labelOf(LIFESTYLE_LABELS, pet)}`,
                ),
              ].filter((item): item is string => Boolean(item))}
            />
          </Section>

          <Text style={styles.account}>
            {sessionEmail ?? 'Conta local'} • dados salvos só neste aparelho
          </Text>

          <View style={styles.actions}>
            {confirmReset ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  Apagar curtidas, matches e conversas da demonstração?
                  Seu perfil continua.
                </Text>
                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setConfirmReset(false)}
                    style={[styles.secondaryButton, styles.flexButton]}
                  >
                    <Text style={styles.secondaryText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      resetDemoInteractions();
                      setConfirmReset(false);
                      setFeedback('Demonstração reiniciada.');
                    }}
                    style={[styles.dangerButton, styles.flexButton]}
                  >
                    <Text style={styles.dangerText}>Reiniciar</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmReset(true)}
                style={({ pressed }) => [
                  styles.settingRow,
                  pressed && styles.settingPressed,
                ]}
              >
                <Icon name="undo" size={20} color={palette.textSoft} />
                <Text style={styles.settingText}>
                  Reiniciar demonstração
                </Text>
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={signOut}
              style={({ pressed }) => [
                styles.settingRow,
                pressed && styles.settingPressed,
              ]}
            >
              <Icon name="logout" size={20} color={palette.textSoft} />
              <Text style={styles.settingText}>Sair</Text>
            </Pressable>

            {confirmDelete ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  Apagar sua conta local, perfil e conversas deste
                  aparelho? Não dá para desfazer.
                </Text>
                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setConfirmDelete(false)}
                    style={[styles.secondaryButton, styles.flexButton]}
                  >
                    <Text style={styles.secondaryText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={deleteAccount}
                    style={[styles.dangerButton, styles.flexButton]}
                  >
                    <Text style={styles.dangerText}>Apagar conta</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmDelete(true)}
                style={({ pressed }) => [
                  styles.settingRow,
                  pressed && styles.settingPressed,
                ]}
              >
                <Icon name="trash" size={20} color={palette.danger} />
                <Text style={[styles.settingText, styles.deleteText]}>
                  Apagar conta local
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingBottom: 36 },
  hero: { alignItems: 'center', paddingTop: 8, paddingBottom: 20 },
  ring: { padding: 4, borderRadius: 999 },
  ringGap: {
    padding: 4,
    borderRadius: 999,
    backgroundColor: palette.background,
  },
  mainPhoto: { width: 136, height: 136, borderRadius: 68 },
  noPhoto: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.surface,
  },
  name: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 14,
  },
  meta: { color: palette.muted, fontSize: 14, marginTop: 4 },
  bio: { color: palette.textSoft, fontSize: 15, lineHeight: 22 },
  gallery: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 3 / 4,
    alignSelf: 'center',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: palette.surfaceHigh,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 18,
  },
  editTitle: { color: palette.text, fontSize: 20, fontWeight: '700' },
  fieldLabel: {
    color: palette.textSoft,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.background,
    borderRadius: 12,
    color: palette.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bioInput: { minHeight: 96, textAlignVertical: 'top' },
  intentionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intentionChip: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  intentionSelected: {
    backgroundColor: palette.accentStrong,
    borderColor: palette.accentStrong,
  },
  intentionText: { color: palette.textSoft, fontSize: 14 },
  intentionTextSelected: { color: palette.text, fontWeight: '700' },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  flexButton: { flex: 1 },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 50,
    borderRadius: 25,
    backgroundColor: palette.accentStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryText: { color: palette.text, fontSize: 16, fontWeight: '700' },
  secondaryButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 25,
    backgroundColor: palette.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryText: { color: palette.text, fontSize: 16, fontWeight: '600' },
  fullButton: { flex: 0, alignSelf: 'center', minWidth: 200 },
  feedback: {
    color: palette.textSoft,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 14,
  },
  account: {
    color: palette.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 28,
    marginBottom: 12,
  },
  actions: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingHorizontal: 18,
  },
  settingPressed: { backgroundColor: palette.surfaceHigh },
  settingText: { color: palette.text, fontSize: 16, fontWeight: '500' },
  deleteText: { color: palette.danger },
  confirmBox: { padding: 18, backgroundColor: palette.surfaceHigh },
  confirmText: {
    color: palette.textSoft,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  dangerButton: {
    minHeight: 50,
    borderRadius: 25,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dangerText: { color: '#2A0E14', fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
