import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';

import {
  GENRE_LABELS,
  INTENTION_LABELS,
  INTEREST_LABELS,
  SEARCH_LABELS,
  ageFromBirthDate,
  labelOf,
  type UserProfile,
} from '../../../domain/profile';
import {
  MAX_PHOTOS,
  MIN_PHOTOS,
  persistProfilePhoto,
  releaseLocalPhoto,
  selectProfilePhoto,
  setMainProfilePhoto,
  validateProfilePhotos,
  type LocalProfilePhoto,
  type PhotoSource,
} from '../../../services/photoService';

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, serif',
  default: 'serif',
});

function ChapterHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <>
      <Text style={styles.chapter}>第四章 • CAPÍTULO 04</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </>
  );
}

function ContinueButton({
  label,
  disabled,
  busy,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.continueButton,
        (disabled || busy) && styles.continueDisabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color="#28162E" />
      ) : (
        <Text style={styles.continueText}>{label}</Text>
      )}
    </Pressable>
  );
}

// ==========================================
// PASSO 19 — FOTOS
// ==========================================

interface PhotosStepProps {
  photos: LocalProfilePhoto[];
  onChange: (photos: LocalProfilePhoto[]) => void;
  onNext: () => void;
}

export function PhotosStep({ photos, onChange, onNext }: PhotosStepProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const valid = validateProfilePhotos(photos);

  async function addPhoto(source: PhotoSource) {
    if (busy || photos.length >= MAX_PHOTOS) {
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const selected = await selectProfilePhoto(source);
      if (!selected) {
        return;
      }
      const persisted = await persistProfilePhoto(selected);
      onChange([...photos, persisted]);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível adicionar a foto.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(photo: LocalProfilePhoto) {
    onChange(photos.filter((item) => item.id !== photo.id));
    await releaseLocalPhoto(photo.uri);
  }

  return (
    <View>
      <ChapterHeader
        title="Sua identidade"
        description={`Adicione de ${MIN_PHOTOS} a ${MAX_PHOTOS} fotos. A primeira é a principal — toque em outra foto para torná-la principal.`}
      />

      <View style={styles.photoGrid}>
        {Array.from({ length: MAX_PHOTOS }, (_, index) => {
          const photo = photos[index];

          if (!photo) {
            return (
              <Pressable
                key={`empty-${index}`}
                accessibilityRole="button"
                accessibilityLabel="Adicionar foto da galeria"
                disabled={busy}
                onPress={() => addPhoto('gallery')}
                style={({ pressed }) => [
                  styles.photoSlot,
                  styles.photoEmpty,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.photoPlus}>+</Text>
              </Pressable>
            );
          }

          return (
            <View key={photo.id} style={styles.photoSlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  index === 0
                    ? 'Foto principal'
                    : 'Tornar esta a foto principal'
                }
                onPress={() =>
                  onChange(setMainProfilePhoto(photos, photo.id))
                }
                style={styles.photoPressable}
              >
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.photo}
                  contentFit="cover"
                />
                {index === 0 && (
                  <View style={styles.mainBadge}>
                    <Text style={styles.mainBadgeText}>Principal</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remover foto"
                hitSlop={8}
                onPress={() => removePhoto(photo)}
                style={styles.removeButton}
              >
                <Text style={styles.removeText}>×</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Text style={styles.counter}>
        {photos.length}/{MAX_PHOTOS} fotos
        {photos.length < MIN_PHOTOS
          ? ` • faltam ${MIN_PHOTOS - photos.length}`
          : ''}
      </Text>

      <View style={styles.sourceRow}>
        <Pressable
          accessibilityRole="button"
          disabled={busy || photos.length >= MAX_PHOTOS}
          onPress={() => addPhoto('gallery')}
          style={({ pressed }) => [
            styles.sourceButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.sourceText}>Escolher da galeria</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy || photos.length >= MAX_PHOTOS}
          onPress={() => addPhoto('camera')}
          style={({ pressed }) => [
            styles.sourceButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.sourceText}>Tirar foto</Text>
        </Pressable>
      </View>

      {busy && (
        <Text style={styles.hint}>Preparando sua foto…</Text>
      )}

      {message !== '' && (
        <Text accessibilityLiveRegion="polite" style={styles.message}>
          {message}
        </Text>
      )}

      <ContinueButton
        label="Continuar"
        disabled={!valid}
        onPress={onNext}
      />
    </View>
  );
}

// ==========================================
// PASSO 20 — REVISÃO DO PERFIL
// ==========================================

export type ProfileDraft = Omit<UserProfile, 'createdAt' | 'updatedAt'>;

interface ReviewStepProps {
  draft: ProfileDraft;
  email: string;
  onConfirm: () => Promise<void>;
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  if (!value) {
    return null;
  }
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

export function ReviewStep({ draft, email, onConfirm }: ReviewStepProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const age = ageFromBirthDate(draft.birthDate);
  const mainPhoto = draft.photos[0];

  async function confirm() {
    if (busy) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await onConfirm();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível criar seu perfil. Tente novamente.',
      );
      setBusy(false);
    }
  }

  return (
    <View>
      <ChapterHeader
        title="Confira seu perfil"
        description="É assim que sua história começa no Kokoro. Você pode voltar e ajustar o que quiser."
      />

      <View style={styles.reviewCard}>
        {mainPhoto && (
          <Image
            source={{ uri: mainPhoto.uri }}
            style={styles.reviewPhoto}
            contentFit="cover"
          />
        )}

        <Text style={styles.reviewName}>
          {draft.firstName}
          {age !== null ? `, ${age}` : ''}
        </Text>

        {draft.bio !== '' && (
          <Text style={styles.reviewBio}>{draft.bio}</Text>
        )}

        <ReviewRow label="E-mail" value={email} />
        <ReviewRow
          label="Procura"
          value={labelOf(SEARCH_LABELS, draft.searchPreference)}
        />
        <ReviewRow
          label="Intenção"
          value={labelOf(INTENTION_LABELS, draft.intention)}
        />
        <ReviewRow
          label="Animes favoritos"
          value={draft.favoriteAnimes
            .map((anime) => anime.title)
            .join(' • ')}
        />
        <ReviewRow
          label="Gêneros"
          value={draft.favoriteGenres
            .map((genre) => labelOf(GENRE_LABELS, genre))
            .join(' • ')}
        />
        <ReviewRow
          label="Interesses"
          value={draft.interests
            .map((interest) => labelOf(INTEREST_LABELS, interest))
            .join(' • ')}
        />
        <ReviewRow
          label="Fotos"
          value={`${draft.photos.length} foto(s) adicionada(s)`}
        />
      </View>

      <Text style={styles.hint}>
        Nesta fase, sua conta fica salva apenas neste aparelho — sem
        servidor. Você entra com este e-mail e senha aqui mesmo.
      </Text>

      {message !== '' && (
        <Text accessibilityLiveRegion="polite" style={styles.message}>
          {message}
        </Text>
      )}

      <ContinueButton
        label="Criar meu perfil"
        busy={busy}
        onPress={confirm}
      />
    </View>
  );
}

// ==========================================
// PASSO 21 — PERFIL CRIADO
// ==========================================

interface ProfileCreatedStepProps {
  firstName: string;
  mainPhotoUri?: string;
  onEnter: () => void;
}

export function ProfileCreatedStep({
  firstName,
  mainPhotoUri,
  onEnter,
}: ProfileCreatedStepProps) {
  return (
    <View style={styles.createdContainer}>
      <ChapterHeader
        title="Perfil criado! 🌸"
        description={`Bem-vindo(a) ao Kokoro, ${firstName}. Sua história começa agora.`}
      />

      {mainPhotoUri && (
        <Image
          source={{ uri: mainPhotoUri }}
          style={styles.createdPhoto}
          contentFit="cover"
        />
      )}

      <Text style={styles.hint}>
        Na área de descoberta você verá perfis fictícios de demonstração,
        claramente identificados, enquanto o Kokoro ainda não tem
        servidor.
      </Text>

      <ContinueButton label="Entrar no Kokoro" onPress={onEnter} />
    </View>
  );
}

const styles = StyleSheet.create({
  chapter: {
    color: '#EAA2C8',
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 10,
  },
  title: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 42,
    textAlign: 'center',
  },
  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 26,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  photoSlot: {
    width: '30%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
  },
  photoEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(234,162,200,0.65)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlus: {
    color: '#EAA2C8',
    fontSize: 32,
    fontWeight: '300',
  },
  photoPressable: {
    flex: 1,
  },
  photo: {
    flex: 1,
    width: '100%',
  },
  mainBadge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(40,22,46,0.85)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mainBadgeText: {
    color: '#F5E2B8',
    fontSize: 11,
    fontWeight: '600',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(40,22,46,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#FFF3F8',
    fontSize: 18,
    lineHeight: 20,
  },
  counter: {
    color: '#B3A1BC',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
  },
  sourceRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  sourceButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.65)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  sourceText: {
    color: '#FFF3F8',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  hint: {
    color: '#B3A1BC',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 16,
  },
  message: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 12,
  },
  continueButton: {
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#EAA2C8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    paddingHorizontal: 24,
  },
  continueDisabled: {
    opacity: 0.45,
  },
  continueText: {
    color: '#28162E',
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  reviewCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(234,162,200,0.4)',
    backgroundColor: 'rgba(25,10,45,0.55)',
    padding: 20,
  },
  reviewPhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    marginBottom: 16,
  },
  reviewName: {
    color: '#FFF3F8',
    fontFamily: serif,
    fontSize: 28,
  },
  reviewBio: {
    color: '#E5DCEB',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 8,
  },
  reviewRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(229,220,235,0.14)',
    paddingVertical: 10,
  },
  reviewLabel: {
    color: '#EAA2C8',
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  reviewValue: {
    color: '#FFF3F8',
    fontSize: 14,
    lineHeight: 20,
  },
  createdContainer: {
    alignItems: 'stretch',
  },
  createdPhoto: {
    width: 180,
    height: 240,
    borderRadius: 24,
    alignSelf: 'center',
  },
});
