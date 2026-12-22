import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { icebreakers } from '../src/domain/icebreakers.ts';

describe('ideias de primeira mensagem', () => {
  it('começa pelo anime em comum, sem ligar para maiúsculas', () => {
    const [first, second] = icebreakers(['frieren'], ['Naruto', 'Frieren']);
    assert.match(first, /Também amo Frieren/);
    assert.match(second, /Naruto/);
  });

  it('não diz que ama um anime que só a outra pessoa marcou', () => {
    const ideas = icebreakers([], ['Naruto']);
    assert.doesNotMatch(ideas.join(' '), /Também amo/);
    assert.equal(ideas.length, 3);
  });

  it('funciona com perfis sem animes', () => {
    assert.ok(icebreakers([], []).length > 0);
  });
});
