import type { SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { TERMS_VERSION } from '../domain/legal';
import { newId } from '../services/id';
import { AppError, toAppError } from './errors';
import {
  DEFAULT_SETTINGS,
  type Account,
  type AdminQueue,
  type HideableField,
  type KokoroApi,
  type Message,
  type MyProfile,
  type NotificationType,
  type Person,
  type Photo,
  type PlanId,
  type Reaction,
  type Settings,
} from './types';

const URL_TTL = 60 * 60;

interface CardRow {
  id: string;
  name: string;
  age: number | null;
  gender: string | null;
  orientation: string | null;
  city: string | null;
  distance_km: number | null;
  bio: string;
  intention: string;
  job: string | null;
  education: string | null;
  languages: string[];
  lifestyle: {
    exercise?: string;
    drinking?: string;
    smoking?: string;
    pets?: string[];
  };
  interests: string[];
  genres: string[];
  animes: { title: string }[];
  archetype: string;
  watch_mode: string;
  favorite_character: string;
  frame: string;
  theme: string;
  badge: boolean;
  boosted: boolean;
  photos: string[];
  score: number;
  super_liked_you?: boolean;
}

interface MessageRow {
  id: string;
  mine: boolean;
  body: string;
  image_path: string | null;
  reply_to: string | null;
  at: string;
  deleted: boolean;
  reactions: Reaction[];
}

/** Para onde o link do e-mail volta. No celular, vale o endereço padrão. */
function linkTo(kind: 'signup' | 'recovery'): string | undefined {
  return Platform.OS === 'web'
    ? `${window.location.origin}/confirm?kind=${kind}`
    : undefined;
}

export function createSupabaseApi(db: SupabaseClient): KokoroApi {
  // ── Chamadas ──

  async function rpc<T>(name: string, args?: object): Promise<T> {
    const { data, error, status } = await db.rpc(name, args);
    if (error) {
      throw toAppError({ ...error, message: error.message, status });
    }
    return data as T;
  }

  async function auth<T extends { error: unknown }>(
    call: Promise<T>,
  ): Promise<T> {
    const result = await call;
    if (result.error) {
      throw toAppError(result.error);
    }
    return result;
  }

  // ── Fotos: links assinados, reaproveitados até perto de vencer ──

  const signed = new Map<string, { uri: string; until: number }>();

  async function sign(
    bucket: 'photos' | 'chat',
    paths: string[],
  ): Promise<void> {
    const now = Date.now();
    const missing = [...new Set(paths)].filter(
      (path) => (signed.get(path)?.until ?? 0) < now,
    );
    if (missing.length === 0) {
      return;
    }
    const { data, error } = await db.storage
      .from(bucket)
      .createSignedUrls(missing, URL_TTL);
    if (error) {
      throw toAppError(error);
    }
    for (const item of data) {
      if (item.path && item.signedUrl) {
        signed.set(item.path, {
          uri: item.signedUrl,
          until: now + (URL_TTL - 300) * 1000,
        });
      }
    }
  }

  function toPhotos(paths: string[]): Photo[] {
    return paths.flatMap((path) => {
      const uri = signed.get(path)?.uri;
      return uri ? [{ key: path, source: { uri, cacheKey: path } }] : [];
    });
  }

  function toPerson(row: CardRow): Person {
    return {
      id: row.id,
      name: row.name,
      age: row.age,
      gender: row.gender,
      orientation: row.orientation,
      city: row.city,
      distanceKm: row.distance_km,
      bio: row.bio,
      intention: row.intention,
      job: row.job,
      education: row.education,
      languages: row.languages,
      exercise: row.lifestyle.exercise ?? '',
      drinking: row.lifestyle.drinking ?? '',
      smoking: row.lifestyle.smoking ?? '',
      pets: row.lifestyle.pets ?? [],
      interests: row.interests,
      genres: row.genres,
      animes: row.animes.map((anime) => anime.title),
      archetype: row.archetype,
      watchMode: row.watch_mode,
      favoriteCharacter: row.favorite_character,
      frame: row.frame,
      theme: row.theme,
      badge: row.badge,
      boosted: row.boosted,
      photos: toPhotos(row.photos),
      score: row.score,
      superLikedYou: row.super_liked_you ?? false,
      fictional: false,
    };
  }

  async function people(rows: CardRow[]): Promise<Person[]> {
    await sign('photos', rows.flatMap((row) => row.photos));
    return rows.map(toPerson);
  }

  async function person(id: string): Promise<Person> {
    return (await people([await rpc('get_profile', { target: id })]))[0];
  }

  async function upload(
    bucket: 'photos' | 'chat',
    path: string,
    uri: string,
  ): Promise<void> {
    const body = await (await fetch(uri)).arrayBuffer();
    const { error } = await db.storage
      .from(bucket)
      .upload(path, body, { contentType: 'image/jpeg' });
    if (error) {
      throw toAppError(error);
    }
  }

  async function userId(): Promise<string> {
    const { data } = await db.auth.getSession();
    if (!data.session) {
      throw new AppError('not_authenticated');
    }
    return data.session.user.id;
  }

  /** Confere a senha antes de ações que não podem ser desfeitas. */
  async function reauthenticate(password: string): Promise<void> {
    const { data } = await db.auth.getSession();
    const email = data.session?.user.email;
    if (!email) {
      throw new AppError('not_authenticated');
    }
    await auth(db.auth.signInWithPassword({ email, password }));
  }

  return {
    mode: 'live',

    watchSession(listener) {
      const { data } = db.auth.onAuthStateChange((_event, session) =>
        listener(session?.user.email ?? null),
      );
      return () => data.subscription.unsubscribe();
    },

    async signUp(email, password) {
      await auth(
        db.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: linkTo('signup') },
        }),
      );
    },
    async confirmSignUp(email, code) {
      await auth(db.auth.verifyOtp({ email, token: code, type: 'email' }));
    },
    async resendCode(email) {
      await auth(
        db.auth.resend({
          type: 'signup',
          email,
          options: { emailRedirectTo: linkTo('signup') },
        }),
      );
    },
    async signIn(email, password) {
      await auth(db.auth.signInWithPassword({ email, password }));
    },
    async requestPasswordReset(email) {
      await auth(
        db.auth.resetPasswordForEmail(email, {
          redirectTo: linkTo('recovery'),
        }),
      );
    },
    async openLink(code) {
      await auth(db.auth.exchangeCodeForSession(code));
    },
    async setPassword(password) {
      await auth(db.auth.updateUser({ password }));
      await auth(db.auth.signOut({ scope: 'others' }));
    },
    async resetPassword(email, code, password) {
      await auth(db.auth.verifyOtp({ email, token: code, type: 'recovery' }));
      await auth(db.auth.updateUser({ password }));
      await auth(db.auth.signOut({ scope: 'others' }));
    },
    async changePassword(current, next) {
      await reauthenticate(current);
      await auth(db.auth.updateUser({ password: next }));
      await auth(db.auth.signOut({ scope: 'others' }));
    },
    async signOut(scope) {
      signed.clear();
      await auth(db.auth.signOut({ scope }));
    },
    async deleteAccount(password) {
      await reauthenticate(password);
      const files =
        await rpc<Record<'photos' | 'chat', string[]>>('delete_account');
      // Só depois da conta: se ela falhar, as fotos continuam lá. O token
      // ainda vale por minutos, o bastante para limpar os arquivos.
      for (const bucket of ['photos', 'chat'] as const) {
        if (files[bucket].length > 0) {
          await db.storage.from(bucket).remove(files[bucket]);
        }
      }
      signed.clear();
      await db.auth.signOut({ scope: 'local' });
    },
    exportData: () => rpc('export_my_data'),

    async account(): Promise<Account> {
      const row = await rpc<{
        profile: Record<string, unknown> | null;
        photos: { path: string; moderation: string }[];
        settings: Record<string, unknown> | null;
        location: { updated_at: string } | null;
        staff: string | null;
        membership: {
          plan: PlanId;
          frame: string;
          theme: string;
          show_badge: boolean;
          boosted_until: string | null;
          next_boost_at: string | null;
          trial_open: boolean;
        };
      }>('my_account');
      await sign('photos', row.photos.map((photo) => photo.path));
      const p = row.profile as Record<string, never> | null;
      const s = row.settings as Record<string, never> | null;
      const profile: MyProfile | null = p && {
        id: p.id,
        firstName: p.first_name,
        birthDate: p.birth_date,
        gender: p.gender,
        orientation: p.orientation,
        intention: p.intention,
        bio: p.bio,
        job: p.job,
        education: p.education,
        city: p.city,
        languages: p.languages,
        interests: p.interests,
        genres: p.genres,
        animes: p.animes,
        archetype: p.archetype,
        watchMode: p.watch_mode,
        favoriteCharacter: p.favorite_character,
        exercise: p.exercise,
        drinking: p.drinking,
        smoking: p.smoking,
        pets: p.pets,
        hiddenFields: p.hidden_fields as HideableField[],
        photos: toPhotos(row.photos.map((photo) => photo.path)),
      };
      return {
        profile,
        complete: Boolean(p?.completed_at),
        paused: (p?.status as string | undefined) === 'paused',
        suspended: ['suspended', 'banned'].includes(p?.status ?? ''),
        settings: s
          ? {
              showMe: s.show_me,
              minAge: s.min_age,
              maxAge: s.max_age,
              maxDistanceKm: s.max_distance_km,
              intentions: s.intentions,
              interests: s.interests,
              archetypes: s.archetypes,
              watchMode: s.watch_mode,
              readReceipts: s.read_receipts,
              notify: s.notify as Settings['notify'],
            }
          : DEFAULT_SETTINGS,
        membership: {
          plan: row.membership.plan,
          frame: row.membership.frame,
          theme: row.membership.theme,
          showBadge: row.membership.show_badge,
          boostedUntil: row.membership.boosted_until,
          nextBoostAt: row.membership.next_boost_at,
          trialOpen: row.membership.trial_open,
        },
        locationUpdatedAt: row.location?.updated_at ?? null,
        staff: row.staff !== null,
      };
    },

    acceptTerms: () => rpc('accept_terms', { version: TERMS_VERSION }),
    saveProfile: ({
      firstName,
      birthDate,
      hiddenFields,
      showMe,
      watchMode,
      favoriteCharacter,
      ...rest
    }) =>
      rpc('save_profile', {
        data: {
          ...rest,
          ...(firstName !== undefined && { first_name: firstName }),
          ...(birthDate !== undefined && { birth_date: birthDate }),
          ...(hiddenFields !== undefined && { hidden_fields: hiddenFields }),
          ...(showMe !== undefined && { show_me: showMe }),
          ...(watchMode !== undefined && { watch_mode: watchMode }),
          ...(favoriteCharacter !== undefined && {
            favorite_character: favoriteCharacter,
          }),
        },
      }),
    async savePhotos(photos) {
      const id = await userId();
      const paths = await Promise.all(
        photos.map(async (photo) => {
          if (photo.key.startsWith(`${id}/`)) {
            return photo.key;
          }
          const path = `${id}/${newId()}.jpg`;
          await upload('photos', path, (photo.source as { uri: string }).uri);
          return path;
        }),
      );
      await rpc('set_photos', { paths });
      // Remove do Storage o que saiu do perfil.
      const stored = await db.storage.from('photos').list(id);
      const unused = (stored.data ?? [])
        .map((file) => `${id}/${file.name}`)
        .filter((path) => !paths.includes(path));
      if (unused.length > 0) {
        await db.storage.from('photos').remove(unused);
      }
    },
    saveSettings: (patch) =>
      rpc('save_settings', {
        data: {
          ...(patch.showMe !== undefined && { show_me: patch.showMe }),
          ...(patch.minAge !== undefined && { min_age: patch.minAge }),
          ...(patch.maxAge !== undefined && { max_age: patch.maxAge }),
          ...(patch.maxDistanceKm !== undefined && {
            max_distance_km: patch.maxDistanceKm,
          }),
          ...(patch.intentions && { intentions: patch.intentions }),
          ...(patch.interests && { interests: patch.interests }),
          ...(patch.archetypes && { archetypes: patch.archetypes }),
          ...(patch.watchMode !== undefined && {
            watch_mode: patch.watchMode,
          }),
          ...(patch.readReceipts !== undefined && {
            read_receipts: patch.readReceipts,
          }),
          ...(patch.notify && { notify: patch.notify }),
        },
      }),
    setPaused: (paused) => rpc('set_paused', { paused }),
    setLocation: (latitude, longitude) =>
      // Arredonda aqui também: a posição exata não sai do aparelho.
      rpc('set_location', {
        lat: Math.round(latitude * 100) / 100,
        lng: Math.round(longitude * 100) / 100,
      }),
    clearLocation: () => rpc('clear_location'),

    choosePlan: (plan) => rpc('choose_plan', { plan }),
    saveStyle: ({ frame, theme, showBadge }) =>
      rpc('save_style', { frame, theme, show_badge: showBadge }),
    boost: () => rpc('boost_profile'),

    discover: async (category, exclude) =>
      people(await rpc('discover', { category, exclude })),
    explore: () => rpc('explore'),
    person,
    async swipe(id, kind) {
      const row = await rpc<{ match_id: string | null }>('swipe', {
        target: id,
        kind,
      });
      return { matchId: row.match_id };
    },
    undo: () => rpc('undo_swipe'),
    resetPasses: () => rpc('reset_passes'),
    async likes() {
      type Row = { profile: CardRow; kind: 'like' | 'super'; at: string };
      const row = await rpc<{ received: Row[]; sent: Row[] }>('likes');
      await sign(
        'photos',
        [...row.received, ...row.sent].flatMap((x) => x.profile.photos),
      );
      const convert = (item: Row) => ({
        person: toPerson(item.profile),
        kind: item.kind,
        at: item.at,
      });
      return {
        received: row.received.map(convert),
        sent: row.sent.map(convert),
      };
    },

    async connections() {
      const rows = await rpc<
        {
          match_id: string;
          matched_at: string;
          profile: CardRow;
          last: {
            body: string;
            image: boolean;
            mine: boolean;
            deleted: boolean;
            at: string;
          } | null;
          unread: number;
        }[]
      >('connections');
      await sign('photos', rows.flatMap((row) => row.profile.photos));
      return rows.map((row) => ({
        matchId: row.match_id,
        matchedAt: row.matched_at,
        person: toPerson(row.profile),
        last: row.last && {
          text: row.last.deleted
            ? 'Mensagem apagada'
            : row.last.body || 'Imagem',
          mine: row.last.mine,
          at: row.last.at,
        },
        unread: row.unread,
      }));
    },
    unmatch: (matchId) => rpc('unmatch', { match: matchId }),
    async messages(matchId, before) {
      const row = await rpc<{
        messages: MessageRow[];
        read_at: string | null;
      }>('messages_page', { match: matchId, before: before ?? null });
      const images = row.messages.flatMap((m) => m.image_path ?? []);
      await sign('chat', images);
      return {
        messages: row.messages.map(
          (m): Message => ({
            id: m.id,
            mine: m.mine,
            text: m.body,
            image: m.image_path
              ? (toPhotos([m.image_path])[0]?.source ?? null)
              : null,
            replyTo: m.reply_to,
            at: m.at,
            deleted: m.deleted,
            reactions: m.reactions,
          }),
        ),
        readAt: row.read_at,
      };
    },
    async send(matchId, message) {
      let path: string | null = null;
      if (message.imageUri) {
        // O caminho usa o id da mensagem: reenviar não duplica o arquivo.
        path = `${matchId}/${await userId()}/${message.id}.jpg`;
        try {
          await upload('chat', path, message.imageUri);
        } catch (error) {
          if (!(await exists('chat', path))) {
            throw error;
          }
        }
      }
      await rpc('send_message', {
        id: message.id,
        match: matchId,
        body: message.text,
        image_path: path,
        reply_to: message.replyTo ?? null,
      });
    },
    async deleteMessage(id) {
      const image = await rpc<string | null>('delete_message', {
        message: id,
      });
      if (image) {
        await db.storage.from('chat').remove([image]);
      }
    },
    react: (id, emoji) => rpc('react', { message: id, emoji }),
    markRead: (matchId) => rpc('mark_read', { match: matchId }),

    watchInbox(onChange) {
      const channel = db
        .channel(`inbox:${newId()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'notifications' },
          onChange,
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages' },
          onChange,
        )
        .subscribe();
      return () => void db.removeChannel(channel);
    },
    watchMatch(matchId, { onChange, onTyping }) {
      let lastTyping = 0;
      const filter = `match_id=eq.${matchId}`;
      const changes = db
        .channel(`thread:${matchId}:${newId()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages', filter },
          onChange,
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'message_reactions', filter },
          onChange,
        )
        // Recarrega ao reconectar, para não perder nada da queda.
        .subscribe((status) => status === 'SUBSCRIBED' && onChange());
      const typing = db
        .channel(`match:${matchId}`, { config: { private: true } })
        .on('broadcast', { event: 'typing' }, onTyping)
        .on('broadcast', { event: 'read' }, onChange)
        .subscribe();
      return {
        typing() {
          if (Date.now() - lastTyping > 2000) {
            lastTyping = Date.now();
            void typing.send({
              type: 'broadcast',
              event: 'typing',
              payload: {},
            });
          }
        },
        read() {
          void typing.send({ type: 'broadcast', event: 'read', payload: {} });
        },
        stop() {
          void db.removeChannel(changes);
          void db.removeChannel(typing);
        },
      };
    },

    block: (id) => rpc('block_user', { target: id }),
    unblock: (id) => rpc('unblock_user', { target: id }),
    blocked: () => rpc('blocked_users'),
    report: ({ id, reason, details, messageId }) =>
      rpc('report_user', {
        target: id,
        reason,
        details,
        message: messageId ?? null,
      }),

    async notices() {
      const rows = await rpc<
        {
          id: string;
          type: NotificationType;
          text: string;
          match_id: string | null;
          photo: string | null;
          at: string;
          read: boolean;
        }[]
      >('my_notifications');
      await sign('photos', rows.flatMap((row) => row.photo ?? []));
      return rows.map((row) => ({
        id: row.id,
        type: row.type,
        text: row.text,
        matchId: row.match_id,
        photo: row.photo ? (toPhotos([row.photo])[0]?.source ?? null) : null,
        at: row.at,
        read: row.read,
      }));
    },
    readNotices: () => rpc('read_notifications'),

    adminOverview: () => rpc('admin_overview'),
    async adminQueue(): Promise<AdminQueue> {
      type Raw = Omit<AdminQueue, 'reports' | 'photos'> & {
        reports: (Omit<AdminQueue['reports'][number], 'photos'> & {
          photos: string[] | null;
        })[];
        photos: { id: string; user: string; name: string; path: string }[];
      };
      const raw = await rpc<Raw>('admin_queue');
      await sign('photos', [
        ...raw.reports.flatMap((report) => report.photos ?? []),
        ...raw.photos.map((photo) => photo.path),
      ]);
      return {
        ...raw,
        reports: raw.reports.map((report) => ({
          ...report,
          photos: toPhotos(report.photos ?? []),
        })),
        photos: raw.photos.flatMap(({ path, ...rest }) =>
          toPhotos([path]).map((photo) => ({ ...rest, photo })),
        ),
      };
    },
    adminSetStatus: (id, status, note) =>
      rpc('admin_set_status', { target: id, new_status: status, note }),
    adminResolve: (id, actioned, note) =>
      rpc('admin_resolve', { report: id, actioned, note }),
    adminReviewPhoto: (id, approve) =>
      rpc('admin_review_photo', { photo: id, approve }),
  };

  async function exists(bucket: 'chat', path: string): Promise<boolean> {
    const { data } = await db.storage.from(bucket).createSignedUrl(path, 60);
    return Boolean(data);
  }
}
