import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sharedBetween } from '../src/domain/compatibility.ts';
import { dayLabel, shortWhen } from '../src/domain/time.ts';

describe('datas das conversas', () => {
  const now = new Date(2026, 11, 22, 0, 30);

  it('separa hoje e ontem pela virada do dia, não por 24 horas', () => {
    assert.equal(dayLabel(new Date(2026, 11, 22, 0, 5).toISOString(), now), 'Hoje');
    assert.equal(dayLabel(new Date(2026, 11, 21, 23, 59).toISOString(), now), 'Ontem');
    assert.equal(dayLabel(new Date(2026, 11, 20, 23, 0).toISOString(), now), '20 de dezembro');
  });

  it('mostra o ano só quando é outro e a hora só quando é hoje', () => {
    assert.match(dayLabel(new Date(2025, 5, 1).toISOString(), now), /2025$/);
    assert.equal(shortWhen(new Date(2026, 11, 22, 0, 5).toISOString(), now), '00:05');
    assert.equal(shortWhen(new Date(2026, 11, 21, 8, 0).toISOString(), now), 'Ontem');
  });
});

describe('sharedBetween', () => {
  it('ignora acentos, maiúsculas e pontuação nos títulos', () => {
    const shared = sharedBetween(
      { animes: [{ title: 'Pokémon' }], genres: ['romance'], interests: ['anime'] },
      { animes: ['POKEMON!', 'Naruto'], genres: ['drama'], interests: ['anime', 'games'] },
    );
    assert.deepEqual(shared, { animes: ['POKEMON!'], genres: [], interests: ['anime'] });
  });
});
