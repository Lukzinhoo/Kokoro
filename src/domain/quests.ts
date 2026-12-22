import type { MyProfile } from '../data/types';

/** Parte de "Editar perfil" que cada missão abre. */
export type EditPart =
  | 'fotos'
  | 'sobre'
  | 'ficha'
  | 'genero'
  | 'idiomas'
  | 'interesses'
  | 'animes';

export interface Quest {
  label: string;
  part: EditPart;
}

const RANKS = [
  { from: 100, name: 'Lendário', kanji: '伝説' },
  { from: 75, name: 'Veterano', kanji: '達人' },
  { from: 40, name: 'Aventureiro', kanji: '冒険者' },
  { from: 0, name: 'Aprendiz', kanji: '見習い' },
];

/** Missões que faltam no perfil e o rank conforme o que já foi feito. */
export function questsOf(profile: MyProfile): {
  percent: number;
  rank: { name: string; kanji: string };
  pending: Quest[];
} {
  const checks: [done: boolean, label: string, part: EditPart][] = [
    [
      Boolean(profile.archetype),
      'Descubra seu arquétipo de personagem',
      'ficha',
    ],
    [
      profile.photos.length >= 4,
      `Tenha 4 fotos (${profile.photos.length} de 4)`,
      'fotos',
    ],
    [profile.bio.length >= 40, 'Escreva uma bio com 40 letras ou mais', 'sobre'],
    [
      profile.animes.length >= 3,
      `Escolha 3 animes favoritos (${profile.animes.length} de 3)`,
      'animes',
    ],
    [Boolean(profile.watchMode), 'Legendado ou dublado? Escolha um lado', 'ficha'],
    [
      Boolean(profile.favoriteCharacter),
      'Conte quem é seu personagem favorito',
      'ficha',
    ],
    [profile.interests.length >= 3, 'Marque 3 interesses', 'interesses'],
    [profile.gender !== '', 'Informe seu gênero', 'genero'],
    [profile.city !== '', 'Informe sua cidade', 'sobre'],
    [
      profile.job !== '' || profile.education !== '',
      'Conte sua profissão ou formação',
      'sobre',
    ],
    [profile.languages.length > 0, 'Marque os idiomas que você fala', 'idiomas'],
  ];
  const done = checks.filter(([ok]) => ok).length;
  const percent = Math.round((done / checks.length) * 100);
  const { name, kanji } =
    RANKS.find(({ from }) => percent >= from) ?? RANKS[RANKS.length - 1];
  return {
    percent,
    rank: { name, kanji },
    pending: checks
      .filter(([ok]) => !ok)
      .map(([, label, part]) => ({ label, part })),
  };
}
