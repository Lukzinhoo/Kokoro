import { LifestyleStep } from './steps/LifestyleStep';
import { FavoriteGenresStep } from './steps/FavoriteGenresStep';
import { FavoriteAnimesStep } from './steps/FavoriteAnimesStep';
import type { Anime } from './services/anilist';

import { UniverseBuilderStep, type UniversePreferences } from './steps/UniverseBuilderStep';

import {
  ConnectionBuilderStep,
  type ConnectionPreferences,
} from './steps/ConnectionBuilderStep';

import { useEffect, useRef, type ComponentRef } from 'react';
import { useState } from 'react';

import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
  Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { SakuraBackground } from '../../components/layout/SakuraBackground';
import { SakuraPetals } from '../../components/animations/SakuraPetals';
import { KokoroSymbol } from '../../components/branding/KokoroLogo';

import { PhoneStep } from './steps/PhoneStep';
import { VerificationStep } from './steps/VerificationStep';
import { EmailStep } from './steps/EmailStep';
import { TermsStep } from './steps/TermsStep';
import {
  ProfileBuilderStep,
  type ProfileBasics,
} from './steps/ProfileBuilderStep';
import {
  sendContactCode,
  verifyContactCode,
} from './services/contactVerification';
import {
  PhotosStep,
  ProfileCreatedStep,
  ReviewStep,
  type ProfileDraft,
} from './steps/FinalSteps';
import type { LocalProfilePhoto } from '../../services/photoService';
import { api } from '../../data';
import { isLocalServer } from '../../services/supabase';
import { messageOf } from '../../data/errors';
import type { MyProfile } from '../../data/types';
import { refreshAccount, useAccount } from '../../store/account';

interface RegisterScreenProps {
  onBack: () => void;
  /** Chamado ao tocar em "Entrar no Kokoro" no passo final. */
  onFinish: () => void;
}

