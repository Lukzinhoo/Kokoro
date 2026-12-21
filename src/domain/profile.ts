import type { Anime } from '../features/onboarding/services/anilist';
import type { ConnectionPreferences } from '../features/onboarding/steps/ConnectionBuilderStep';
import type { ProfileBasics } from '../features/onboarding/steps/ProfileBuilderStep';
import type { UniversePreferences } from '../features/onboarding/steps/UniverseBuilderStep';
import type { LocalProfilePhoto } from '../services/photoService';

/**
 * Perfil completo criado no cadastro (Fase 1: salvo apenas no aparelho).
 * Reaproveita os tipos de cada etapa do onboarding para não duplicar regras.
 */
export interface UserProfile
  extends ProfileBasics,
    ConnectionPreferences,
    Omit<UniversePreferences, 'favoriteAnimes'> {
  /** Animes favoritos escolhidos na busca da AniList. */
  favoriteAnimes: Anime[];
  /** Fotos do perfil; a primeira é a principal. */
  photos: LocalProfilePhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface DemoProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  bio: string;
  intention: string;
  interests: string[];
  favoriteGenres: string[];
  favoriteAnimes: string[];
  /** Na demonstração, define de forma determinística se curtir gera match. */
  likesYouBack: boolean;
  gradient: readonly [string, string];
  symbol: string;
}

export const INTEREST_LABELS: Record<string, string> = {
  anime: 'Animes',
  manga: 'Mangás',
  games: 'Games',
  cosplay: 'Cosplay',
  drawing: 'Desenho',
  music: 'Música',
  japan: 'Cultura japonesa',
  movies: 'Filmes e séries',
  reading: 'Leitura',
  travel: 'Viagens',
  food: 'Gastronomia',
  animals: 'Animais',
  technology: 'Tecnologia',
  gym: 'Academia',
  photography: 'Fotografia',
  rpg: 'RPG',
  kpop: 'K-pop',
  instruments: 'Instrumentos musicais',
  sports: 'Esportes',
  other: 'Outros',
};

export const GENRE_LABELS: Record<string, string> = {
  action: 'Ação',
  adventure: 'Aventura',
  romance: 'Romance',
  comedy: 'Comédia',
  fantasy: 'Fantasia',
  isekai: 'Isekai',
  drama: 'Drama',
  horror: 'Terror',
  mystery: 'Mistério',
  psychological: 'Psicológico',
  sci_fi: 'Ficção científica',
  slice_of_life: 'Slice of Life',
  mecha: 'Mecha',
  sports: 'Esportes',
  music: 'Musical',
  supernatural: 'Sobrenatural',
  shounen: 'Shounen',
  shoujo: 'Shoujo',
  seinen: 'Seinen',
  josei: 'Josei',
};

export const INTENTION_LABELS: Record<string, string> = {
  serious: 'Relacionamento sério',
  casual: 'Algo casual',
  friendship: 'Amizade',
  discovering: 'Descobrindo',
};

export const SEARCH_LABELS: Record<string, string> = {
  men: 'Homens',
  women: 'Mulheres',
  everyone: 'Todos',
};

export const ORIENTATION_LABELS: Record<string, string> = {
  heterosexual: 'Heterossexual',
  homosexual: 'Homossexual',
  bisexual: 'Bissexual',
  other: 'Outros',
};

export const LIFESTYLE_LABELS: Record<string, string> = {
  daily: 'Todos os dias',
  frequently: 'Frequentemente',
  sometimes: 'Às vezes',
  socially: 'Socialmente',
  occasionally: 'Ocasionalmente',
  never: 'Nunca',
  quitting: 'Tentando parar',
  dog: 'Cachorro',
  cat: 'Gato',
  other: 'Outros animais',
  none: 'Não tenho',
  want: 'Gostaria de ter',
};

export function labelOf(
  labels: Record<string, string>,
  value: string,
): string {
  return labels[value] ?? value;
}

/** Idade a partir da data de nascimento no formato ISO (AAAA-MM-DD). */
export function ageFromBirthDate(
  birthDate: string,
  today: Date = new Date(),
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}
