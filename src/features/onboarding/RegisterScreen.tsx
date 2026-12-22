import { LifestyleStep } from './steps/LifestyleStep';
import { FavoriteGenresStep } from './steps/FavoriteGenresStep';
import { FavoriteAnimesStep } from './steps/FavoriteAnimesStep';
import type { Anime } from './services/anilist';

import { UniverseBuilderStep, type UniversePreferences } from './steps/UniverseBuilderStep';

import {
  ConnectionBuilderStep,
  type ConnectionPreferences,
} from './steps/ConnectionBuilderStep';

import { useRef, type ComponentRef } from 'react';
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
import Svg, { Path, Rect, Circle } from 'react-native-svg';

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
  sendEmailCode,
  sendPhoneCode,
  verifyEmailCode,
  verifyPhoneCode,
} from './services/phoneVerification';
import { isRealVerificationConfigured } from './services/contactVerification';
import {
  PhotosStep,
  ProfileCreatedStep,
  ReviewStep,
  type ProfileDraft,
} from './steps/FinalSteps';
import type { LocalProfilePhoto } from '../../services/photoService';
import { createLocalAccount } from '../../services/localAuth';
import { useKokoroStore } from '../../store/useKokoroStore';

interface RegisterScreenProps {
  onBack: () => void;
  /** Chamado ao tocar em "Entrar no Kokoro" no passo final. */
  onFinish: () => void;
}

type Method = 'phone' | 'google' | 'apple' | 'facebook';

const METHODS: {
  id: Method;
  label: string;
}[] = [
  {
    id: 'phone',
    label: 'Continuar com celular',
  },
  {
    id: 'google',
    label: 'Continuar com Google',
  },
  {
    id: 'apple',
    label: 'Continuar com Apple',
  },
  {
    id: 'facebook',
    label: 'Continuar com Facebook',
  },
];

function MethodIcon({ method }: { method: Method }) {
  if (method === 'phone') {
    return (
      <Svg
        width={22}
        height={22}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#28162E"
        strokeWidth={1.8}
      >
        <Rect x="6" y="2" width="12" height="20" rx="3" />
        <Path d="M10 5h4" />
        <Circle cx="12" cy="18" r="0.7" />
      </Svg>
    );
  }

  if (method === 'google') {
    return (
      <Svg width={22} height={22} viewBox="0 0 48 48">
        <Path
          fill="#4285F4"
          d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"
        />
        <Path
          fill="#34A853"
          d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"
        />
        <Path
          fill="#FBBC05"
          d="M12.6 27.5a12 12 0 0 1 0-7.5v-5.3H5.8a20 20 0 0 0 0 18.1z"
        />
        <Path
          fill="#EA4335"
          d="M24 11.6c3 0 5.6 1 7.7 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 14.7l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z"
        />
      </Svg>
    );
  }

  if (method === 'apple') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          fill="#FFFFFF"
          d="M17.1 12.3c0-2 1.7-3 1.8-3.1-1-1.5-2.6-1.7-3.2-1.7-1.4-.2-2.7.8-3.4.8-.7 0-1.8-.8-2.9-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.6 2.2 2.8 2.1 1.1 0 1.6-.7 3-.7 1.3 0 1.8.7 3 .7s2-1.1 2.7-2.1c.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.4-.9-2.4-3.8zM15 5.9c.6-.8 1.1-1.8 1-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.2 1.7-1 2.8 1 .1 2-.5 2.7-1.3z"
        />
      </Svg>
    );
  }

  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="11" fill="#1877F2" />
      <Path
        fill="#FFFFFF"
        d="M13.5 22v-9h3l.5-3.5h-3.5V7.3c0-1 .3-1.7 1.8-1.7H17V2.5c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.6v2.5H7V13h2.8v9z"
      />
    </Svg>
  );
}

