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

/** Categorias de Explorar; as regras ficam em `private.in_category`. */
export const CATEGORIES: {
  id: string;
  label: string;
  colors: readonly [string, string];
  interests?: string[];
  intentions?: string[];
}[] = [
  { id: 'serious', label: 'Relacionamento sério', colors: ['#D6245F', '#7A1D4E'], intentions: ['serious'] },
  { id: 'friendship', label: 'Novas amizades', colors: ['#B4540A', '#6E2F12'], intentions: ['friendship'] },
  { id: 'meet', label: 'Conhecer pessoas', colors: ['#8A33C4', '#43206E'], intentions: ['discovering', 'casual'] },
  { id: 'travel', label: 'Viagens', colors: ['#1B6FA8', '#173A66'], interests: ['travel'] },
  { id: 'music', label: 'Música', colors: ['#A0287D', '#4E1A5C'], interests: ['music', 'instruments', 'kpop'] },
  { id: 'technology', label: 'Tecnologia', colors: ['#3949AB', '#1E2660'], interests: ['technology'] },
  { id: 'movies', label: 'Filmes e séries', colors: ['#A63A2A', '#4F1D22'], interests: ['movies'] },
  { id: 'sports', label: 'Esportes', colors: ['#1C7A4D', '#124032'], interests: ['sports', 'gym'] },
  { id: 'games', label: 'Jogos', colors: ['#5B3FC4', '#2A1F66'], interests: ['games', 'rpg'] },
  { id: 'food', label: 'Gastronomia', colors: ['#A5630B', '#5A2E12'], interests: ['food'] },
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
