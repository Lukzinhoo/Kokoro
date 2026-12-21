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
import { SafeAreaView } from 'react-native-safe-area-context';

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
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import {
  AppHeader,
  Chips,
  EmptyState,
  Section,
  palette,
  serif,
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
      <SakuraBackground>
        <SafeAreaView style={styles.safeArea}>
          <EmptyState
            symbol="🌸"
            title="Perfil não encontrado"
            description="Conclua o cadastro para ver seu perfil aqui."
            actionLabel="Voltar ao início"
            onAction={() => router.replace('/')}
          />
        </SafeAreaView>
      </SakuraBackground>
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
    setFeedback('Perfil atualizado neste aparelho. 🌸');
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
    <SakuraBackground>
      <SakuraPetals />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
        >
          <AppHeader
            title="Perfil"
            subtitle="Sua conta e seu perfil ficam salvos apenas neste aparelho nesta fase."
          />

          <View style={styles.card}>
            {mainPhoto && (
              <Image
                source={{ uri: mainPhoto.uri }}
                style={styles.mainPhoto}
                contentFit="cover"
              />
            )}

            {profile.photos.length > 1 && (
              <View style={styles.photoRow}>
                {profile.photos.slice(1).map((photo) => (
                  <Image
                    key={photo.id}
                    source={{ uri: photo.uri }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ))}
              </View>
            )}

            <Text style={styles.name}>
              {profile.firstName}
              {age !== null ? `, ${age}` : ''}
            </Text>

            {profile.bio !== '' && !editing && (
              <Text style={styles.bio}>{profile.bio}</Text>
            )}

            <Text style={styles.meta}>
              {sessionEmail ?? 'Conta local'} • Procura{' '}
              {labelOf(SEARCH_LABELS, profile.searchPreference)} •{' '}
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
              <Text style={styles.primaryText}>Editar perfil</Text>
            </Pressable>
          )}

          {feedback !== '' && (
            <Text accessibilityLiveRegion="polite" style={styles.feedback}>
              {feedback}
            </Text>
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
                  styles.secondaryButton,
                  styles.fullButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryText}>
                  Reiniciar demonstração
                </Text>
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={signOut}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.fullButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>Sair</Text>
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
                  styles.deleteButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.deleteText}>
                  Apagar conta local
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 36,
  },
  card: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
    borderRadius: 26,
    padding: 20,
    marginBottom: 16,
  },
  mainPhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 18,
    marginBottom: 14,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  thumb: {
    width: 64,
    height: 84,
    borderRadius: 12,
  },
  name: {
    color: palette.text,
    fontFamily: serif,
    fontSize: 30,
  },
  bio: {
    color: palette.textSoft,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  meta: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  editTitle: {
    color: palette.gold,
    fontFamily: serif,
    fontSize: 24,
    marginBottom: 8,
  },
  fieldLabel: {
    color: palette.sakura,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(25,10,45,0.65)',
    borderRadius: 16,
    color: palette.text,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bioInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  intentionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  intentionChip: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  intentionSelected: {
    backgroundColor: palette.sakura,
    borderColor: palette.sakura,
  },
  intentionText: {
    color: palette.textSoft,
    fontSize: 13,
  },
  intentionTextSelected: {
    color: palette.dark,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  flexButton: {
    flex: 1,
  },
  primaryButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: 28,
    backgroundColor: palette.sakura,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryText: {
    color: palette.dark,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(25,10,45,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '500',
  },
  fullButton: {
    flex: 0,
    width: '100%',
  },
  feedback: {
    color: palette.goldLight,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 14,
  },
  actions: {
    marginTop: 34,
    gap: 12,
  },
  confirmBox: {
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.55)',
    backgroundColor: 'rgba(25,10,45,0.65)',
    borderRadius: 22,
    padding: 18,
  },
  confirmText: {
    color: palette.textSoft,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  dangerButton: {
    minHeight: 54,
    borderRadius: 28,
    backgroundColor: '#F87171',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dangerText: {
    color: '#2A0E14',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#F5B8CE',
    fontSize: 14,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
});
