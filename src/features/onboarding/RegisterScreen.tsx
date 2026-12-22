import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { KokoroSymbol } from '../../components/branding/KokoroLogo';
import { Icon } from '../../components/icons/Icon';
import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { api } from '../../data';
import { messageOf } from '../../data/errors';
import type { MyProfile } from '../../data/types';
import type { LocalProfilePhoto } from '../../services/photoService';
import { clearDraft, saveDraft } from '../../services/registrationDraft';
import { isLocalServer } from '../../services/supabase';
import { refreshAccount, useAccount } from '../../store/account';
import { ConfirmDialog } from '../app/components';
import type { Anime } from './services/anilist';
import {
  ConnectionBuilderStep,
  type ConnectionPreferences,
} from './steps/ConnectionBuilderStep';
import { EmailStep } from './steps/EmailStep';
import { FavoriteAnimesStep } from './steps/FavoriteAnimesStep';
import { FavoriteGenresStep } from './steps/FavoriteGenresStep';
import {
  PhotosStep,
  ProfileCreatedStep,
  ReviewStep,
  type ProfileDraft,
} from './steps/FinalSteps';
import { BioStep, LifestyleStep } from './steps/LifestyleStep';
import {
  ProfileBuilderStep,
  type ProfileBasics,
} from './steps/ProfileBuilderStep';
import { TermsStep } from './steps/TermsStep';
import {
  UniverseBuilderStep,
  type UniversePreferences,
} from './steps/UniverseBuilderStep';
import { VerificationStep } from './steps/VerificationStep';

const STEPS = [
  'email',
  'terms',
  'basics',
  'connection',
  'interests',
  'animes',
  'genres',
  'lifestyle',
  'bio',
  'photos',
  'review',
] as const;
type Step = (typeof STEPS)[number] | 'done';

/** O que fica guardado no aparelho até o cadastro terminar. */
export interface RegistrationAnswers {
  step: Step;
  profile: ProfileBasics;
  connection: ConnectionPreferences;
  universe: UniversePreferences;
  animes: Anime[];
}

interface RegisterScreenProps {
  /** Respostas de um cadastro interrompido nesta conta. */
  draft: RegistrationAnswers | null;
  onBack: () => void;
  /** Depois de sair da conta no meio do cadastro. */
  onLeave: () => void;
  /** Chamado ao tocar em "Entrar no Kokoro" no passo final. */
  onFinish: () => void;
}

/** Ponto de partida: conta nova, cadastro interrompido ou perfil incompleto. */
function startFrom(draft: RegistrationAnswers | null) {
  const { status, email, account } = useAccount.getState();
  const hasAccount = status === 'onboarding';
  const saved = account?.profile ?? null;
  const answers: RegistrationAnswers = draft
    ? {
        ...draft,
        // Rascunhos de antes desta pergunta não têm o campo.
        universe: { ...draft.universe, archetype: draft.universe.archetype ?? '' },
      }
    : {
    // Perfil salvo mas sem fotos suficientes: falta só essa parte.
    step: !hasAccount ? 'email' : saved ? 'photos' : 'terms',
    profile: {
      firstName: saved?.firstName ?? '',
      birthDate: saved?.birthDate ?? '',
      gender: (saved?.gender ?? '') as ProfileBasics['gender'],
      showGender: !saved?.hiddenFields.includes('gender'),
    },
    connection: {
      searchPreference: saved ? (account?.settings.showMe ?? '') : '',
      orientation: '',
      customOrientation: '',
      showOrientation: false,
      intention: (saved?.intention ??
        '') as ConnectionPreferences['intention'],
    },
    universe: {
      interests: saved?.interests ?? [],
      customInterest: '',
      favoriteAnimes: [],
      favoriteGenres: saved?.genres ?? [],
      archetype: saved?.archetype ?? '',
      exercise: saved?.exercise ?? '',
      drinking: saved?.drinking ?? '',
      smoking: saved?.smoking ?? '',
      pets: saved?.pets ?? [],
      bio: saved?.bio ?? '',
    },
    animes: saved?.animes ?? [],
  };
  const photos: LocalProfilePhoto[] = (saved?.photos ?? []).map(
    ({ key, source }) => ({
      id: key,
      uri: (source as { uri: string }).uri,
      width: 1,
      height: 1,
      size: 1,
      mimeType: 'image/jpeg',
    }),
  );
  return { hasAccount, email: email ?? '', saved, answers, photos };
}

