import type { DemoProfile } from '../../domain/profile';

/**
 * Perfis fictícios da Fase 1 (demonstração local).
 *
 * Nenhuma pessoa real está por trás destes cards: eles existem para o
 * fluxo Descobrir → Match → Chat poder ser testado sem backend. Na
 * Fase 2, esta lista é substituída pela descoberta real do servidor.
 * `likesYouBack` torna o match simulado determinístico e testável.
 */
export const DEMO_PROFILES: DemoProfile[] = [
  {
    id: 'demo-yuki',
    name: 'Yuki',
    age: 24,
    city: 'Recife - PE',
    bio: 'Cosplayer nas horas vagas e apaixonada por histórias que fazem chorar. Procuro alguém para maratonar e comentar cada episódio.',
    intention: 'serious',
    interests: ['anime', 'cosplay', 'drawing', 'japan'],
    favoriteGenres: ['romance', 'drama', 'slice_of_life', 'shoujo'],
    favoriteAnimes: [
      'Frieren: Beyond Journey\'s End',
      'Violet Evergarden',
      'Your Name',
    ],
    likesYouBack: true,
    gradient: ['#EAA2C8', '#8B5CF6'],
    symbol: '🌸',
  },
  {
    id: 'demo-ren',
    name: 'Ren',
    age: 27,
    city: 'Olinda - PE',
    bio: 'Colecionador de mangás e fã de shounen clássico. Se você também grita com plot twist, a gente já se entende.',
    intention: 'discovering',
    interests: ['anime', 'manga', 'games', 'rpg'],
    favoriteGenres: ['action', 'adventure', 'shounen', 'fantasy'],
    favoriteAnimes: ['One Piece', 'Jujutsu Kaisen', 'Naruto'],
    likesYouBack: true,
    gradient: ['#8B5CF6', '#2E1065'],
    symbol: '⚔️',
  },
  {
    id: 'demo-aoi',
    name: 'Aoi',
    age: 22,
    city: 'Jaboatão dos Guararapes - PE',
    bio: 'Desenho fanart, ouço openings no repeat e amo um slice of life tranquilo depois de um dia longo.',
    intention: 'friendship',
    interests: ['drawing', 'music', 'anime', 'photography'],
    favoriteGenres: ['slice_of_life', 'comedy', 'music', 'romance'],
    favoriteAnimes: ['Spy x Family', 'Mob Psycho 100', 'Your Name'],
    likesYouBack: false,
    gradient: ['#F5A9C9', '#C4B5FD'],
    symbol: '🎨',
  },
  {
    id: 'demo-kaito',
    name: 'Kaito',
    age: 29,
    city: 'Recife - PE',
    bio: 'Seinen, café e conversa boa. Curto histórias densas e teorias que duram a madrugada inteira.',
    intention: 'serious',
    interests: ['manga', 'reading', 'movies', 'technology'],
    favoriteGenres: ['seinen', 'psychological', 'mystery', 'drama'],
    favoriteAnimes: [
      'Vinland Saga',
      'Death Note',
      'Fullmetal Alchemist: Brotherhood',
    ],
    likesYouBack: true,
    gradient: ['#6D28D9', '#100B19'],
    symbol: '🌙',
  },
  {
    id: 'demo-hina',
    name: 'Hina',
    age: 25,
    city: 'Paulista - PE',
    bio: 'Gamer, fã de isekai e de ramen de verdade. Bora montar uma watchlist juntos?',
    intention: 'casual',
    interests: ['games', 'anime', 'food', 'technology'],
    favoriteGenres: ['isekai', 'fantasy', 'adventure', 'comedy'],
    favoriteAnimes: ['Chainsaw Man', 'Jujutsu Kaisen', 'Spy x Family'],
    likesYouBack: false,
    gradient: ['#FB7185', '#8B5CF6'],
    symbol: '🎮',
  },
  {
    id: 'demo-sora',
    name: 'Sora',
    age: 26,
    city: 'Recife - PE',
    bio: 'Estudo japonês, sonho em conhecer Kyoto e choro com qualquer filme do Studio Ghibli.',
    intention: 'serious',
    interests: ['japan', 'travel', 'anime', 'reading'],
    favoriteGenres: ['fantasy', 'adventure', 'drama', 'slice_of_life'],
    favoriteAnimes: [
      'Spirited Away',
      'Frieren: Beyond Journey\'s End',
      'Violet Evergarden',
    ],
    likesYouBack: true,
    gradient: ['#A78BFA', '#EAA2C8'],
    symbol: '✈️',
  },
  {
    id: 'demo-daiki',
    name: 'Daiki',
    age: 31,
    city: 'Camaragibe - PE',
    bio: 'Fã de mecha e ficção científica desde criança. Academia de manhã, maratona à noite.',
    intention: 'discovering',
    interests: ['gym', 'anime', 'technology', 'movies'],
    favoriteGenres: ['mecha', 'sci_fi', 'action', 'seinen'],
    favoriteAnimes: ['Cowboy Bebop', 'Attack on Titan', 'Vinland Saga'],
    likesYouBack: false,
    gradient: ['#514064', '#2E1065'],
    symbol: '🤖',
  },
  {
    id: 'demo-mei',
    name: 'Mei',
    age: 23,
    city: 'Recife - PE',
    bio: 'K-pop, cosplay e comédia romântica: meu trio perfeito. Procuro companhia para eventos de anime.',
    intention: 'friendship',
    interests: ['kpop', 'cosplay', 'anime', 'music'],
    favoriteGenres: ['romance', 'comedy', 'shoujo', 'supernatural'],
    favoriteAnimes: [
      'Demon Slayer: Kimetsu no Yaiba',
      'Spy x Family',
      'Your Name',
    ],
    likesYouBack: true,
    gradient: ['#F5B8CE', '#FB7185'],
    symbol: '🎤',
  },
];

export function demoProfileById(id: string): DemoProfile | undefined {
  return DEMO_PROFILES.find((profile) => profile.id === id);
}
