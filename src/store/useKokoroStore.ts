import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { demoReplyFor } from '../domain/compatibility';
import type { UserProfile } from '../domain/profile';
import { demoProfileById } from '../features/app/demoProfiles';

export interface Match {
  profileId: string;
  matchedAt: string;
}

export interface ChatMessage {
  id: string;
  from: 'me' | 'demo';
  text: string;
  sentAt: string;
}

interface KokoroState {
  /** Perfil criado no cadastro (null antes de concluir). */
  profile: UserProfile | null;
  /** E-mail da sessão ativa neste aparelho. */
  sessionEmail: string | null;
  /** true depois que o estado salvo foi lido do aparelho. */
  hydrated: boolean;
  likes: string[];
  passes: string[];
  matches: Match[];
  messages: Record<string, ChatMessage[]>;
  /** Última escolha que ainda dá para desfazer (match não volta atrás). */
  undoId: string | null;

  setHydrated: () => void;
  completeRegistration: (profile: UserProfile, email: string) => void;
  setSessionEmail: (email: string | null) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  /** Retorna true quando a curtida gerou match simulado. */
  likeProfile: (profileId: string) => boolean;
  passProfile: (profileId: string) => void;
  undoLast: () => void;
  sendMessage: (profileId: string, text: string) => void;
  receiveDemoReply: (profileId: string) => void;
  resetDemoInteractions: () => void;
  clearAllLocalData: () => void;
}

function messageId(): string {
  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

const EMPTY_INTERACTIONS = {
  likes: [] as string[],
  passes: [] as string[],
  matches: [] as Match[],
  messages: {} as Record<string, ChatMessage[]>,
  undoId: null as string | null,
};

/**
 * Estado global da Fase 1, persistido no aparelho com AsyncStorage:
 * perfil, curtidas, passes, matches e mensagens sobrevivem ao fechar
 * o app. Credenciais e sessão ficam no SecureStore (localAuth.ts).
 */
export const useKokoroStore = create<KokoroState>()(
  persist(
    (set, get) => ({
      profile: null,
      sessionEmail: null,
      hydrated: false,
      ...EMPTY_INTERACTIONS,

      setHydrated: () => set({ hydrated: true }),

      completeRegistration: (profile, email) =>
        set({
          profile,
          sessionEmail: email,
          ...EMPTY_INTERACTIONS,
        }),

      setSessionEmail: (email) => set({ sessionEmail: email }),

      updateProfile: (patch) => {
        const { profile } = get();
        if (!profile) {
          return;
        }
        set({
          profile: {
            ...profile,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        });
      },

      likeProfile: (profileId) => {
        const state = get();
        if (state.likes.includes(profileId)) {
          return state.matches.some(
            (match) => match.profileId === profileId,
          );
        }

        const demo = demoProfileById(profileId);
        const isMatch = demo?.likesYouBack ?? false;

        set({
          undoId: isMatch ? null : profileId,
          likes: [...state.likes, profileId],
          passes: state.passes.filter((id) => id !== profileId),
          matches: isMatch
            ? [
                ...state.matches,
                {
                  profileId,
                  matchedAt: new Date().toISOString(),
                },
              ]
            : state.matches,
          messages:
            isMatch && !state.messages[profileId]
              ? {
                  ...state.messages,
                  [profileId]: [
                    {
                      id: messageId(),
                      from: 'demo',
                      text: `Oi! Aqui é ${demo?.name ?? 'a demonstração'} 🌸 (perfil fictício — conversa simulada)`,
                      sentAt: new Date().toISOString(),
                    },
                  ],
                }
              : state.messages,
        });

        return isMatch;
      },

      passProfile: (profileId) => {
        const state = get();
        if (state.passes.includes(profileId)) {
          return;
        }
        set({
          passes: [...state.passes, profileId],
          undoId: profileId,
        });
      },

      undoLast: () => {
        const { undoId, likes, passes } = get();
        if (undoId === null) {
          return;
        }
        set({
          undoId: null,
          likes: likes.filter((id) => id !== undoId),
          passes: passes.filter((id) => id !== undoId),
        });
      },

      sendMessage: (profileId, text) => {
        const trimmed = text.trim();
        if (!trimmed) {
          return;
        }
        const state = get();
        set({
          messages: {
            ...state.messages,
            [profileId]: [
              ...(state.messages[profileId] ?? []),
              {
                id: messageId(),
                from: 'me',
                text: trimmed,
                sentAt: new Date().toISOString(),
              },
            ],
          },
        });
      },

      receiveDemoReply: (profileId) => {
        const state = get();
        const existing = state.messages[profileId] ?? [];
        const repliesSent = existing.filter(
          (message) => message.from === 'demo',
        ).length;

        set({
          messages: {
            ...state.messages,
            [profileId]: [
              ...existing,
              {
                id: messageId(),
                from: 'demo',
                text: demoReplyFor(profileId, repliesSent),
                sentAt: new Date().toISOString(),
              },
            ],
          },
        });
      },

      resetDemoInteractions: () => set({ ...EMPTY_INTERACTIONS }),

      clearAllLocalData: () =>
        set({
          profile: null,
          sessionEmail: null,
          ...EMPTY_INTERACTIONS,
        }),
    }),
    {
      name: 'kokoro-state-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        profile: state.profile,
        sessionEmail: state.sessionEmail,
        likes: state.likes,
        passes: state.passes,
        matches: state.matches,
        messages: state.messages,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