export function RegisterScreen({
  onBack,
  onFinish,
}: RegisterScreenProps) {
  const completeRegistration = useKokoroStore(
    (state) => state.completeRegistration
  );
  const [message, setMessage] = useState('');
  const [step, setStep] = useState(1);

  const [favoriteAnimes, setFavoriteAnimes] =
    useState<Anime[]>([]);

  const [universe, setUniverse] =
    useState<UniversePreferences>({
      interests: [],
      customInterest: '',
      favoriteAnimes: [],
      favoriteGenres: [],
      exercise: '',
      drinking: '',
      smoking: '',
      pets: [],
      bio: '',
    });

  const [connection, setConnection] =
    useState<ConnectionPreferences>({
      searchPreference: '',
      orientation: '',
      customOrientation: '',
      showOrientation: false,
      intention: '',
    });

  const profileScrollRef =
    useRef<ComponentRef<typeof ScrollView>>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [password, setPassword] = useState('');
  const [photos, setPhotos] = useState<LocalProfilePhoto[]>([]);
  const [profile, setProfile] = useState<ProfileBasics>({
    firstName: '',
    birthDate: '',
    gender: '',
    customGender: '',
    showGender: false,
  });

  function handleBack() {
    if (step >= 19 && step <= 21) {
      Keyboard.dismiss();
      setMessage('');
      setStep(step - 1);
      profileScrollRef.current?.scrollTo({
        y: 0,
        animated: false,
      });
      return;
    }

    if (step >= 14 && step <= 18) {
      Keyboard.dismiss();
      setMessage('');
      setStep(step - 1);

      profileScrollRef.current?.scrollTo({
        y: 0,
        animated: false,
      });

      return;
    }

    if (step === 13) {
      Keyboard.dismiss();
      setMessage('');
      setStep(12);
      return;
    }

    if (step === 12) {
      Keyboard.dismiss();
      setMessage('');
      setStep(11);
      return;
    }

    if (step === 11) {
      Keyboard.dismiss();
      setMessage('');
      setStep(10);
      return;
    }

    Keyboard.dismiss();

    if (step >= 9 && step <= 10) {
      setStep(step - 1);
      setMessage('');
      return;
    }

    if (step === 8 || step === 7) {
      setStep(step - 1);
      setMessage('');
      return;
    }

    if (step === 6) {
      setStep(5);
      setMessage('');
      return;
    }

    if (step === 5) {
      setStep(4);
      setMessage('');
      return;
    }

    if (step === 4) {
      setStep(3);
      setMessage('');
      return;
    }

    if (step === 3) {
      setStep(2);
      setMessage('');
      return;
    }

    if (step === 2) {
      setStep(1);
      setMessage('');
      return;
    }

    onBack();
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

  function handleMethod(method: Method) {
    if (method === 'phone') {
      setMessage('');
      setStep(2);
      return;
    }

    setMessage(
      'Este provedor ainda precisa ser configurado.'
    );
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
                stroke="#F5E2B8"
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

            <Text style={styles.step}>{String(step).padStart(2, "0") + "/21"}</Text>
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
                    await sendPhoneCode(number);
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
                realServiceConfigured={isRealVerificationConfigured()}
                onChangePhone={() => {
                  setMessage('');
                  setStep(2);
                }}
                onVerify={async (code) => {
                  await verifyPhoneCode(phone, code);
                  setMessage('');
                  setStep(4);
                }}
                onResend={async () => {
                  await sendPhoneCode(phone);
                }}
              />
            ) : step === 4 && emailCodeSent ? (
              <VerificationStep
                phone={email}
                channel="email"
                realServiceConfigured={isRealVerificationConfigured()}
                onChangePhone={() => {
                  setMessage('');
                  setEmailCodeSent(false);
                }}
                onVerify={async (code) => {
                  await verifyEmailCode(email, code);
                  setMessage('');
                  setEmailCodeSent(false);
                  setStep(5);
                }}
                onResend={async () => {
                  await sendEmailCode(email);
                }}
              />
            ) : step === 4 ? (
              <EmailStep
                onContinue={async (nextEmail, nextPassword) => {
                  await sendEmailCode(nextEmail);
                  setEmail(nextEmail);
                  setPassword(nextPassword);
                  setMessage('');
                  setEmailCodeSent(true);
                }}
              />
            ) : step === 5 ? (
              <TermsStep
                onContinue={() => {
                  setMessage('');
                  setStep(6);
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
                onConfirm={async () => {
                  const now = new Date().toISOString();
                  await createLocalAccount(email, phone, password);
                  completeRegistration(
                    {
                      ...buildDraft(),
                      createdAt: now,
                      updatedAt: now,
                    },
                    email.trim().toLowerCase()
                  );
                  setPassword('');
                  setMessage('');
                  setStep(21);
                  profileScrollRef.current?.scrollTo({
                    y: 0,
                    animated: false,
                  });
                }}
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

            {METHODS.map((method, index) => (
              <View key={method.id}>
                {index === 1 && (
                  <View style={styles.divider}>
                    <View style={styles.line} />
                    <Text style={styles.dividerText}>
                      ou
                    </Text>
                    <View style={styles.line} />
                  </View>
                )}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: method.id !== 'phone' }}
                  disabled={method.id !== 'phone'}
                  onPress={() => handleMethod(method.id)}
                  style={({ pressed }) => [
                    styles.methodButton,
                    method.id === 'phone'
                      ? styles.primaryButton
                      : styles.methodSoon,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.icon}>
                    <MethodIcon method={method.id} />
                  </View>

                  <Text
                    style={[
                      styles.methodText,
                      method.id === 'phone' &&
                        styles.primaryText,
                    ]}
                  >
                    {method.id === 'phone'
                      ? method.label
                      : `${method.label.replace('Continuar com ', '')} (em breve)`}
                  </Text>
                </Pressable>
              </View>
            ))}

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

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, serif',
  default: 'serif',
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  methodSoon: {
    opacity: 0.55,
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
    backgroundColor: '#DDB54A',
    borderRadius: 4,
  },

  step: {
    color: '#F5E2B8',
    fontSize: 11,
  },

  brand: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 24,
    paddingBottom: 30,
  },

  logo: {
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 48,
    letterSpacing: -2,
    textShadowColor: 'rgba(221,181,74,0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },

  japanese: {
    color: '#DDB54A',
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
    color: '#DDB54A',
    fontFamily: serif,
    fontSize: 34,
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
    borderColor: 'rgba(234,162,200,0.65)',
    backgroundColor: 'rgba(25,10,45,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 44,
  },

  primaryButton: {
    backgroundColor: '#EAA2C8',
    borderColor: '#EAA2C8',
  },

  icon: {
    position: 'absolute',
    left: 20,
  },

  methodText: {
    color: '#FFF3F8',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },

  primaryText: {
    color: '#28162E',
    fontWeight: '600',
  },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 14,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(229,220,235,0.35)',
  },

  dividerText: {
    color: '#E5DCEB',
    fontSize: 12,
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













