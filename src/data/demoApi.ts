
import {
  compatibilityWith,
  demoReplyFor,
  sharedBetween,
} from '../domain/compatibility';
import { ageFromBirthDate, type DemoProfile } from '../domain/profile';
import { ARCHETYPES, CATEGORIES } from '../domain/options';
import { isBoosted, nextBoost } from '../domain/plans';
import { demoPhotosById } from '../features/app/demoPhotos';
import {
  DEMO_PROFILES,
  DEMO_WOMEN,
  demoProfileById,
} from '../features/app/demoProfiles';
import {
  sendContactCode,
  verifyContactCode,
} from '../features/onboarding/services/contactVerification';
import {
  clearSession,
  createLocalAccount,
  deleteLocalAccount,
  loginLocal,
  readSession,
} from '../services/localAuth';
import { newId } from '../services/id';
import {
  demoReady,
  resetDemoStore,
  useDemoStore,
  type DemoState,
} from './demoStore';
import { AppError } from './errors';
import {
  DEFAULT_SETTINGS,
  type KokoroApi,
  type MyProfile,
  type Person,
  type Settings,
} from './types';

const REPLY_MS = 1400;
const HOUR_MS = 60 * 60 * 1000;

const get = () => useDemoStore.getState();
const set = (patch: Partial<DemoState>): void => {
  useDemoStore.setState(patch);
};
const now = () => new Date().toISOString();
const later = (hours: number) =>
  new Date(Date.now() + hours * HOUR_MS).toISOString();
/** Preferências salvas antes de um filtro existir ganham o valor padrão. */
const settingsNow = (): Settings => ({ ...DEFAULT_SETTINGS, ...get().settings });

const EMPTY_PROFILE: MyProfile = {
  id: 'me',
  firstName: '',
  birthDate: '',
  gender: '',
  orientation: '',
  intention: 'discovering',
  bio: '',
  job: '',
  education: '',
  city: '',
  languages: [],
  interests: [],
  genres: [],
  animes: [],
  archetype: '',
  watchMode: '',
  favoriteCharacter: '',
  exercise: '',
  drinking: '',
  smoking: '',
  pets: [],
  hiddenFields: [],
  photos: [],
};

/** Ficha fixa de cada perfil fictício. */
function traitsOf(demo: DemoProfile) {
  const order = DEMO_PROFILES.indexOf(demo);
  const archetypes = Object.keys(ARCHETYPES);
  return {
    archetype: archetypes[order % archetypes.length],
    watchMode: ['sub', 'both', 'dub'][order % 3],
  };
}

function toPerson(demo: DemoProfile): Person {
  const me = get().profile;
  return {
    id: demo.id,
    name: demo.name,
    age: demo.age,
    gender: DEMO_WOMEN.has(demo.id) ? 'woman' : 'man',
    orientation: null,
    city: demo.city,
    distanceKm: null,
    bio: demo.bio,
    intention: demo.intention,
    job: null,
    education: null,
    languages: [],
    exercise: '',
    drinking: '',
    smoking: '',
    pets: [],
    interests: demo.interests,
    genres: demo.favoriteGenres,
    animes: demo.favoriteAnimes,
    ...traitsOf(demo),
    favoriteCharacter: '',
    frame: '',
    theme: '',
    badge: false,
    boosted: false,
    photos: demoPhotosById(demo.id).map((source, index) => ({
      key: `${demo.id}-${index}`,
      source,
    })),
    score: compatibilityWith(
      {
        favoriteAnimes: me?.animes ?? [],
        favoriteGenres: me?.genres ?? [],
        interests: me?.interests ?? [],
      },
      demo,
    ).score,
    superLikedYou: false,
    fictional: true,
  };
}