export function RegisterScreen({
  draft,
  onBack,
  onLeave,
  onFinish,
}: RegisterScreenProps) {
  const [start] = useState(() => startFrom(draft));
  const { saved } = start;

  const [step, setStep] = useState<Step>(start.answers.step);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(start.email);
  const [codeSent, setCodeSent] = useState(false);
  const [accountReady, setAccountReady] = useState(start.hasAccount);
  const [profile, setProfile] = useState(start.answers.profile);
  const [connection, setConnection] = useState(start.answers.connection);
  const [universe, setUniverse] = useState(start.answers.universe);
  const [animes, setAnimes] = useState(start.answers.animes);
  const [photos, setPhotos] = useState(start.photos);
  const [leaving, setLeaving] = useState(false);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  /** Só na memória, para entrar depois que o link do e-mail for aberto. */
  const password = useRef('');

  useEffect(() => {
    if (accountReady && step !== 'done') {
      saveDraft(email, { step, profile, connection, universe, animes });
    }
  }, [accountReady, email, step, profile, connection, universe, animes]);

  function goTo(next: Step) {
    Keyboard.dismiss();
    setMessage('');
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function startProfile() {
    password.current = '';
    setAccountReady(true);
    setCodeSent(false);
    goTo('terms');
  }

  // O link aberto em outra aba deste navegador já inicia a sessão aqui.
  const sessionStarted = useAccount((state) => state.status === 'onboarding');
  const startRef = useRef(startProfile);
  useEffect(() => {
    startRef.current = startProfile;
  });
  useEffect(() => {
    if (sessionStarted && codeSent) {
      startRef.current();
    }
  }, [sessionStarted, codeSent]);

  const position = step === 'done' ? STEPS.length : STEPS.indexOf(step);
  const next = () => goTo(STEPS[position + 1]);

  function handleBack() {
    if (step === 'done') {
      onFinish();
    } else if (codeSent) {
      setCodeSent(false);
      setMessage('');
    } else if (step === 'email') {
      onBack();
    } else if (step === 'terms') {
      // A conta já existe: voltar daqui é sair dela.
      setLeaving(true);
    } else {
      goTo(STEPS[position - 1]);
    }
  }

  async function leave() {
    setLeaving(false);
    try {
      await api.signOut('local');
      onLeave();
    } catch (error) {
      setMessage(messageOf(error));
    }
  }

  async function finish() {
    const { interests, customInterest } = universe;
    const hidden: MyProfile['hiddenFields'] = [
      ...(saved?.hiddenFields ?? []).filter((field) => field !== 'gender'),
      ...(profile.showGender ? [] : (['gender'] as const)),
    ];
    await api.saveProfile({
      firstName: profile.firstName,
      birthDate: profile.birthDate,
      gender: profile.gender,
      intention: connection.intention,
      showMe: connection.searchPreference || 'everyone',
      bio: universe.bio.trim(),
      interests: [
        ...interests.filter((id) => id !== 'other'),
        ...(interests.includes('other') && customInterest.trim()
          ? [customInterest.trim()]
          : []),
      ],
      genres: universe.favoriteGenres,
      animes,
      archetype: universe.archetype,
    exercise: universe.exercise,
      drinking: universe.drinking,
      smoking: universe.smoking,
      pets: universe.pets,
      hiddenFields: hidden,
    });
    await api.savePhotos(
      photos.map(({ id, uri }) => ({ key: id, source: { uri } })),
    );
    await refreshAccount();
    clearDraft();
    goTo('done');
  }

  const review: ProfileDraft = {
    ...profile,
    ...connection,
    interests: universe.interests,
    customInterest: universe.customInterest,
    favoriteGenres: universe.favoriteGenres,
    archetype: universe.archetype,
    exercise: universe.exercise,
    drinking: universe.drinking,
    smoking: universe.smoking,
    pets: universe.pets,
    bio: universe.bio,
    favoriteAnimes: animes,
    photos,
  };

  function renderStep() {
    switch (step) {
      case 'email':
        return codeSent ? (
          <VerificationStep
            phone={email}
            channel="email"
            realServiceConfigured={api.mode === 'live' && !isLocalServer}
            onChangePhone={() => {
              setMessage('');
              setCodeSent(false);
            }}
            onVerify={async (code) => {
              await api.confirmSignUp(email, code);
              startProfile();
            }}
            onLinkOpened={
              api.mode === 'live' && !isLocalServer
                ? async () => {
                    await api.signIn(email, password.current);
                    startProfile();
                  }
                : undefined
            }
            onResend={() => api.resendCode(email)}
          />
        ) : (
          <EmailStep
            onContinue={async (nextEmail, nextPassword) => {
              await api.signUp(nextEmail, nextPassword);
              password.current = nextPassword;
              setEmail(nextEmail);
              setMessage('');
              setCodeSent(true);
            }}
          />
        );
      case 'terms':
        return (
          <TermsStep
            onContinue={() => {
              api
                .acceptTerms()
                .then(() => goTo(saved ? 'photos' : 'basics'))
                .catch((error) => setMessage(messageOf(error)));
            }}
          />
        );
      case 'basics':
        return (
          <ProfileBuilderStep
            profile={profile}
            onChange={setProfile}
            onNext={next}
          />
        );
      case 'connection':
        return (
          <ConnectionBuilderStep
            connection={connection}
            onChange={setConnection}
            onNext={next}
          />
        );
      case 'interests':
        return (
          <UniverseBuilderStep
            universe={universe}
            onChange={setUniverse}
            onNext={next}
          />
        );
      case 'animes':
        return (
          <FavoriteAnimesStep
            favorites={animes}
            onChange={setAnimes}
            onNext={next}
          />
        );
      case 'genres':
        return (
          <FavoriteGenresStep
            genres={universe.favoriteGenres}
            onChange={(favoriteGenres) =>
              setUniverse((current) => ({ ...current, favoriteGenres }))
            }
            onNext={next}
          />
        );
      case 'lifestyle':
        return (
          <LifestyleStep
            universe={universe}
            onChange={setUniverse}
            onNext={next}
          />
        );
      case 'bio':
        return (
          <BioStep
            universe={universe}
            onChange={setUniverse}
            onNext={next}
          />
        );
      case 'photos':
        return (
          <PhotosStep photos={photos} onChange={setPhotos} onNext={next} />
        );
      case 'review':
        return (
          <ReviewStep draft={review} email={email} onConfirm={finish} />
        );
      case 'done':
        return (
          <ProfileCreatedStep
            firstName={profile.firstName}
            mainPhotoUri={photos[0]?.uri}
            onEnter={onFinish}
          />
        );
    }
  }

  return (
    <SakuraBackground>
      <SakuraPetals />
      <SafeAreaView style={styles.flex}>
        <View style={styles.navigation}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={styles.back}
          >
            <Icon name="back" size={26} />
          </Pressable>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Progresso do cadastro"
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-valuenow={Math.min(position + 1, STEPS.length)}
            style={styles.track}
          >
            <View
              style={[
                styles.fill,
                {
                  width: `${(Math.min(position + 1, STEPS.length) / STEPS.length) * 100}%`,
                },
              ]}
            />
          </View>
          <KokoroSymbol size={38} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.container}
          >
            {renderStep()}
            {message !== '' && (
              <Text accessibilityLiveRegion="polite" style={styles.message}>
                {message}
              </Text>
            )}
            {step === 'email' && (
              <Text style={styles.ageNotice}>
                Exclusivo para maiores de 18 anos.
              </Text>
            )}
            {accountReady && step !== 'done' && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setLeaving(true)}
                style={styles.leave}
              >
                <Text style={styles.leaveText}>Sair desta conta</Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ConfirmDialog
        visible={leaving}
        title="Sair desta conta?"
        text="As respostas do cadastro que você ainda não enviou serão apagadas deste aparelho. A conta continua existindo: é só entrar de novo para terminar."
        confirmLabel="Sair"
        onConfirm={() => void leave()}
        onClose={() => setLeaving(false)}
      />
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 480,
    height: 60,
    paddingHorizontal: 14,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  fill: { height: '100%', borderRadius: 3, backgroundColor: '#FF6FA3' },
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 32,
  },
  message: {
    color: '#FFC2D6',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 12,
  },
  leave: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  leaveText: {
    color: '#E5DCEB',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  ageNotice: {
    color: '#C9B8D4',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 20,
  },
});
