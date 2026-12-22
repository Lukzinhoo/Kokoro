import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { questsOf } from '../src/domain/quests.ts';

const empty = {
  id: 'x', firstName: 'Ana', birthDate: '2000-01-01', gender: '',
  orientation: '', intention: 'serious', bio: '', job: '', education: '',
  city: '', languages: [], interests: [], genres: [], animes: [],
  archetype: '', watchMode: '', favoriteCharacter: '', exercise: '',
  drinking: '', smoking: '', pets: [], hiddenFields: [], photos: [],
};
const anime = (id: number) => ({ id, title: `A${id}`, coverImage: null, year: 2000 });
const photo = (key: string) => ({ key, source: { uri: key } });

describe('missões do perfil', () => {
  it('perfil vazio começa como Aprendiz, com tudo pendente', () => {
    const { percent, rank, pending } = questsOf(empty);
    assert.equal(percent, 0);
    assert.equal(rank.name, 'Aprendiz');
    assert.equal(pending.length, 11);
  });

  it('perfil completo é Lendário e não tem missões', () => {
    const { percent, rank, pending } = questsOf({
      ...empty, gender: 'woman', bio: 'x'.repeat(40), job: 'Dev',
      city: 'Recife', languages: ['Português'], interests: ['a', 'b', 'c'],
      animes: [anime(1), anime(2), anime(3)], archetype: 'senpai',
      watchMode: 'sub', favoriteCharacter: 'Alguém',
      photos: ['1', '2', '3', '4'].map(photo),
    });
    assert.equal(percent, 100);
    assert.equal(rank.name, 'Lendário');
    assert.deepEqual(pending, []);
  });
});
