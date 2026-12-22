import type { DemoProfile, UserProfile } from './profile';

export interface Compatibility {
  /** Pontuação de 0 a 100 para exibição. */
  score: number;
  sharedAnimes: string[];
  sharedGenres: string[];
  sharedInterests: string[];
}

function normalizeTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function sharedValues(mine: string[], theirs: string[]): string[] {
  const mineSet = new Set(mine);
  return theirs.filter((value) => mineSet.has(value));
}

/**
 * Compatibilidade da demonstração: animes em comum pesam mais, depois
 * gêneros e interesses. Sem nada em comum, mantém uma base mínima para
 * o card não exibir 0% (é uma demonstração, não um algoritmo real).
 */
export function compatibilityWith(
  profile: Pick<
    UserProfile,
    'favoriteAnimes' | 'favoriteGenres' | 'interests'
  >,
  demo: DemoProfile,
): Compatibility {
  const myTitles = new Map(
    profile.favoriteAnimes.map((anime) => [
      normalizeTitle(anime.title),
      anime.title,
    ]),
  );

  const sharedAnimes = demo.favoriteAnimes
    .filter((title) => myTitles.has(normalizeTitle(title)))
    .map((title) => myTitles.get(normalizeTitle(title)) ?? title);

  const sharedGenres = sharedValues(
    profile.favoriteGenres,
    demo.favoriteGenres,
  );
  const sharedInterests = sharedValues(
    profile.interests,
    demo.interests,
  );

  const raw =
    45 +
    sharedAnimes.length * 14 +
    sharedGenres.length * 7 +
    sharedInterests.length * 5;

  return {
    score: Math.min(98, raw),
    sharedAnimes,
    sharedGenres,
    sharedInterests,
  };
}

/** O que duas pessoas têm em comum, já com os nomes de exibição. */
export function sharedBetween(
  me: { animes: { title: string }[]; genres: string[]; interests: string[] },
  other: { animes: string[]; genres: string[]; interests: string[] },
): { animes: string[]; genres: string[]; interests: string[] } {
  const titles = new Set(me.animes.map((a) => normalizeTitle(a.title)));
  return {
    animes: other.animes.filter((title) =>
      titles.has(normalizeTitle(title)),
    ),
    genres: sharedValues(me.genres, other.genres),
    interests: sharedValues(me.interests, other.interests),
  };
}

/** Ordena os perfis de demonstração do mais compatível para o menos. */
export function sortByCompatibility(
  profile: Pick<
    UserProfile,
    'favoriteAnimes' | 'favoriteGenres' | 'interests'
  >,
  demos: DemoProfile[],
): { demo: DemoProfile; compatibility: Compatibility }[] {
  return demos
    .map((demo) => ({
      demo,
      compatibility: compatibilityWith(profile, demo),
    }))
    .sort((a, b) => b.compatibility.score - a.compatibility.score);
}

const DEMO_REPLIES: Record<string, string[]> = {
  default: [
    'Oi! Que bom te ver por aqui 🌸 (resposta simulada da demonstração)',
    'Me conta: qual anime você está assistindo agora?',
    'Eu maratonei um episódio atrás do outro ontem 😅',
    'A gente podia trocar recomendações, o que acha?',
    'Essa conversa é simulada, mas a companhia é boa, né?',
  ],
};

/**
 * Resposta simulada determinística do chat de demonstração: avança pelo
 * roteiro conforme o número de respostas já enviadas naquele match.
 */
export function demoReplyFor(
  profileId: string,
  repliesAlreadySent: number,
): string {
  const script = DEMO_REPLIES[profileId] ?? DEMO_REPLIES.default;
  return script[Math.min(repliesAlreadySent, script.length - 1)];
}
