import { useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';

import { Icon } from '../../components/icons/Icon';
import { api } from '../../data';
import { messageOf } from '../../data/errors';
import type { HideableField, MyProfile, Photo } from '../../data/types';
import {
  ARCHETYPES,
  ARCHETYPE_OPTIONS,
  GENDER_LABELS,
  HIDEABLE_LABELS,
  INTENTION_OPTIONS,
  INTEREST_OPTIONS,
  LANGUAGES,
  WATCH_LABELS,
} from '../../domain/options';
import {
  GENRE_LABELS,
  LIFESTYLE_LABELS,
  ORIENTATION_LABELS,
} from '../../domain/profile';
import type { EditPart } from '../../domain/quests';
import {
  MAX_PHOTOS,
  MIN_PHOTOS,
  persistProfilePhoto,
  selectProfilePhoto,
} from '../../services/photoService';
import { refreshAccount, useAccount } from '../../store/account';
import { showError, showToast } from '../../store/toast';
import { makeStyles, useColors } from '../../theme';
import { AnimePicker } from './AnimePicker';
import {
  AppScreen,
  BackHeader,
  Button,
  ChoiceChips,
  ConfirmDialog,
  Field,
  IconButton,
  Section,
  SwitchRow,
} from './components';

const options = (labels: Record<string, string>, ids?: string[]) =>
  (ids ?? Object.keys(labels)).map((id) => ({ id, label: labels[id] }));

const FREQUENCY = {
  exercise: ['daily', 'frequently', 'sometimes', 'never'],
  drinking: ['socially', 'occasionally', 'frequently', 'never'],
  smoking: ['never', 'socially', 'frequently', 'quitting'],
};

function PhotoGrid({
  photos,
  onChange,
}: {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    try {
      const selected = await selectProfilePhoto('gallery');
      if (selected) {
        const { id, uri } = await persistProfilePhoto(selected);
        onChange([...photos, { key: id, source: { uri } }]);
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : messageOf(error),
        'error',
      );
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }

  return (
    <View style={styles.grid}>
      {photos.map((photo, index) => (
        <View key={photo.key} style={styles.slot}>
          <Image
            source={photo.source}
            style={styles.photo}
            contentFit="cover"
            accessibilityLabel={`Foto ${index + 1}`}
          />
          {index === 0 && (
            <View style={styles.main}>
              <Text style={styles.mainText}>Principal</Text>
            </View>
          )}
          <View style={styles.tools}>
            <IconButton
              icon="back"
              size={18}
              color="#FFFFFF"
              fluid
              label={`Mover foto ${index + 1} para antes`}
              disabled={index === 0}
              onPress={() => move(index, index - 1)}
            />
            <IconButton
              icon="trash"
              size={18}
              color="#FFFFFF"
              fluid
              label={`Remover foto ${index + 1}`}
              disabled={photos.length <= MIN_PHOTOS}
              onPress={() =>
                onChange(photos.filter((item) => item !== photo))
              }
            />
            <IconButton
              icon="chevron"
              size={18}
              color="#FFFFFF"
              fluid
              label={`Mover foto ${index + 1} para depois`}
              disabled={index === photos.length - 1}
              onPress={() => move(index, index + 1)}
            />
          </View>
        </View>
      ))}
      {photos.length < MAX_PHOTOS && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar foto"
          disabled={busy}
          onPress={add}
          style={({ pressed }) => [
            styles.slot,
            styles.add,
            (pressed || busy) && styles.dim,
          ]}
        >
          <Icon name="plus" size={30} color={colors.accent} />
          <Text style={styles.addText}>
            {busy ? 'Preparando…' : 'Adicionar'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function EditProfileScreen({ part }: { part?: string }) {
  const profile = useAccount((state) => state.account?.profile);
  if (!profile) {
    return <AppScreen>{null}</AppScreen>;
  }
  return <Editor key={profile.id} saved={profile} part={part} />;
}

function Editor({ saved, part }: { saved: MyProfile; part?: string }) {
  const styles = useStyles();
  const router = useRouter();
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [nameError, setNameError] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const arrived = useRef(false);

  /** Ao vir de uma missão, abre direto na parte certa. */
  const anchor = (id: EditPart) => (event: LayoutChangeEvent) => {
    if (id === part && !arrived.current) {
      arrived.current = true;
      scroll.current?.scrollTo({
        y: Math.max(0, event.nativeEvent.layout.y - 12),
        animated: false,
      });
    }
  };

  const patch = (changes: Partial<MyProfile>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  function leave() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/profile');
    }
  }

  async function save() {
    const firstName = draft.firstName.trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+)*$/u.test(firstName) || firstName.length < 2) {
      setNameError('Informe um nome com pelo menos 2 letras.');
      return;
    }
    setNameError('');
    setBusy(true);
    try {
      const { id: _id, photos, birthDate: _birthDate, ...rest } = draft;
      await api.saveProfile({ ...rest, firstName });
      if (JSON.stringify(photos) !== JSON.stringify(saved.photos)) {
        await api.savePhotos(photos);
      }
      await refreshAccount();
      showToast('Perfil atualizado.');
      leave();
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  const single = (
    field:
      | 'gender'
      | 'orientation'
      | 'exercise'
      | 'drinking'
      | 'smoking'
      | 'archetype'
      | 'watchMode',
    choices: { id: string; label: string }[],
    optional = true,
  ) => (
    <ChoiceChips
      options={choices}
      selected={[draft[field]]}
      multiple={optional}
      // Tocar de novo limpa: estes campos são opcionais.
      onChange={(next) => patch({ [field]: next.at(-1) ?? '' })}
    />
  );

  return (
    <AppScreen edges={['top', 'bottom']}>
      <View style={styles.flex}>
        <BackHeader title="Editar perfil" />
        <ScrollView
          ref={scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
        >
          <Section
            onLayout={anchor('fotos')}
            title="Fotos"
          >
            <PhotoGrid
              photos={draft.photos}
              onChange={(photos) => patch({ photos })}
            />
            <Text style={styles.hint}>
              De {MIN_PHOTOS} a {MAX_PHOTOS} fotos. A primeira é a principal;
              use as setas para mudar a ordem.
            </Text>
          </Section>

          <Section
            onLayout={anchor('sobre')}
            title="Sobre você"
          >
            <Field
              label="Nome"
              value={draft.firstName}
              onChangeText={(firstName) => patch({ firstName })}
              maxLength={30}
              error={nameError}
            />
            <Field
              label="Bio"
              value={draft.bio}
              onChangeText={(bio) => patch({ bio })}
              maxLength={500}
              multiline
              hint={`${draft.bio.length}/500. Evite telefone, endereço e outros dados pessoais.`}
            />
            <Field
              label="Profissão (opcional)"
              value={draft.job}
              onChangeText={(job) => patch({ job })}
              maxLength={60}
            />
            <Field
              label="Formação (opcional)"
              value={draft.education}
              onChangeText={(education) => patch({ education })}
              maxLength={60}
            />
            <Field
              label="Cidade (opcional)"
              value={draft.city}
              onChangeText={(city) => patch({ city })}
              maxLength={60}
              hint="Só a cidade, nunca o endereço."
            />
          </Section>

          <Section onLayout={anchor('ficha')} title="Ficha de personagem">
            <Text style={styles.label}>Seu arquétipo</Text>
            {single('archetype', ARCHETYPE_OPTIONS)}
            {draft.archetype in ARCHETYPES && (
              <Text style={styles.hint}>{ARCHETYPES[draft.archetype][1]}.</Text>
            )}
            <Text style={styles.label}>Como você assiste</Text>
            {single('watchMode', options(WATCH_LABELS))}
            <View style={styles.gap} />
            <Field
              label="Personagem favorito (opcional)"
              value={draft.favoriteCharacter}
              onChangeText={(favoriteCharacter) => patch({ favoriteCharacter })}
              maxLength={40}
            />
          </Section>
          <Section title="O que você procura">
            <ChoiceChips
              options={INTENTION_OPTIONS}
              selected={[draft.intention]}
              onChange={([intention]) => patch({ intention })}
            />
          </Section>
          <Section
            onLayout={anchor('genero')}
            title="Gênero"
          >
            {single('gender', options(GENDER_LABELS), false)}
          </Section>
          <Section title="Orientação (opcional)">
            {single('orientation', options(ORIENTATION_LABELS))}
          </Section>
          <Section
            onLayout={anchor('idiomas')}
            title="Idiomas"
          >
            <ChoiceChips
              options={LANGUAGES.map((name) => ({ id: name, label: name }))}
              selected={draft.languages}
              multiple
              max={8}
              onChange={(languages) => patch({ languages })}
            />
          </Section>
          <Section
            onLayout={anchor('interesses')}
            title={`Interesses (${draft.interests.length}/12)`}
          >
            <ChoiceChips
              options={[
                ...INTEREST_OPTIONS,
                // Interesses que a pessoa escreveu no cadastro.
                ...saved.interests
                  .filter(
                    (id) => !INTEREST_OPTIONS.some((item) => item.id === id),
                  )
                  .map((id) => ({ id, label: id })),
              ]}
              selected={draft.interests}
              multiple
              max={12}
              onChange={(interests) => patch({ interests })}
            />
          </Section>
          <Section
            onLayout={anchor('animes')}
            title={`Animes favoritos (${draft.animes.length}/12)`}
          >
            <AnimePicker
              selected={draft.animes}
              onChange={(animes) => patch({ animes })}
            />
          </Section>
          <Section title="Gêneros de anime">
            <ChoiceChips
              options={options(GENRE_LABELS)}
              selected={draft.genres}
              multiple
              max={12}
              onChange={(genres) => patch({ genres })}
            />
          </Section>
          <Section title="Estilo de vida (opcional)">
            <Text style={styles.label}>Exercício</Text>
            {single('exercise', options(LIFESTYLE_LABELS, FREQUENCY.exercise))}
            <Text style={styles.label}>Bebida</Text>
            {single('drinking', options(LIFESTYLE_LABELS, FREQUENCY.drinking))}
            <Text style={styles.label}>Fumo</Text>
            {single('smoking', options(LIFESTYLE_LABELS, FREQUENCY.smoking))}
            <Text style={styles.label}>Animais de estimação</Text>
            <ChoiceChips
              options={options(LIFESTYLE_LABELS, [
                'dog',
                'cat',
                'other',
                'none',
                'want',
              ])}
              selected={draft.pets}
              multiple
              onChange={(pets) =>
                patch({
                  // "Não tenho" não combina com as outras respostas.
                  pets:
                    pets.at(-1) === 'none'
                      ? ['none']
                      : pets.filter((pet) => pet !== 'none'),
                })
              }
            />
          </Section>

          <Section title="O que aparece no seu perfil">
            <View style={styles.switches}>
              {Object.entries(HIDEABLE_LABELS).map(([id, label]) => {
                const field = id as HideableField;
                const visible = !draft.hiddenFields.includes(field);
                return (
                  <SwitchRow
                    key={id}
                    label={label}
                    value={visible}
                    onChange={(show) =>
                      patch({
                        hiddenFields: show
                          ? draft.hiddenFields.filter((x) => x !== field)
                          : [...draft.hiddenFields, field],
                      })
                    }
                  />
                );
              })}
            </View>
          </Section>
        </ScrollView>
        <View style={styles.footer}>
          <View style={styles.flex}>
            <Button
              label="Cancelar"
              variant="secondary"
              onPress={() => (dirty ? setLeaving(true) : leave())}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Salvar"
              busy={busy}
              disabled={!dirty}
              onPress={save}
            />
          </View>
        </View>
      </View>
      <ConfirmDialog
        visible={leaving}
        title="Descartar mudanças?"
        text="O que você alterou nesta tela não foi salvo."
        confirmLabel="Descartar"
        onConfirm={leave}
        onClose={() => setLeaving(false)}
      />
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  gap: { height: 18 },
  flex: { flex: 1 },
  dim: { opacity: 0.6 },
  container: { paddingHorizontal: 16, paddingBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  slot: { width: '33.33%', aspectRatio: 3 / 4, padding: 4 },
  photo: { flex: 1, borderRadius: 12, backgroundColor: c.surfaceHigh },
  main: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: c.accentStrong,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  mainText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  tools: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    left: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(18,16,23,0.65)',
  },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    margin: 4,
    width: '30%',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: c.border,
  },
  addText: { color: c.textSoft, fontSize: 13, fontWeight: '600' },
  hint: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 12 },
  label: {
    color: c.textSoft,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 8,
  },
  switches: { marginHorizontal: -16, marginBottom: -10 },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
}));