function selfAsPerson(me: MyProfile): Person {
  const shown = <T>(field: MyProfile['hiddenFields'][number], value: T) =>
    me.hiddenFields.includes(field) ? null : value || null;
  const lifestyle = !me.hiddenFields.includes('lifestyle');
  const { membership } = get();
  const active = membership.plan !== 'free';
  return {
    id: me.id,
    name: me.firstName,
    age: shown('age', ageFromBirthDate(me.birthDate)),
    gender: shown('gender', me.gender),
    orientation: shown('orientation', me.orientation),
    city: shown('city', me.city),
    distanceKm: null,
    bio: me.bio,
    intention: me.intention,
    job: shown('job', me.job),
    education: shown('education', me.education),
    languages: shown('languages', me.languages) ?? [],
    exercise: lifestyle ? me.exercise : '',
    drinking: lifestyle ? me.drinking : '',
    smoking: lifestyle ? me.smoking : '',
    pets: lifestyle ? me.pets : [],
    interests: me.interests,
    genres: me.genres,
    animes: me.animes.map((anime) => anime.title),
    archetype: me.archetype,
    watchMode: me.watchMode,
    favoriteCharacter: me.favoriteCharacter,
    frame: active ? membership.frame : '',
    theme: active ? membership.theme : '',
    badge: membership.plan === 'sensei' && membership.showBadge,
    boosted: membership.plan === 'sensei' && isBoosted(membership),
    photos: me.photos,
    score: 0,
    superLikedYou: false,
    fictional: false,
  };
}

function find(id: string): DemoProfile {
  const demo = demoProfileById(id);
  if (!demo) {
    throw new AppError('not_available');
  }
  return demo;
}

function candidates(): DemoProfile[] {
  const { swipes, blocked, membership } = get();
  const settings = settingsNow();
  const filters = membership.plan !== 'free';
  const seen = new Set([...swipes.map((swipe) => swipe.id), ...blocked]);
  return DEMO_PROFILES.filter(
    (demo) =>
      !seen.has(demo.id) &&
      demo.age >= settings.minAge &&
      demo.age <= settings.maxAge &&
      (settings.showMe === 'everyone' ||
        (settings.showMe === 'women') === DEMO_WOMEN.has(demo.id)) &&
      (settings.intentions.length === 0 ||
        settings.intentions.includes(demo.intention)) &&
      (settings.interests.length === 0 ||
        demo.interests.some((id) => settings.interests.includes(id))) &&
      (!filters ||
        settings.archetypes.length === 0 ||
        settings.archetypes.includes(traitsOf(demo).archetype)) &&
      (!filters ||
        settings.watchMode === '' ||
        [settings.watchMode, 'both'].includes(traitsOf(demo).watchMode)),
  );
}

function inCategory(demo: DemoProfile, id: string): boolean {
  const category = CATEGORIES.find((item) => item.id === id);
  const me = get().profile;
  return Boolean(
    (category?.sameAnime &&
      me &&
      sharedBetween(me, {
        animes: demo.favoriteAnimes,
        genres: [],
        interests: [],
      }).animes.length > 0) ||
      category?.genres?.some((item) => demo.favoriteGenres.includes(item)) ||
      category?.intentions?.includes(demo.intention) ||
      category?.interests?.some((item) => demo.interests.includes(item)),
  );
}

function notice(type: 'match' | 'message', profileId: string, text: string) {
  const { notices, settings } = get();
  if (settings.notify[type]) {
    const id = `${type}:${profileId}`;
    set({
      notices: [
        { id, type, text, profileId, at: now(), read: false },
        ...notices.filter((item) => item.id !== id),
      ],
    });
  }
}

function changeThread(
  profileId: string,
  change: (thread: DemoState['messages'][string]) => DemoState['messages'][string],
) {
  const { messages } = get();
  set({
    messages: { ...messages, [profileId]: change(messages[profileId] ?? []) },
  });
}

function threadOf(messageId: string): string {
  const entry = Object.entries(get().messages).find(([, thread]) =>
    thread.some((message) => message.id === messageId),
  );
  if (!entry) {
    throw new AppError('not_available');
  }
  return entry[0];
}

function requireMatch(id: string) {
  if (!get().matches.some((match) => match.profileId === id)) {
    throw new AppError('not_available');
  }
}

function removeConnection(id: string) {
  const { matches, messages, notices } = get();
  const rest = { ...messages };
  delete rest[id];
  set({
    matches: matches.filter((match) => match.profileId !== id),
    messages: rest,
    notices: notices.filter((item) => item.profileId !== id),
  });
}

