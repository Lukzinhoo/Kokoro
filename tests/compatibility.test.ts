import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  compatibilityWith,
  demoReplyFor,
  sortByCompatibility,
} from '../src/domain/compatibility.ts';
import { ageFromBirthDate, type DemoProfile } from '../src/domain/profile.ts';

const demo: DemoProfile = {
  id: 'demo-teste',
  name: 'Teste',
  age: 25,
  city: 'Recife - PE',
  bio: 'Perfil fictício de teste.',
  intention: 'serious',
  interests: ['anime', 'cosplay'],
  favoriteGenres: ['romance', 'drama'],
  favoriteAnimes: ["Frieren: Beyond Journey's End", 'Your Name'],
  likesYouBack: true,
  gradient: ['#EAA2C8', '#8B5CF6'],
  symbol: '🌸',
};

describe('compatibilityWith', () => {
  it('reconhece animes, gêneros e interesses em comum', () => {
    const result = compatibilityWith(
      {
        favoriteAnimes: [
          {
            id: 1,
            title: "Frieren: Beyond Journey's End",
            coverImage: null,
            year: 2023,
          },
        ],
        favoriteGenres: ['romance'],
        interests: ['anime', 'games'],
      },
      demo,
    );

    assert.deepEqual(result.sharedAnimes, [
      "Frieren: Beyond Journey's End",
    ]);
    assert.deepEqual(result.sharedGenres, ['romance']);
    assert.deepEqual(result.sharedInterests, ['anime']);
    assert.equal(result.score, 45 + 14 + 7 + 5);
  });

  it('mantém pontuação base sem nada em comum e limita a 98', () => {
    const empty = compatibilityWith(
      { favoriteAnimes: [], favoriteGenres: [], interests: [] },
      demo,
    );
    assert.equal(empty.score, 45);

    const full = compatibilityWith(
      {
        favoriteAnimes: demo.favoriteAnimes.map((title, index) => ({
          id: index,
          title,
          coverImage: null,
          year: null,
        })),
        favoriteGenres: demo.favoriteGenres,
        interests: demo.interests,
      },
      demo,
    );
    assert.ok(full.score <= 98);
  });

  it('ordena do mais compatível para o menos', () => {
    const other: DemoProfile = {
      ...demo,
      id: 'demo-outro',
      favoriteAnimes: ['One Piece'],
      favoriteGenres: ['action'],
      interests: ['gym'],
    };

    const sorted = sortByCompatibility(
      {
        favoriteAnimes: [
          { id: 1, title: 'Your Name', coverImage: null, year: 2016 },
        ],
        favoriteGenres: [],
        interests: [],
      },
      [other, demo],
    );

    assert.equal(sorted[0].demo.id, 'demo-teste');
  });
});

describe('ageFromBirthDate', () => {
  it('calcula a idade considerando o aniversário', () => {
    const today = new Date(2026, 11, 21);
    assert.equal(ageFromBirthDate('2000-12-21', today), 26);
    assert.equal(ageFromBirthDate('2000-12-22', today), 25);
    assert.equal(ageFromBirthDate('invalida', today), null);
  });
});

describe('demoReplyFor', () => {
  it('avança pelo roteiro e repete a última resposta', () => {
    const first = demoReplyFor('demo-teste', 0);
    const second = demoReplyFor('demo-teste', 1);
    assert.notEqual(first, second);
    assert.equal(demoReplyFor('demo-teste', 99), demoReplyFor('demo-teste', 50));
  });
});
