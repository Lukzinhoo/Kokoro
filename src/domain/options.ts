import {
  INTEREST_LABELS,
  INTENTION_LABELS,
} from './profile';

export const GENDER_LABELS: Record<string, string> = {
  woman: 'Mulher',
  man: 'Homem',
  nonbinary: 'Não binário',
  other: 'Outro',
};

export const LANGUAGES = [
  'Português',
  'Inglês',
  'Espanhol',
  'Japonês',
  'Coreano',
  'Francês',
  'Italiano',
  'Alemão',
  'Libras',
];

export const HIDEABLE_LABELS: Record<string, string> = {
  age: 'Idade',
  gender: 'Gênero',
  orientation: 'Orientação',
  city: 'Cidade',
  distance: 'Distância',
  job: 'Profissão',
  education: 'Formação',
  languages: 'Idiomas',
  lifestyle: 'Estilo de vida',
};

export const ARCHETYPES: Record<string, [label: string, about: string]> = {
  protagonist: ['Protagonista', 'Coração enorme e nunca desiste'],
  tsundere: ['Tsundere', 'Finge que não liga, mas liga muito'],
  kuudere: ['Kuudere', 'Calma por fora, carinho por dentro'],
  dandere: ['Dandere', 'Timidez só até pegar intimidade'],
  deredere: ['Deredere', 'Demonstra amor sem medo'],
  genki: ['Genki', 'Energia no máximo o dia todo'],
  rival: ['Rival', 'Adora um bom desafio'],
  senpai: ['Senpai', 'Já viu de tudo e sempre indica'],
  comic: ['Alívio cômico', 'A piada vem antes de tudo'],
};

export const ARCHETYPE_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(ARCHETYPES).map(([id, [label]]) => [id, label]),
);

export const ARCHETYPE_OPTIONS = Object.entries(ARCHETYPES).map(
  ([id, [label]]) => ({ id, label }),
);

export const WATCH_LABELS: Record<string, string> = {
  sub: 'Legendado',
  dub: 'Dublado',
  both: 'Tanto faz',
};

export type CategoryGroup = 'universe' | 'goal' | 'interest';

export const CATEGORY_GROUPS: { id: CategoryGroup; title: string }[] = [
  { id: 'universe', title: 'Escolha seu universo' },
  { id: 'goal', title: 'Pelo que você procura' },
  { id: 'interest', title: 'Além dos animes' },
];

/** Categorias de Explorar; no servidor, valem as de `private.in_category`. */
export const CATEGORIES: {
  id: string;
  group: CategoryGroup;
  label: string;
  /** Um kanji do tema, só de enfeite. */
  kanji: string;
  colors: readonly [string, string];
  /** Quem marcou algum anime que eu também marquei. */
  sameAnime?: boolean;
  genres?: string[];
  interests?: string[];
  intentions?: string[];
}[] = [
  { id: 'same_anime', group: 'universe', label: 'Mesmos animes que você', kanji: '絆', colors: ['#E0336F', '#6B2FB3'], sameAnime: true },
  { id: 'battle', group: 'universe', label: 'Ação e shounen', kanji: '戦', colors: ['#C2410C', '#5B1A1A'], genres: ['action', 'adventure', 'shounen'] },
  { id: 'love', group: 'universe', label: 'Romance e shoujo', kanji: '恋', colors: ['#C2307A', '#5E1B52'], genres: ['romance', 'shoujo', 'josei'] },
  { id: 'isekai', group: 'universe', label: 'Isekai e fantasia', kanji: '異', colors: ['#1C7A6B', '#123A4A'], genres: ['isekai', 'fantasy', 'supernatural'] },
  { id: 'daily', group: 'universe', label: 'Comédia e slice of life', kanji: '笑', colors: ['#A5630B', '#5A2E12'], genres: ['comedy', 'slice_of_life'] },
  { id: 'dark', group: 'universe', label: 'Mistério, terror e seinen', kanji: '闇', colors: ['#4B2A7B', '#17122B'], genres: ['mystery', 'horror', 'psychological', 'seinen'] },
  { id: 'mecha', group: 'universe', label: 'Mecha e sci-fi', kanji: '機', colors: ['#1B6FA8', '#173A66'], genres: ['mecha', 'sci_fi'] },
  { id: 'cosplay', group: 'universe', label: 'Cosplay', kanji: '装', colors: ['#8A33C4', '#43206E'], interests: ['cosplay'] },
  { id: 'manga', group: 'universe', label: 'Mangá e desenho', kanji: '描', colors: ['#4A5160', '#20242E'], interests: ['manga', 'drawing'] },
  { id: 'games', group: 'universe', label: 'Games e RPG', kanji: '遊', colors: ['#3F51C7', '#1E2660'], interests: ['games', 'rpg'] },
  { id: 'japan', group: 'universe', label: 'Cultura japonesa', kanji: '和', colors: ['#B3261E', '#4F1D22'], interests: ['japan'] },
  { id: 'serious', group: 'goal', label: 'Relacionamento sério', kanji: '愛', colors: ['#D6245F', '#7A1D4E'], intentions: ['serious'] },
  { id: 'friendship', group: 'goal', label: 'Novas amizades', kanji: '友', colors: ['#B4540A', '#6E2F12'], intentions: ['friendship'] },
  { id: 'meet', group: 'goal', label: 'Conhecer pessoas', kanji: '縁', colors: ['#8A33C4', '#43206E'], intentions: ['discovering', 'casual'] },
  { id: 'music', group: 'interest', label: 'Música', kanji: '音', colors: ['#A0287D', '#4E1A5C'], interests: ['music', 'instruments', 'kpop'] },
  { id: 'movies', group: 'interest', label: 'Filmes e séries', kanji: '映', colors: ['#A63A2A', '#4F1D22'], interests: ['movies'] },
  { id: 'food', group: 'interest', label: 'Gastronomia', kanji: '食', colors: ['#A5630B', '#5A2E12'], interests: ['food'] },
  { id: 'travel', group: 'interest', label: 'Viagens', kanji: '旅', colors: ['#1B6FA8', '#173A66'], interests: ['travel'] },
  { id: 'sports', group: 'interest', label: 'Esportes', kanji: '力', colors: ['#1C7A4D', '#124032'], interests: ['sports', 'gym'] },
  { id: 'technology', group: 'interest', label: 'Tecnologia', kanji: '技', colors: ['#3949AB', '#1E2660'], interests: ['technology'] },
];

export const REPORT_REASONS: { id: string; label: string }[] = [
  { id: 'fake', label: 'Perfil falso ou fotos de outra pessoa' },
  { id: 'harassment', label: 'Assédio, ofensa ou ameaça' },
  { id: 'scam', label: 'Golpe ou pedido de dinheiro' },
  { id: 'underage', label: 'Parece ter menos de 18 anos' },
  { id: 'inappropriate', label: 'Conteúdo impróprio' },
  { id: 'spam', label: 'Spam ou propaganda' },
  { id: 'other', label: 'Outro motivo' },
];

export const INTEREST_OPTIONS = Object.entries(INTEREST_LABELS)
  .filter(([id]) => id !== 'other')
  .map(([id, label]) => ({ id, label }));

export const INTENTION_OPTIONS = Object.entries(INTENTION_LABELS).map(
  ([id, label]) => ({ id, label }),
);

export const REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🌸'];