const unsupported = (): Promise<never> =>
  Promise.reject(new AppError('forbidden'));

/** Demonstração sem servidor: perfis fictícios, conversas simuladas. */
export function createDemoApi(): KokoroApi {
  const sessionListeners = new Set<(email: string | null) => void>();
  const typingListeners = new Map<string, () => void>();
  let pendingPassword = '';

  const emitSession = (email: string | null) =>
    sessionListeners.forEach((listener) => listener(email));

  async function login(email: string, password: string): Promise<string> {
    const result = await loginLocal(email, password);
    if (!result.ok) {
      throw new AppError('invalid_credentials', result.message);
    }
    return result.email;
  }

  async function checkPassword(password: string): Promise<string> {
    const email = await readSession();
    if (!email) {
      throw new AppError('not_authenticated');
    }
    return login(email, password);
  }

  return {
    mode: 'demo',

    watchSession(listener) {
      sessionListeners.add(listener);
      Promise.all([readSession(), demoReady()])
        .then(([email]) => listener(email))
        .catch(() => listener(null));
      return () => void sessionListeners.delete(listener);
    },
    async signUp(email, password) {
      await sendContactCode('email', email);
      pendingPassword = password;
    },
    async confirmSignUp(email, code) {
      await verifyContactCode('email', email, code);
      // Uma conta por aparelho: a nova substitui a anterior.
      resetDemoStore();
      await createLocalAccount(email, '', pendingPassword);
      pendingPassword = '';
      emitSession(await readSession());
    },
    resendCode: (email) => sendContactCode('email', email),
    async signIn(email, password) {
      emitSession(await login(email, password));
    },
    openLink: unsupported,
    setPassword: unsupported,
    requestPasswordReset: () =>
      Promise.reject<never>(
        new AppError(
          'forbidden',
          'Na demonstração a conta fica só neste aparelho, então não há como recuperar a senha por e-mail.',
        ),
      ),
    resetPassword: unsupported,
    async changePassword(current, next) {
      await createLocalAccount(await checkPassword(current), '', next);
    },
    async signOut(scope) {
      if (scope === 'local') {
        await clearSession();
        emitSession(null);
      }
    },
    async deleteAccount(password) {
      await checkPassword(password);
      await deleteLocalAccount();
      resetDemoStore();
      emitSession(null);
    },
    exportData: async () => ({ exported_at: now(), ...get() }),

    async account() {
      await demoReady();
      const { profile, paused, membership, locationUpdatedAt } = get();
      return {
        // Perfis salvos antes de um campo existir ganham o valor vazio.
        profile: profile && { ...EMPTY_PROFILE, ...profile },
        complete: Boolean(profile?.firstName && profile.photos.length >= 2),
        paused,
        suspended: false,
        settings: settingsNow(),
        membership,
        locationUpdatedAt,
        staff: false,
      };
    },
    acceptTerms: async () => {},
    async saveProfile({ showMe, ...patch }) {
      const { profile, settings } = get();
      const next = { ...(profile ?? EMPTY_PROFILE), ...patch };
      if ((ageFromBirthDate(next.birthDate) ?? 0) < 18) {
        throw new AppError('under_age');
      }
      set({
        profile: next,
        settings: showMe ? { ...settings, showMe } : settings,
      });
    },
    async savePhotos(photos) {
      const { profile } = get();
      if (!profile || photos.length < 2 || photos.length > 6) {
        throw new AppError('invalid_photos');
      }
      set({ profile: { ...profile, photos } });
    },
    async saveSettings(patch) {
      if (
        get().membership.plan === 'free' &&
        (patch.archetypes?.length || patch.watchMode)
      ) {
        throw new AppError('plan_required');
      }
      set({ settings: { ...settingsNow(), ...patch } });
    },
    setPaused: async (paused) => set({ paused }),
    // A demonstração não usa a posição para nada, então nem a guarda.
    setLocation: async () => set({ locationUpdatedAt: now() }),
    clearLocation: async () => set({ locationUpdatedAt: null }),

    choosePlan: async (plan) =>
      set({ membership: { ...get().membership, plan } }),
    async saveStyle(style) {
      const { membership } = get();
      if (membership.plan === 'free') {
        throw new AppError('plan_required');
      }
      set({ membership: { ...membership, ...style } });
    },
    async boost() {
      const { membership, paused } = get();
      if (membership.plan !== 'sensei') {
        throw new AppError('plan_required');
      }
      if (paused) {
        throw new AppError('profile_paused');
      }
      if (nextBoost(membership)) {
        throw new AppError('boost_used');
      }
      set({
        membership: {
          ...membership,
          boostedUntil: later(24),
          nextBoostAt: later(24 * 7),
        },
      });
    },

    async discover(category, exclude) {
      return candidates()
        .filter(
          (demo) =>
            !exclude.includes(demo.id) &&
            (category === null || inCategory(demo, category)),
        )
        .map(toPerson)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12);
    },
    async explore() {
      const all = candidates();
      return Object.fromEntries(
        CATEGORIES.map(({ id }) => [
          id,
          all.filter((demo) => inCategory(demo, id)).length,
        ]),
      );
    },
    async person(id) {
      const { profile } = get();
      return profile && id === profile.id
        ? selfAsPerson(profile)
        : toPerson(find(id));
    },
    async swipe(id, kind) {
      const demo = find(id);
      const { swipes, matches } = get();
      const previous = swipes.find((swipe) => swipe.id === id);
      if (previous && previous.kind !== 'pass') {
        return { matchId: null };
      }
      const isMatch = kind !== 'pass' && demo.likesYouBack;
      set({
        swipes: [
          ...swipes.filter((swipe) => swipe.id !== id),
          { id, kind, at: now() },
        ],
        matches: isMatch
          ? [...matches, { profileId: id, matchedAt: now() }]
          : matches,
      });
      if (isMatch) {
        changeThread(id, () => [
          {
            id: newId(),
            from: 'demo',
            text: `Oi! Aqui é ${demo.name} 🌸 (perfil fictício, conversa simulada)`,
            sentAt: now(),
          },
        ]);
        notice('match', id, `${demo.name} também curtiu você`);
      }
      return { matchId: isMatch ? id : null };
    },
    async undo() {
      const { swipes, matches } = get();
      const last = swipes.at(-1);
      if (!last || matches.some((match) => match.profileId === last.id)) {
        throw new AppError('nothing_to_undo');
      }
      set({ swipes: swipes.slice(0, -1) });
      return last.id;
    },
    async resetPasses() {
      const { swipes } = get();
      const kept = swipes.filter((swipe) => swipe.kind !== 'pass');
      set({ swipes: kept });
      return swipes.length - kept.length;
    },
    async likes() {
      const { swipes, matches, blocked } = get();
      const matched = new Set(matches.map((match) => match.profileId));
      const swiped = new Set(swipes.map((swipe) => swipe.id));
      return {
        received: DEMO_PROFILES.filter(
          (demo) =>
            demo.likesYouBack &&
            !swiped.has(demo.id) &&
            !blocked.includes(demo.id),
        )
          .slice(0, 4)
          .map((demo) => ({
            person: toPerson(demo),
            kind: 'like' as const,
            at: now(),
          })),
        sent: swipes
          .filter(
            (swipe) =>
              swipe.kind !== 'pass' &&
              !matched.has(swipe.id) &&
              !blocked.includes(swipe.id),
          )
          .reverse()
          .map(({ id, kind, at }) => ({
            person: toPerson(find(id)),
            kind,
            at,
          })),
      };
    },

    async connections() {
      const { matches, messages, reads } = get();
      return [...matches].reverse().flatMap((match) => {
        const demo = demoProfileById(match.profileId);
        if (!demo) {
          return [];
        }
        const thread = messages[demo.id] ?? [];
        const last = thread.at(-1);
        return [
          {
            matchId: demo.id,
            matchedAt: match.matchedAt,
            person: toPerson(demo),
            last: last
              ? {
                  text: last.deleted
                    ? 'Mensagem apagada'
                    : last.text || 'Imagem',
                  mine: last.from === 'me',
                  at: last.sentAt,
                }
              : null,
            unread: thread.filter(
              (message) =>
                message.from === 'demo' &&
                message.sentAt > (reads[demo.id] ?? ''),
            ).length,
          },
        ];
      });
    },
    unmatch: async (matchId) => removeConnection(matchId),
    async messages(matchId, before) {
      requireMatch(matchId);
      const thread = (get().messages[matchId] ?? []).filter(
        (message) => !before || message.sentAt < before,
      );
      return {
        messages: thread.slice(-40).map((message) => ({
          id: message.id,
          mine: message.from === 'me',
          text: message.text,
          image: message.image ? { uri: message.image } : null,
          replyTo: message.replyTo ?? null,
          at: message.sentAt,
          deleted: message.deleted ?? false,
          reactions: message.reaction
            ? [{ emoji: message.reaction, mine: true }]
            : [],
        })),
        readAt: null,
      };
    },
    async send(matchId, message) {
      requireMatch(matchId);
      if ((get().messages[matchId] ?? []).some((m) => m.id === message.id)) {
        return;
      }
      changeThread(matchId, (thread) => [
        ...thread,
        {
          id: message.id,
          from: 'me',
          text: message.text.trim(),
          sentAt: now(),
          image: message.imageUri,
          replyTo: message.replyTo,
        },
      ]);
      typingListeners.get(matchId)?.();
      setTimeout(() => {
        if (!get().matches.some((match) => match.profileId === matchId)) {
          return;
        }
        changeThread(matchId, (thread) => [
          ...thread,
          {
            id: newId(),
            from: 'demo',
            text: demoReplyFor(
              matchId,
              thread.filter((item) => item.from === 'demo').length,
            ),
            sentAt: now(),
          },
        ]);
        notice('message', matchId, `${find(matchId).name} enviou uma mensagem`);
      }, REPLY_MS);
    },
    async deleteMessage(id) {
      changeThread(threadOf(id), (thread) =>
        thread.map((message) =>
          message.id === id
            ? { ...message, text: '', image: undefined, deleted: true }
            : message,
        ),
      );
    },
    async react(id, emoji) {
      changeThread(threadOf(id), (thread) =>
        thread.map((message) =>
          message.id === id ? { ...message, reaction: emoji } : message,
        ),
      );
    },
    async markRead(matchId) {
      const { reads, notices } = get();
      set({
        reads: { ...reads, [matchId]: now() },
        notices: notices.map((item) =>
          item.profileId === matchId ? { ...item, read: true } : item,
        ),
      });
    },
    watchInbox: (onChange) => useDemoStore.subscribe(onChange),
    watchMatch(matchId, { onChange, onTyping }) {
      typingListeners.set(matchId, onTyping);
      const stop = useDemoStore.subscribe((state, previous) => {
        if (state.messages !== previous.messages) {
          onChange();
        }
      });
      return {
        typing: () => {},
        read: () => {},
        stop() {
          typingListeners.delete(matchId);
          stop();
        },
      };
    },

    async block(id) {
      find(id);
      removeConnection(id);
      set({ blocked: [...get().blocked.filter((item) => item !== id), id] });
    },
    async unblock(id) {
      set({ blocked: get().blocked.filter((item) => item !== id) });
    },
    blocked: async () =>
      get().blocked.map((id) => ({ id, name: find(id).name })),
    report: () =>
      Promise.reject<never>(
        new AppError(
          'forbidden',
          'Este perfil é fictício e a demonstração não tem equipe de moderação. Você ainda pode bloquear.',
        ),
      ),

    async notices() {
      return get().notices.map((item) => ({
        id: item.id,
        type: item.type,
        text: item.text,
        matchId: item.profileId,
        photo: demoPhotosById(item.profileId)[0] ?? null,
        at: item.at,
        read: item.read,
      }));
    },
    async readNotices() {
      set({ notices: get().notices.map((item) => ({ ...item, read: true })) });
    },

    adminOverview: unsupported,
    adminQueue: unsupported,
    adminSetStatus: unsupported,
    adminResolve: unsupported,
    adminReviewPhoto: unsupported,
  };
}
