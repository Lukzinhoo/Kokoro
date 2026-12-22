import type { Anime } from '../features/onboarding/services/anilist';

export type Gender = 'woman' | 'man' | 'nonbinary' | 'other';
export type SwipeKind = 'like' | 'pass' | 'super';
export type ShowMe = 'men' | 'women' | 'everyone';

/** Campos que a pessoa pode esconder dos outros. */
export type HideableField =
  | 'age'
  | 'gender'
  | 'orientation'
  | 'city'
  | 'distance'
  | 'job'
  | 'education'
  | 'languages'
  | 'lifestyle';

export type PlanId = 'free' | 'senpai' | 'sensei';

/** Visual que os planos liberam. Ids em src/domain/plans.ts. */
export interface ProfileStyle {
  frame: string;
  theme: string;
  showBadge: boolean;
}

export interface Membership extends ProfileStyle {
  plan: PlanId;
  boostedUntil: string | null;
  nextBoostAt: string | null;
  /** Dá para experimentar os planos sem pagar. */
  trialOpen: boolean;
}

export const NO_MEMBERSHIP: Membership = {
  plan: 'free',
  frame: '',
  theme: '',
  showBadge: true,
  boostedUntil: null,
  nextBoostAt: null,
  trialOpen: true,
};

export interface Photo {
  /** Identificador estável: caminho no servidor ou id local. */
  key: string;
  source: number | { uri: string; cacheKey?: string };
}

/** O que uma pessoa vê de outra. Campos ocultos chegam vazios. */
export interface Person {
  id: string;
  name: string;
  age: number | null;
  gender: string | null;
  orientation: string | null;
  city: string | null;
  distanceKm: number | null;
  bio: string;
  intention: string;
  job: string | null;
  education: string | null;
  languages: string[];
  exercise: string;
  drinking: string;
  smoking: string;
  pets: string[];
  interests: string[];
  genres: string[];
  animes: string[];
  archetype: string;
  watchMode: string;
  favoriteCharacter: string;
  /** Vazios quando a pessoa não tem plano ativo. */
  frame: string;
  theme: string;
  badge: boolean;
  /** Em destaque agora: aparece antes, com aviso no cartão. */
  boosted: boolean;
  photos: Photo[];
  score: number;
  superLikedYou: boolean;
  /** Perfil fictício da demonstração local; nunca vem do servidor. */
  fictional: boolean;
}

export interface MyProfile {
  id: string;
  firstName: string;
  birthDate: string;
  gender: string;
  orientation: string;
  intention: string;
  bio: string;
  job: string;
  education: string;
  city: string;
  languages: string[];
  interests: string[];
  genres: string[];
  animes: Anime[];
  archetype: string;
  watchMode: string;
  favoriteCharacter: string;
  exercise: string;
  drinking: string;
  smoking: string;
  pets: string[];
  hiddenFields: HideableField[];
  photos: Photo[];
}

export interface Settings {
  showMe: ShowMe;
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
  intentions: string[];
  interests: string[];
  /** Filtros dos planos; sem plano ativo não valem. */
  archetypes: string[];
  watchMode: string;
  readReceipts: boolean;
  notify: Record<NotificationType, boolean>;
}

export const DEFAULT_SETTINGS: Settings = {
  showMe: 'everyone',
  minAge: 18,
  maxAge: 60,
  maxDistanceKm: 100,
  intentions: [],
  interests: [],
  archetypes: [],
  watchMode: '',
  readReceipts: true,
  notify: {
    like: true,
    super: true,
    match: true,
    message: true,
    account: true,
  },
};

export interface Account {
  profile: MyProfile | null;
  /** Tem o mínimo para aparecer em Descobrir (dados e 2 fotos). */
  complete: boolean;
  paused: boolean;
  suspended: boolean;
  settings: Settings;
  membership: Membership;
  locationUpdatedAt: string | null;
  staff: boolean;
}

export interface Reaction {
  emoji: string;
  mine: boolean;
}

export interface Message {
  id: string;
  mine: boolean;
  text: string;
  image: Photo['source'] | null;
  replyTo: string | null;
  at: string;
  deleted: boolean;
  reactions: Reaction[];
  /** Só nas minhas mensagens que ainda não chegaram ao servidor. */
  pending?: 'sending' | 'failed';
}

export interface Connection {
  matchId: string;
  matchedAt: string;
  person: Person;
  last: { text: string; mine: boolean; at: string } | null;
  unread: number;
}

export interface LikeItem {
  person: Person;
  kind: SwipeKind;
  at: string;
}

export type NotificationType =
  | 'like'
  | 'super'
  | 'match'
  | 'message'
  | 'account';