export function RegisterScreen({
  onBack,
  onFinish,
}: RegisterScreenProps) {
  // Quem já criou a conta e saiu no meio volta direto para o que falta,
  // com o que já tinha preenchido.
  const [start] = useState(() => {
    const { status, email: current, account } = useAccount.getState();
    const saved = account?.profile ?? null;
    return {
      hasAccount: status === 'onboarding',
      email: current ?? '',
      saved,
      showMe: account?.settings.showMe,
      step: status === 'onboarding' ? (saved ? 19 : 5) : 1,
    };
  });
  const { saved } = start;

  const [message, setMessage] = useState('');
  const [step, setStep] = useState(start.step);

  const [favoriteAnimes, setFavoriteAnimes] =
    useState<Anime[]>(saved?.animes ?? []);

  const [universe, setUniverse] =
    useState<UniversePreferences>({
      interests: saved?.interests ?? [],
      customInterest: '',
      favoriteAnimes: [],
      favoriteGenres: saved?.genres ?? [],
      exercise: saved?.exercise ?? '',
      drinking: saved?.drinking ?? '',
      smoking: saved?.smoking ?? '',
      pets: saved?.pets ?? [],
      bio: saved?.bio ?? '',
    });

  const [connection, setConnection] =
    useState<ConnectionPreferences>({
      searchPreference: saved ? (start.showMe ?? '') : '',
      orientation: '',
      customOrientation: '',
      showOrientation: false,
      intention: (saved?.intention ??
        '') as ConnectionPreferences['intention'],
    });

  const profileScrollRef =
    useRef<ComponentRef<typeof ScrollView>>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(start.email);
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [accountReady, setAccountReady] = useState(start.hasAccount);
  const [photos, setPhotos] = useState<LocalProfilePhoto[]>(() =>
    (saved?.photos ?? []).map(({ key, source }) => ({
      id: key,
      uri: (source as { uri: string }).uri,
      width: 1,
      height: 1,
      size: 1,
      mimeType: 'image/jpeg',
    })),
  );
  const [profile, setProfile] = useState<ProfileBasics>({
    firstName: saved?.firstName ?? '',
    birthDate: saved?.birthDate ?? '',
    gender: (saved?.gender ?? '') as ProfileBasics['gender'],
    showGender: !saved?.hiddenFields.includes('gender'),
  });

  /** Só na memória, para entrar depois que o link do e-mail for aberto. */
  const password = useRef('');

  function startProfile() {
    password.current = '';
    setAccountReady(true);
    setEmailCodeSent(false);
    goTo(5);
  }

  // O link aberto em outra aba deste navegador já inicia a sessão aqui.
  const sessionStarted = useAccount((state) => state.status === 'onboarding');
  const startRef = useRef(startProfile);
  useEffect(() => {
    startRef.current = startProfile;
  });
  useEffect(() => {
    if (sessionStarted && emailCodeSent) {
      startRef.current();
    }
  }, [sessionStarted, emailCodeSent]);

  /** Antes deste passo não há volta: a conta já existe. */
  const firstStep = accountReady ? 5 : 1;

  function goTo(next: number) {
    Keyboard.dismiss();
    setMessage('');
    setStep(next);
    profileScrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function handleBack() {
    if (step === 21) {
      onFinish();
    } else if (step === 4 && emailCodeSent) {
      setEmailCodeSent(false);
      setMessage('');
    } else if (step === firstStep) {
      onBack();
    } else if (step === 4 && api.mode === 'live') {
      goTo(1);
    } else {
      goTo(step - 1);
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
      animes: favoriteAnimes,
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
    goTo(21);
  }

  function buildDraft(): ProfileDraft {
    return {
      ...profile,
      ...connection,
      interests: universe.interests,
      customInterest: universe.customInterest,
      favoriteGenres: universe.favoriteGenres,
      exercise: universe.exercise,
      drinking: universe.drinking,
      smoking: universe.smoking,
      pets: universe.pets,
      bio: universe.bio,
      favoriteAnimes,
      photos,
    };
  }

  return (
    <SakuraBackground>
      <SakuraPetals />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
        <ScrollView ref={profileScrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
        >
          <View style={styles.navigation}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              style={styles.backButton}
            >
              <Svg
                width={24}
                height={24}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M19 12H5m7-7-7 7 7 7" />
              </Svg>
            </Pressable>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${(step / 21) * 100}%` as `${number}%` }]} />
            </View>

            <Text style={styles.step}>{`${String(step).padStart(2, '0')}/21`}</Text>
          </View>

          <View style={[styles.brand, step >= 2 && { paddingTop: 4, paddingBottom: 12 }]}>
            <KokoroSymbol size={step === 1 ? 90 : step === 2 ? 65 : 48} />

            <Text style={styles.logo}>kokoro</Text>

            <Text style={styles.japanese}>
              {'\u3053\u3053\u308D'}
            </Text>
          </View>

          <View style={styles.content}>
            {step === 2 ? (
              <PhoneStep
                onContinue={async (number) => {
                  try {
                    setMessage('');
                    await sendContactCode('phone', number);
                    setPhone(number);
                    setStep(3);
                  } catch (error) {
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : 'Não foi possível enviar o código.'
                    );
                  }
                }}
              />
            ) : step === 3 ? (
              <VerificationStep
                phone={phone}
                realServiceConfigured={api.mode === 'live'}
                onChangePhone={() => {
                  setMessage('');
                  setStep(2);
                }}
                onVerify={async (code) => {
                  await verifyContactCode('phone', phone, code);
                  setMessage('');
                  setStep(4);
                }}
                onResend={async () => {
                  await sendContactCode('phone', phone);
                }}
              />
            ) : step === 4 && emailCodeSent ? (
              <VerificationStep
                phone={email}
                channel="email"
                realServiceConfigured={api.mode === 'live' && !isLocalServer}
                onChangePhone={() => {
                  setMessage('');
                  setEmailCodeSent(false);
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
            ) : step === 4 ? (
              <EmailStep
                onContinue={async (nextEmail, nextPassword) => {
                  await api.signUp(nextEmail, nextPassword);
                  password.current = nextPassword;
                  setEmail(nextEmail);
                  setMessage('');
                  setEmailCodeSent(true);
                }}
              />
            ) : step === 5 ? (
              <TermsStep
                onContinue={() => {
                  api
                    .acceptTerms()
                    .then(() => goTo(saved ? 19 : 6))
                    .catch((error) => setMessage(messageOf(error)));
                }}
              />
            ) : step >= 6 && step <= 8 ? (
              <ProfileBuilderStep
                step={step}
                profile={profile}
                onChange={setProfile}
                onReveal={() => {
                  profileScrollRef.current?.scrollToEnd({
                    animated: true,
                  });
                }}
                onNext={() => {
                  setMessage('');
                  setStep(step + 1);

                  if (step === 8) {
                    profileScrollRef.current?.scrollTo({
                      y: 0,
                      animated: false,
                    });
                  }
                }}
              />
            ) : step >= 9 && step <= 10 ? (
              <ConnectionBuilderStep
                step={step}
                connection={connection}
                onChange={setConnection}
                onReveal={() => {
                  profileScrollRef.current?.scrollToEnd({
                    animated: true,
                  });
                }}
                onNext={() => {
                  setMessage('');

                  if (step < 10) {
                    setStep(step + 1);
                    return;
                  }

                  setStep(11);

                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step === 11 ? (
              <UniverseBuilderStep
                universe={universe}
                onChange={setUniverse}
                onNext={() => {
                  setMessage('');
                  setStep(12);

                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step === 12 ? (
              <FavoriteAnimesStep
                favorites={favoriteAnimes}
                onChange={setFavoriteAnimes}
                onNext={() => {
                  setMessage('');
                  setStep(13);

                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step === 13 ? (
              <FavoriteGenresStep
                genres={universe.favoriteGenres}
                onChange={(favoriteGenres) => {
                  setUniverse((previous) => ({
                    ...previous,
                    favoriteGenres,
                  }));
                }}
                onNext={() => {
                  setMessage('');
                  setStep(14);

                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step >= 14 && step <= 18 ? (
              <LifestyleStep
                step={step}
                universe={universe}
                onChange={setUniverse}
                onReveal={() => {
                  profileScrollRef.current?.scrollToEnd({
                    animated: true,
                  });
                }}
                onNext={() => {
                  setMessage('');

                  if (step < 18) {
                    setStep(step + 1);

                    profileScrollRef.current?.scrollTo({
                      y: 0,
                      animated: false,
                    });

                    return;
                  }

                  setStep(19);

                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step === 19 ? (
              <PhotosStep
                photos={photos}
                onChange={setPhotos}
                onNext={() => {
                  setMessage('');
                  setStep(20);
                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
              />
            ) : step === 20 ? (
              <ReviewStep
                draft={buildDraft()}
                email={email}
                onConfirm={finish}
              />
            ) : step === 21 ? (
              <ProfileCreatedStep
                firstName={profile.firstName}
                mainPhotoUri={photos[0]?.uri}
                onEnter={onFinish}
              />
            ) : (
              <>
            <Text style={styles.title}>
              Crie sua conta
            </Text>

            <Text style={styles.description}>
              {'Toda hist\u00f3ria come\u00e7a com uma conex\u00e3o.'}
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={() => setStep(api.mode === 'demo' ? 2 : 4)}
              style={({ pressed }) => [
                styles.methodButton,
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.methodText, styles.primaryText]}>
                {api.mode === 'demo'
                  ? 'Continuar com celular'
                  : 'Continuar com e-mail'}
              </Text>
            </Pressable>

              </>
            )}

            {message !== '' && (
              <Text
                accessibilityLiveRegion="polite"
                style={styles.message}
              >
                {message}
              </Text>
            )}

            <Text style={styles.ageNotice}>
              Exclusivo para maiores de 18 anos.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </SakuraBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },


  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 12,
    paddingBottom: 28,
  },

  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(245,226,184,0.25)',
    overflow: 'hidden',
  },

  progressFill: {
    width: '6.67%',
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
  },

  step: {
    color: '#FFFFFF',
    fontSize: 11,
  },

  brand: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 24,
    paddingBottom: 30,
  },

  logo: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: -2,
  },

  japanese: {
    color: '#FFFFFF',
    fontSize: 12,
    letterSpacing: 7,
    marginTop: 4,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 12,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 44,
    textAlign: 'center',
  },

  description: {
    color: '#E5DCEB',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
  },

  methodButton: {
    minHeight: 56,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,111,163,0.65)',
    backgroundColor: 'rgba(29,26,37,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 44,
  },

  primaryButton: {
    backgroundColor: '#D6245F',
    borderColor: '#FF6FA3',
  },


  methodText: {
    color: '#FFF3F8',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },

  primaryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },




  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  message: {
    color: '#F5B8CE',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },

  ageNotice: {
    color: '#B3A1BC',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 20,
  },
});













