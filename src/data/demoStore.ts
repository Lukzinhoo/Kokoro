import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { UserProfile } from '../domain/profile';
import {
  DEFAULT_SETTINGS,
  NO_MEMBERSHIP,
  type Membership,
  type MyProfile,
  type NotificationType,
  type Reaction,
  type Settings,
  type SwipeKind,
} from './types';

export interface DemoMessage {
  id: string;
  from: 'me' | 'demo';
  text: string;
  sentAt: string;
  image?: string;
  replyTo?: string;
  deleted?: boolean;
  reaction?: Reaction['emoji'] | null;
}

interface DemoNotice {
  id: string;
  type: NotificationType;
  text: string;
  profileId: string;
  at: string;
  read: boolean;
}

/** "Banco de dados" da demonstração: tudo salvo só neste aparelho. */
export interface DemoState {
  profile: MyProfile | null;
  swipes: { id: string; kind: SwipeKind; at: string }[];
  matches: { profileId: string; matchedAt: string }[];
  messages: Record<string, DemoMessage[]>;
  reads: Record<string, string>;
  blocked: string[];
  notices: DemoNotice[];
  settings: Settings;
  membership: Membership;
  paused: boolean;
  locationUpdatedAt: string | null;
}

const EMPTY: DemoState = {
  profile: null,
  swipes: [],
  matches: [],
  messages: {},
  reads: {},
  blocked: [],
  notices: [],
  settings: DEFAULT_SETTINGS,
  membership: NO_MEMBERSHIP,
  paused: false,
  locationUpdatedAt: null,
};

interface LegacyState {
  /** `gender` guardava a orientação sexual nessa versão. */
  profile: (Omit<UserProfile, 'gender'> & { gender: string }) | null;
  likes?: string[];
  passes?: string[];
  matches?: DemoState['matches'];
  messages?: DemoState['messages'];
}

/** Formato antigo → atual, sem perder perfil, matches nem conversas. */
export function migrateDemoState(saved: unknown): DemoState {
  const old = saved as LegacyState;
  const at = new Date(0).toISOString();
  const p = old.profile;
  return {
    ...EMPTY,
    swipes: [
      ...(old.likes ?? []).map((id) => ({ id, kind: 'like' as const, at })),
      ...(old.passes ?? []).map((id) => ({ id, kind: 'pass' as const, at })),
    ],
    matches: old.matches ?? [],
    messages: old.messages ?? {},
    settings: {
      ...DEFAULT_SETTINGS,
      showMe: p?.searchPreference || 'everyone',
    },
    profile: p && {
      id: 'me',
      firstName: p.firstName,
      birthDate: p.birthDate,
      // O gênero nunca foi perguntado: fica em branco para preencher.
      gender: '',
      orientation: p.orientation || p.gender,
      intention: p.intention || 'discovering',
      bio: p.bio,
      job: '',
      education: '',
      city: '',
      languages: [],
      interests: p.interests,
      genres: p.favoriteGenres,
      animes: p.favoriteAnimes,
      archetype: '',
      watchMode: '',
      favoriteCharacter: '',
      exercise: p.exercise,
      drinking: p.drinking,
      smoking: p.smoking,
      pets: p.pets,
      hiddenFields: p.showGender ? [] : ['orientation'],
      photos: p.photos.map(({ id, uri }) => ({ key: id, source: { uri } })),
    },
  };
}

export const useDemoStore = create<DemoState>()(
  persist(() => EMPTY, {
    // Mesmo nome de antes, para continuar lendo os dados já salvos.
    name: 'kokoro-state-v1',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    migrate: migrateDemoState,
  }),
);

export function resetDemoStore(): void {
  useDemoStore.setState(EMPTY);
}

/** Espera a leitura do aparelho antes da primeira consulta. */
export function demoReady(): Promise<void> {
  if (useDemoStore.persist.hasHydrated()) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const stop = useDemoStore.persist.onFinishHydration(() => {
      stop();
      resolve();
    });
  });
}