export interface Notice {
  id: string;
  type: NotificationType;
  text: string;
  matchId: string | null;
  photo: Photo['source'] | null;
  at: string;
  read: boolean;
}

export interface OutgoingMessage {
  /** Gerado no aparelho: reenviar com o mesmo id não duplica. */
  id: string;
  text: string;
  imageUri?: string;
  replyTo?: string;
}

export interface MatchChannel {
  typing(): void;
  /** Conta à outra pessoa que li agora (só com a confirmação ligada). */
  read(): void;
  stop(): void;
}

export interface AdminQueue {
  reports: {
    id: string;
    reason: string;
    details: string;
    excerpt: string | null;
    at: string;
    reported: string;
    name: string;
    status: string;
    total: number;
    photos: Photo[];
  }[];
  photos: { id: string; user: string; name: string; photo: Photo }[];
  restricted: { id: string; name: string; status: string }[];
  audit: {
    action: string;
    subject: string | null;
    details: Record<string, string>;
    at: string;
  }[];
}

export interface KokoroApi {
  /** `demo`: tudo neste aparelho, com perfis fictícios. `live`: servidor. */
  readonly mode: 'demo' | 'live';

  /** Avisa a sessão atual e cada mudança (e-mail, ou null se saiu). */
  watchSession(listener: (email: string | null) => void): () => void;
  signUp(email: string, password: string): Promise<void>;
  confirmSignUp(email: string, code: string): Promise<void>;
  resendCode(email: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  /** Conclui um link recebido por e-mail e inicia a sessão. */
  openLink(code: string): Promise<void>;
  /** Define a senha de quem acabou de abrir o link de recuperação. */
  setPassword(password: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(email: string, code: string, password: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  signOut(scope: 'local' | 'others'): Promise<void>;
  deleteAccount(password: string): Promise<void>;
  exportData(): Promise<unknown>;

  account(): Promise<Account>;
  acceptTerms(): Promise<void>;
  saveProfile(
    patch: Partial<Omit<MyProfile, 'id' | 'photos'>> & { showMe?: ShowMe },
  ): Promise<void>;
  /** Define as fotos e a ordem; as que têm `uri` local são enviadas. */
  savePhotos(photos: Photo[]): Promise<void>;
  saveSettings(patch: Partial<Settings>): Promise<void>;
  setPaused(paused: boolean): Promise<void>;
  setLocation(latitude: number, longitude: number): Promise<void>;
  clearLocation(): Promise<void>;

  /** Troca de plano sem cobrança (fase de testes). */
  choosePlan(plan: PlanId): Promise<void>;
  saveStyle(style: ProfileStyle): Promise<void>;
  /** Destaca meu perfil por 24 horas, uma vez por semana. */
  boost(): Promise<void>;

  discover(category: string | null, exclude: string[]): Promise<Person[]>;
  explore(): Promise<Record<string, number>>;
  person(id: string): Promise<Person>;
  swipe(id: string, kind: SwipeKind): Promise<{ matchId: string | null }>;
  /** Desfaz a última escolha e devolve o id de quem voltou. */
  undo(): Promise<string>;
  resetPasses(): Promise<number>;
  likes(): Promise<{ received: LikeItem[]; sent: LikeItem[] }>;

  connections(): Promise<Connection[]>;
  unmatch(matchId: string): Promise<void>;
  messages(
    matchId: string,
    before?: string,
  ): Promise<{ messages: Message[]; readAt: string | null }>;
  send(matchId: string, message: OutgoingMessage): Promise<void>;
  deleteMessage(id: string): Promise<void>;
  react(id: string, emoji: string | null): Promise<void>;
  markRead(matchId: string): Promise<void>;
  /** Algo mudou em conversas, matches, curtidas ou avisos. */
  watchInbox(onChange: () => void): () => void;
  watchMatch(
    matchId: string,
    handlers: { onChange: () => void; onTyping: () => void },
  ): MatchChannel;

  block(id: string): Promise<void>;
  unblock(id: string): Promise<void>;
  blocked(): Promise<{ id: string; name: string }[]>;
  report(input: {
    id: string;
    reason: string;
    details: string;
    messageId?: string;
  }): Promise<void>;

  notices(): Promise<Notice[]>;
  readNotices(): Promise<void>;

  adminOverview(): Promise<Record<string, number>>;
  adminQueue(): Promise<AdminQueue>;
  adminSetStatus(id: string, status: string, note: string): Promise<void>;
  adminResolve(id: string, actioned: boolean, note: string): Promise<void>;
  adminReviewPhoto(id: string, approve: boolean): Promise<void>;
}
