import type { Membership, PlanId } from '../data/types';

export interface Plan {
  id: PlanId;
  name: string;
  kanji: string;
  about: string;
  benefits: string[];
}

/** Preço ainda não definido: nada aqui cobra. */
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Otaku',
    kanji: '無料',
    about: 'Grátis, com tudo para conhecer gente.',
    benefits: [
      'Curtidas, supercurtidas e conversas sem limite',
      'Ver quem curtiu você e desfazer a última escolha',
      'Explorar, ficha de personagem, rank e missões',
    ],
  },
  {
    id: 'senpai',
    name: 'Senpai',
    kanji: '先輩',
    about: 'Seu perfil com a sua cara.',
    benefits: [
      'Tudo do plano Otaku',
      'Molduras para a foto e o cartão',
      'Temas para a página do perfil',
      'Filtro por arquétipo e por legendado ou dublado',
    ],
  },
  {
    id: 'sensei',
    name: 'Sensei',
    kanji: '先生',
    about: 'Para aparecer mais.',
    benefits: [
      'Tudo do plano Senpai',
      'Destaque do perfil por 24 horas, uma vez por semana',
      'Emblema Sensei ao lado do nome',
    ],
  },
];

export const planOf = (id: PlanId): Plan =>
  PLANS.find((plan) => plan.id === id) ?? PLANS[0];

type Gradient = readonly [string, string, ...string[]];

/** Cores da moldura em volta da foto e do cartão. */
export const FRAMES: Record<string, { label: string; colors: Gradient }> = {
  sakura: { label: 'Sakura', colors: ['#FFC2DA', '#FF6FA3', '#FFE3EE'] },
  neon: { label: 'Neon', colors: ['#00E5FF', '#A64BFF', '#FF2E93'] },
  chama: { label: 'Chama', colors: ['#FFD24A', '#FF7A1A', '#D6245F'] },
  oceano: { label: 'Oceano', colors: ['#7CF0E0', '#2B8CFF', '#1B3FA8'] },
  ouro: { label: 'Ouro', colors: ['#FFF0B0', '#D9A520', '#FFE27A'] },
  galaxia: { label: 'Galáxia', colors: ['#5B3FD6', '#C05BFF', '#2AA8FF'] },
};

/** Fundo da página do perfil: sempre escuro, com texto branco. */
export const PROFILE_THEMES: Record<
  string,
  { label: string; kanji: string; colors: Gradient }
> = {
  noite: {
    label: 'Noite de festival',
    kanji: '祭',
    colors: ['#7A1E4B', '#2B1140'],
  },
  floresta: {
    label: 'Floresta encantada',
    kanji: '森',
    colors: ['#14573F', '#0B2A2C'],
  },
  mar: { label: 'Mar aberto', kanji: '海', colors: ['#164E86', '#0C1F45'] },
  cidade: {
    label: 'Cidade futurista',
    kanji: '街',
    colors: ['#4A249C', '#171035'],
  },
  outono: {
    label: 'Outono em Quioto',
    kanji: '秋',
    colors: ['#8A3512', '#35120F'],
  },
};

export function isBoosted(membership: Membership, now = Date.now()): boolean {
  return (
    membership.boostedUntil !== null &&
    Date.parse(membership.boostedUntil) > now
  );
}

/** Quando o próximo destaque libera; null se já pode usar. */
export function nextBoost(
  membership: Membership,
  now = Date.now(),
): Date | null {
  const at = membership.nextBoostAt && new Date(membership.nextBoostAt);
  return at && at.getTime() > now ? at : null;
}
