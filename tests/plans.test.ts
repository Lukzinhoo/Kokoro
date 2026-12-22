import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FRAMES,
  PLANS,
  PROFILE_THEMES,
  isBoosted,
  nextBoost,
} from '../src/domain/plans.ts';

const member = {
  plan: 'sensei' as const, frame: '', theme: '', showBadge: true,
  boostedUntil: '2026-01-02T00:00:00Z', nextBoostAt: '2026-01-08T00:00:00Z',
  trialOpen: true,
};
const at = (day: string) => Date.parse(`2026-01-${day}T00:00:01Z`);

describe('planos', () => {
  it('destaque vale 24 horas e volta depois de 7 dias', () => {
    assert.equal(isBoosted(member, at('01')), true);
    assert.equal(isBoosted(member, at('02')), false);
    assert.equal(nextBoost(member, at('02'))?.toISOString(), '2026-01-08T00:00:00.000Z');
    assert.equal(nextBoost(member, at('08')), null);
    assert.equal(nextBoost({ ...member, nextBoostAt: null }, at('01')), null);
  });

  it('ids de estilo são aceitos pelo banco', () => {
    for (const id of [...Object.keys(FRAMES), ...Object.keys(PROFILE_THEMES)]) {
      assert.match(id, /^[a-z]{1,20}$/);
    }
    assert.deepEqual(PLANS.map((plan) => plan.id), ['free', 'senpai', 'sensei']);
  });
});
