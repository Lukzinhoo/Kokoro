import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEMO_PROFILES } from '../src/features/app/demoProfiles.ts';

describe('perfis fictícios de demonstração', () => {
  it('tem pelo menos 36 perfis variados, todos adultos', () => {
    assert.ok(DEMO_PROFILES.length >= 36);
    assert.equal(new Set(DEMO_PROFILES.map((p) => p.id)).size, DEMO_PROFILES.length);
    assert.ok(DEMO_PROFILES.every((p) => p.age >= 18));
    assert.ok(new Set(DEMO_PROFILES.map((p) => p.city)).size >= 5);
    assert.ok(DEMO_PROFILES.every((p) => p.bio.length > 30));
    assert.ok(DEMO_PROFILES.every((p) => p.favoriteAnimes.length >= 3));
  });

  it('garante vários matches para testar o chat', () => {
    assert.ok(DEMO_PROFILES.filter((p) => p.likesYouBack).length >= 10);
  });
});
