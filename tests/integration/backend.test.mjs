/**
 * Testes de integração do back-end, contra um Supabase local de verdade.
 * Nunca aponte para produção: eles criam e apagam contas.
 *
 *   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY  →  npm run test:backend
 */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_KEY) {
  throw new Error('Defina SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_KEY.');
}
if (!/localhost|127\.0\.0\.1/.test(SUPABASE_URL)) {
  throw new Error('Estes testes só rodam contra um Supabase local.');
}

const PASSWORD = 'Senha!2345';
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, options);
const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, options);
const created = [];
// JPEG 1×1 válido.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AR//Z',
  'base64',
);

const call = async (user, name, args) => {
  const { data, error } = await user.db.rpc(name, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data;
};
const refuses = (promise, pattern) =>
  assert.rejects(promise, (error) => pattern.test(`${error.message} ${error.code}`));

async function person(name, profile = {}, settings = {}) {
  const email = `${randomUUID()}@teste.local`;
  const { data, error } = await service.auth.admin.createUser({
    email, password: PASSWORD, email_confirm: true,
  });
  assert.ifError(error);
  created.push(data.user.id);
  const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, options);
  assert.ifError((await db.auth.signInWithPassword({ email, password: PASSWORD })).error);
  const user = { id: data.user.id, email, db, name };
  await call(user, 'save_profile', {
    data: { first_name: name, birth_date: '1998-05-10', gender: 'woman',
      intention: 'serious', interests: ['anime', 'music'], genres: ['romance'],
      animes: [{ id: 1, title: 'Frieren' }], ...profile },
  });
  user.paths = await Promise.all([1, 2].map(async () => {
    const path = `${user.id}/${randomUUID()}.jpg`;
    const upload = await db.storage.from('photos').upload(path, JPEG, { contentType: 'image/jpeg' });
    assert.ifError(upload.error);
    return path;
  }));
  await call(user, 'set_photos', { paths: user.paths });
  if (Object.keys(settings).length) await call(user, 'save_settings', { data: settings });
  return user;
}

async function matched(a, b) {
  await call(a, 'swipe', { target: b.id, kind: 'like' });
  return (await call(b, 'swipe', { target: a.id, kind: 'like' })).match_id;
}
const ids = (cards) => cards.map((card) => card.id);

after(async () => {
  for (const id of created) await service.auth.admin.deleteUser(id);
});

describe('cadastro e idade', () => {
  it('recusa menores de 18 anos no servidor', async () => {
    const year = new Date().getFullYear() - 17;
    await refuses(person('Menor', { birth_date: `${year}-01-01` }), /under_age/);
  });

  it('não deixa trocar a data de nascimento depois de concluir', async () => {
    const ana = await person('Ana');
    await refuses(call(ana, 'save_profile', { data: { birth_date: '1990-01-01' } }), /birth_date_locked/);
    await call(ana, 'save_profile', { data: { bio: 'Oi' } });
    const account = await call(ana, 'my_account');
    assert.equal(account.profile.bio, 'Oi');
    assert.deepEqual(account.profile.interests, ['anime', 'music']);
  });

  it('só aceita fotos próprias, enviadas e entre 2 e 6', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    await refuses(call(ana, 'set_photos', { paths: [ana.paths[0], bia.paths[0]] }), /invalid_photos/);
    await refuses(call(ana, 'set_photos', { paths: [ana.paths[0]] }), /invalid_photos/);
    await call(ana, 'set_photos', { paths: [...ana.paths].reverse() });
    const account = await call(ana, 'my_account');
    assert.deepEqual(account.photos.map((p) => p.path), [...ana.paths].reverse());
  });
});

describe('descoberta', () => {
  it('respeita preferências dos dois lados e não repete quem já foi visto', async () => {
    const ana = await person('Ana', { gender: 'woman' }, { show_me: 'men' });
    const leo = await person('Leo', { gender: 'man' }, { show_me: 'women' });
    const gil = await person('Gil', { gender: 'man' }, { show_me: 'men' });
    const lia = await person('Lia', { gender: 'woman' });
    const velho = await person('Rui', { gender: 'man', birth_date: '1950-01-01' }, { max_age: 99 });
    const found = ids(await call(ana, 'discover'));
    assert.ok(found.includes(leo.id));
    for (const other of [gil, lia, velho, ana]) assert.ok(!found.includes(other.id), other.name);
    await call(ana, 'swipe', { target: leo.id, kind: 'pass' });
    assert.ok(!ids(await call(ana, 'discover')).includes(leo.id));
    assert.ok((await call(ana, 'reset_passes')) >= 1);
    assert.ok(ids(await call(ana, 'discover')).includes(leo.id));
  });

  it('não mostra perfis pausados nem incompletos', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    await call(bia, 'set_paused', { paused: true });
    assert.ok(!ids(await call(ana, 'discover')).includes(bia.id));
    await call(bia, 'set_paused', { paused: false });
    assert.ok(ids(await call(ana, 'discover')).includes(bia.id));
  });

  it('esconde os campos escolhidos e nunca envia nascimento, e-mail ou posição', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia', {
      job: 'Ilustradora', city: 'Recife', orientation: 'bisexual',
      hidden_fields: ['job', 'age', 'distance', 'orientation'],
    });
    await call(ana, 'set_location', { lat: -8.0578, lng: -34.8829 });
    await call(bia, 'set_location', { lat: -8.0601, lng: -34.8901 });
    const card = (await call(ana, 'discover')).find((c) => c.id === bia.id);
    assert.equal(card.job, null);
    assert.equal(card.age, null);
    assert.equal(card.distance_km, null);
    assert.equal(card.orientation, null);
    assert.equal(card.city, 'Recife');
    const raw = JSON.stringify(card);
    for (const secret of ['1998', '@', 'lat', '-8.0', '-34.8', 'Ilustradora']) {
      assert.ok(!raw.includes(secret), secret);
    }
  });

  it('dá a distância em faixas, filtra por ela e limita mudanças de lugar', async () => {
    const ana = await person('Ana', {}, { max_distance_km: 50 });
    const perto = await person('Perto');
    const longe = await person('Longe');
    await call(ana, 'set_location', { lat: -8.05, lng: -34.88 });
    await call(perto, 'set_location', { lat: -8.11, lng: -34.9 });
    await call(longe, 'set_location', { lat: -23.55, lng: -46.63 });
    const cards = await call(ana, 'discover');
    assert.equal(cards.find((c) => c.id === perto.id).distance_km, 10);
    assert.ok(!ids(cards).includes(longe.id));
    const { data } = await service.from('locations').select('lat').eq('user_id', perto.id);
    assert.ok(data === null || data.every((row) => Number(row.lat) === -8.11));
    for (let i = 0; i < 5; i++) await call(ana, 'set_location', { lat: -8 - i, lng: -34 });
    await refuses(call(ana, 'set_location', { lat: 1, lng: 1 }), /rate_limited/);
  });

  it('explora por categoria com contagens reais', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia', { interests: ['food'], intention: 'friendship' });
    const counts = await call(ana, 'explore');
    assert.ok(counts.food >= 1 && counts.friendship >= 1);
    assert.ok(ids(await call(ana, 'discover', { category: 'food' })).includes(bia.id));
    assert.ok(!ids(await call(ana, 'discover', { category: 'games' })).includes(bia.id));
  });

  it('explora por universo de anime e por animes em comum', async () => {
    // Título único: `discover` traz só as 12 pessoas mais compatíveis.
    const animes = [{ id: 9, title: `Raro ${randomUUID()}` }];
    const ana = await person('Ana', { animes });
    const fa = await person('Fã', { animes, genres: ['isekai'] });
    const outra = await person('Outra', {
      genres: ['mecha'], animes: [{ id: 2, title: 'Outro' }],
    });
    const same = ids(await call(ana, 'discover', { category: 'same_anime' }));
    assert.ok(same.includes(fa.id) && !same.includes(outra.id));
    const isekai = ids(await call(ana, 'discover', { category: 'isekai' }));
    assert.ok(isekai.includes(fa.id) && !isekai.includes(outra.id));
    const counts = await call(ana, 'explore');
    assert.ok(counts.same_anime >= 1 && counts.mecha >= 1);
    // Sem animes no perfil, ninguém aparece como "mesmo gosto".
    const vazia = await person('Vazia', { animes: [] });
    assert.equal((await call(vazia, 'explore')).same_anime, 0);
  });

  it('ficha de personagem aparece para os outros e valida os valores', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia', {
      archetype: 'tsundere', watch_mode: 'dub', favorite_character: ' Frieren ',
    });
    await call(ana, 'swipe', { target: bia.id, kind: 'like' });
    const card = await call(ana, 'get_profile', { target: bia.id });
    assert.equal(card.archetype, 'tsundere');
    assert.equal(card.watch_mode, 'dub');
    assert.equal(card.favorite_character, 'Frieren');
    // Salvar outra parte do perfil não apaga a ficha.
    await call(bia, 'save_profile', { data: { bio: 'Oi' } });
    assert.equal((await call(bia, 'my_account')).profile.archetype, 'tsundere');
    await assert.rejects(call(bia, 'save_profile', { data: { watch_mode: 'x' } }));
    await assert.rejects(call(bia, 'save_profile', { data: { favorite_character: 'x'.repeat(41) } }));
  });
});

describe('planos', () => {
  it('sem plano, nada extra é aceito nem aparece', async () => {
    const ana = await person('Ana');
    const { membership } = await call(ana, 'my_account');
    assert.equal(membership.plan, 'free');
    assert.equal(membership.trial_open, true);
    await refuses(call(ana, 'save_style', { frame: 'neon', theme: '', show_badge: true }), /plan_required/);
    await refuses(call(ana, 'boost_profile'), /plan_required/);
    await refuses(call(ana, 'save_settings', { data: { archetypes: ['tsundere'] } }), /plan_required/);
    await refuses(call(ana, 'save_settings', { data: { watch_mode: 'dub' } }), /plan_required/);
    await refuses(call(ana, 'choose_plan', { plan: 'vip' }), /not_available/);
    // Preferências comuns continuam livres.
    await call(ana, 'save_settings', { data: { max_age: 50, archetypes: [], watch_mode: '' } });
    assert.ok((await ana.db.schema('private').from('memberships').select()).error);
  });

  it('estilo aparece para os outros só com plano ativo', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    await call(ana, 'swipe', { target: bia.id, kind: 'like' });
    const seen = () => call(ana, 'get_profile', { target: bia.id });
    await call(bia, 'choose_plan', { plan: 'senpai' });
    await call(bia, 'save_style', { frame: 'neon', theme: 'mar', show_badge: true });
    let card = await seen();
    assert.deepEqual([card.frame, card.theme, card.badge], ['neon', 'mar', false]);
    await refuses(call(bia, 'boost_profile'), /plan_required/);
    await assert.rejects(call(bia, 'save_style', { frame: '<x>', theme: '', show_badge: true }));
    await call(bia, 'choose_plan', { plan: 'sensei' });
    assert.equal((await seen()).badge, true);
    await call(bia, 'choose_plan', { plan: 'free' });
    card = await seen();
    assert.deepEqual([card.frame, card.theme, card.badge], ['', '', false]);
    // A escolha fica guardada para quando voltar.
    assert.equal((await call(bia, 'my_account')).membership.frame, 'neon');
  });

  it('filtros valem com plano e param sem ele', async () => {
    const animes = [{ id: 9, title: `Raro ${randomUUID()}` }];
    const ana = await person('Ana', { animes });
    const tsun = await person('Tsun', { animes, archetype: 'tsundere', watch_mode: 'both' });
    const genki = await person('Genki', { animes, archetype: 'genki', watch_mode: 'sub' });
    const seen = async () => ids(await call(ana, 'discover', { category: 'same_anime' }));
    await call(ana, 'choose_plan', { plan: 'senpai' });
    await call(ana, 'save_settings', { data: { archetypes: ['tsundere'] } });
    assert.deepEqual(await seen(), [tsun.id]);
    await call(ana, 'save_settings', { data: { archetypes: [], watch_mode: 'dub' } });
    assert.deepEqual(await seen(), [tsun.id]);
    await call(ana, 'save_settings', { data: { watch_mode: 'sub' } });
    assert.deepEqual((await seen()).sort(), [tsun.id, genki.id].sort());
    await call(ana, 'save_settings', { data: { watch_mode: 'dub' } });
    await call(ana, 'choose_plan', { plan: 'free' });
    assert.equal((await seen()).length, 2);
  });

  it('destaque passa na frente, uma vez por semana, mesmo trocando de plano', async () => {
    const title = `Raro ${randomUUID()}`;
    const animes = [{ id: 9, title }];
    const ana = await person('Ana', { animes });
    const melhor = await person('Melhor', { animes });
    const bia = await person('Bia', {
      genres: ['mecha'], interests: ['food'],
      animes: [...animes, { id: 2, title: 'A' }, { id: 3, title: 'B' }],
    });
    const seen = async () => call(ana, 'discover', { category: 'same_anime' });
    assert.equal((await seen())[0].id, melhor.id);
    await call(bia, 'choose_plan', { plan: 'sensei' });
    await call(bia, 'set_paused', { paused: true });
    await refuses(call(bia, 'boost_profile'), /profile_paused/);
    await call(bia, 'set_paused', { paused: false });
    const tries = await Promise.allSettled([1, 2, 3].map(() => call(bia, 'boost_profile')));
    assert.equal(tries.filter((item) => item.status === 'fulfilled').length, 1);
    const [first, second] = await seen();
    assert.deepEqual([first.id, first.boosted, second.boosted], [bia.id, true, false]);
    await call(bia, 'choose_plan', { plan: 'free' });
    assert.equal((await seen())[0].id, melhor.id);
    await call(bia, 'choose_plan', { plan: 'sensei' });
    await refuses(call(bia, 'boost_profile'), /boost_used/);
  });
});

describe('curtidas e matches', () => {
  it('curtidas simultâneas criam um único match', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    const results = await Promise.all([
      ...Array.from({ length: 5 }, () => call(ana, 'swipe', { target: bia.id, kind: 'like' })),
      ...Array.from({ length: 5 }, () => call(bia, 'swipe', { target: ana.id, kind: 'super' })),
    ]);
    assert.equal(results.filter((r) => r.match_id).length, 1);
    assert.equal((await call(ana, 'connections')).length, 1);
    assert.equal((await call(bia, 'connections')).length, 1);
    for (const user of [ana, bia]) {
      const notices = await call(user, 'my_notifications');
      assert.equal(notices.filter((n) => n.type === 'match').length, 1);
    }
  });

  it('avisa a curtida uma vez, lista recebidas e enviadas e desfaz', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    await call(ana, 'swipe', { target: bia.id, kind: 'super' });
    await call(ana, 'swipe', { target: bia.id, kind: 'super' });
    assert.equal((await call(bia, 'my_notifications')).length, 1);
    assert.equal((await call(bia, 'likes')).received[0].kind, 'super');
    assert.equal((await call(ana, 'likes')).sent[0].profile.id, bia.id);
    assert.equal((await call(bia, 'discover'))[0].id, ana.id, 'supercurtida vem primeiro');
    assert.equal(await call(ana, 'undo_swipe'), bia.id);
    assert.equal((await call(bia, 'likes')).received.length, 0);
    assert.equal((await call(bia, 'my_notifications')).length, 0);
    await refuses(call(ana, 'undo_swipe'), /nothing_to_undo/);
  });

  it('não desfaz um match pelo botão desfazer', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    await matched(ana, bia);
    await refuses(call(bia, 'undo_swipe'), /nothing_to_undo/);
  });

  it('desfazer o match encerra a conversa para os dois e ele não volta', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    const match = await matched(ana, bia);
    await call(ana, 'send_message', { id: randomUUID(), match, body: 'oi' });
    await call(bia, 'unmatch', { match });
    assert.equal((await call(ana, 'connections')).length, 0);
    await refuses(call(ana, 'messages_page', { match }), /not_available/);
    await refuses(call(ana, 'send_message', { id: randomUUID(), match, body: 'volta' }), /not_available/);
    assert.ok(!ids(await call(ana, 'discover')).includes(bia.id));
  });
});

describe('mensagens', () => {
  it('envia, não duplica no reenvio, conta não lidas, reage, responde e apaga', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    const match = await matched(ana, bia);
    const id = randomUUID();
    await call(ana, 'send_message', { id, match, body: '  Olá <b>Bia</b>  ' });
    await call(ana, 'send_message', { id, match, body: 'Olá' });
    await refuses(call(ana, 'send_message', { id: randomUUID(), match, body: '   ' }), /empty_message/);
    let [chat] = await call(bia, 'connections');
    assert.equal(chat.unread, 1);
    assert.equal((await call(ana, 'messages_page', { match })).read_at, null);
    await call(bia, 'mark_read', { match });
    [chat] = await call(bia, 'connections');
    assert.equal(chat.unread, 0);
    assert.ok((await call(ana, 'messages_page', { match })).read_at);
    await call(bia, 'react', { message: id, emoji: '🌸' });
    await call(bia, 'send_message', { id: randomUUID(), match, body: 'oi!', reply_to: id });
    let page = await call(ana, 'messages_page', { match });
    assert.equal(page.messages.length, 2);
    assert.equal(page.messages[0].body, 'Olá <b>Bia</b>');
    assert.deepEqual(page.messages[0].reactions, [{ emoji: '🌸', mine: false }]);
    assert.equal(page.messages[1].reply_to, id);
    await refuses(call(bia, 'delete_message', { message: id }), /not_available/);
    await call(ana, 'delete_message', { message: id });
    page = await call(bia, 'messages_page', { match });
    assert.equal(page.messages[0].deleted, true);
    assert.equal(page.messages[0].body, '');
  });

  it('esconde a confirmação de leitura se qualquer lado a desligar', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia', {}, { read_receipts: false });
    const match = await matched(ana, bia);
    await call(ana, 'send_message', { id: randomUUID(), match, body: 'oi' });
    await call(bia, 'mark_read', { match });
    assert.equal((await call(ana, 'messages_page', { match })).read_at, null);
  });

  it('entrega em tempo real só para quem é do match', async () => {
    const [ana, bia, intrusa] = await Promise.all([person('Ana'), person('Bia'), person('Eva')]);
    const match = await matched(ana, bia);
    const seen = { bia: [], intrusa: [], typing: 0 };
    const listen = (user, bucket) => new Promise((resolve) => {
      user.db.channel(randomUUID()).on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (event) => bucket.push(event.new.body)).subscribe((s) => s === 'SUBSCRIBED' && resolve());
    });
    const join = (user, onTyping) => new Promise((resolve) => {
      const channel = user.db.channel(`match:${match}`, { config: { private: true } });
      channel.on('broadcast', { event: 'typing' }, onTyping)
        .subscribe((s) => s !== 'CLOSED' && resolve([s, channel]));
    });
    await Promise.all([bia, intrusa, ana].map((u) => u.db.realtime.setAuth()));
    await Promise.all([listen(bia, seen.bia), listen(intrusa, seen.intrusa)]);
    const [state] = await join(bia, () => (seen.typing += 1));
    const [mine, channel] = await join(ana, () => {});
    const [denied] = await join(intrusa, () => {});
    assert.equal(state, 'SUBSCRIBED');
    assert.equal(mine, 'SUBSCRIBED');
    assert.notEqual(denied, 'SUBSCRIBED');
    await new Promise((r) => setTimeout(r, 1500));
    await channel.send({ type: 'broadcast', event: 'typing', payload: {} });
    await call(ana, 'send_message', { id: randomUUID(), match, body: 'segredo' });
    for (let i = 0; i < 40 && !(seen.bia.length && seen.typing); i++) {
      await new Promise((r) => setTimeout(r, 200));
    }
    assert.deepEqual(seen.bia, ['segredo']);
    assert.ok(seen.typing >= 1);
    assert.deepEqual(seen.intrusa, []);
    await Promise.all([ana, bia, intrusa].map((u) => u.db.removeAllChannels()));
  });
});

describe('acesso indevido', () => {
  let ana, bia, eva, match, message;
  before(async () => {
    [ana, bia, eva] = await Promise.all([person('Ana'), person('Bia'), person('Eva')]);
    match = await matched(ana, bia);
    message = randomUUID();
    await call(ana, 'send_message', { id: message, match, body: 'particular' });
  });

  it('terceiros não leem, reagem, enviam nem desfazem a conversa', async () => {
    await refuses(call(eva, 'messages_page', { match }), /not_available/);
    await refuses(call(eva, 'send_message', { id: randomUUID(), match, body: 'x' }), /not_available/);
    await refuses(call(eva, 'react', { message, emoji: '👍' }), /not_available/);
    await refuses(call(eva, 'delete_message', { message }), /not_available/);
    await refuses(call(eva, 'unmatch', { match }), /not_available/);
    await refuses(call(eva, 'mark_read', { match }), /not_available/);
    await refuses(call(eva, 'report_user', { target: ana.id, reason: 'spam', message }), /not_available/);
    assert.deepEqual((await eva.db.from('messages').select('*')).data, []);
    assert.equal((await ana.db.from('messages').select('*')).data.length, 1);
  });

  it('nenhuma tabela aceita escrita direta nem expõe dados de outros', async () => {
    for (const table of ['profiles', 'photos', 'settings', 'locations', 'consents',
      'swipes', 'matches', 'match_reads', 'blocks', 'reports']) {
      const read = await eva.db.from(table).select('*');
      assert.ok(read.error, `leitura de ${table}`);
    }
    const write = await eva.db.from('messages').insert({ id: randomUUID(), match_id: match, sender: ana.id, body: 'falsa' });
    assert.ok(write.error);
    assert.ok((await eva.db.from('notifications').update({ read_at: null }).neq('id', randomUUID())).error);
  });

  it('sem login nada responde', async () => {
    for (const [name, args] of [['my_account'], ['discover'], ['connections'],
      ['swipe', { target: ana.id, kind: 'like' }], ['admin_overview']]) {
      const { error } = await anon.rpc(name, args);
      assert.ok(error, name);
    }
  });

  it('não serve para consultar perfis sem relação', async () => {
    await refuses(call(eva, 'get_profile', { target: ana.id }), /not_available/);
    assert.equal((await call(ana, 'get_profile', { target: bia.id })).name, 'Bia');
  });

  it('entrada maliciosa é tratada como texto', async () => {
    await call(eva, 'save_profile', { data: { bio: "'); drop table public.profiles; --",
      animes: [{ id: 1, title: 'X', coverImage: 'javascript:alert(1)' }] } });
    const account = await call(eva, 'my_account');
    assert.equal(account.profile.bio, "'); drop table public.profiles; --");
    assert.equal(account.profile.animes[0].coverImage, null);
    await refuses(call(eva, 'save_profile', { data: { bio: 'x'.repeat(501) } }), /23514/);
  });

  it('arquivos: só na própria pasta, só JPEG, imagens do chat só para o match', async () => {
    const put = (user, bucket, path, type = 'image/jpeg') =>
      user.db.storage.from(bucket).upload(path, JPEG, { contentType: type });
    assert.ok((await put(eva, 'photos', `${ana.id}/${randomUUID()}.jpg`)).error);
    assert.ok((await put(eva, 'photos', `${eva.id}/${randomUUID()}.jpg`, 'text/html')).error);
    assert.ok((await put(eva, 'photos', `${eva.id}/pagina.html`)).error);
    assert.ok((await put(eva, 'chat', `${match}/${eva.id}/${randomUUID()}.jpg`)).error);
    const path = `${match}/${ana.id}/${randomUUID()}.jpg`;
    assert.ifError((await put(ana, 'chat', path)).error);
    const id = randomUUID();
    await call(ana, 'send_message', { id, match, image_path: path });
    await refuses(call(bia, 'send_message', { id: randomUUID(), match, image_path: path }), /invalid_image/);
    assert.ifError((await bia.db.storage.from('chat').createSignedUrl(path, 60)).error);
    assert.ok((await eva.db.storage.from('chat').createSignedUrl(path, 60)).error);
    const open = await fetch(`${SUPABASE_URL}/storage/v1/object/public/chat/${path}`);
    assert.notEqual(open.status, 200);
  });
});

describe('bloqueio, denúncia e moderação', () => {
  it('bloquear some com a pessoa dos dois lados', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    const match = await matched(ana, bia);
    await call(ana, 'block_user', { target: bia.id });
    for (const user of [ana, bia]) assert.equal((await call(user, 'connections')).length, 0);
    await refuses(call(bia, 'send_message', { id: randomUUID(), match, body: 'oi' }), /not_available/);
    await refuses(call(bia, 'swipe', { target: ana.id, kind: 'like' }), /not_available/);
    await refuses(call(bia, 'get_profile', { target: ana.id }), /not_available/);
    assert.ok((await bia.db.storage.from('photos').createSignedUrl(ana.paths[0], 60)).error);
    assert.equal((await call(ana, 'blocked_users'))[0].id, bia.id);
    assert.equal((await call(bia, 'blocked_users')).length, 0);
    await call(ana, 'unblock_user', { target: bia.id });
    assert.equal((await call(ana, 'blocked_users')).length, 0);
  });

  it('moderação só para a equipe, com trecho denunciado, suspensão e auditoria', async () => {
    const [ana, bia, mod] = await Promise.all([person('Ana'), person('Bia'), person('Moderadora')]);
    const match = await matched(ana, bia);
    const id = randomUUID();
    await call(bia, 'send_message', { id, match, body: 'mensagem ruim' });
    await call(ana, 'report_user', { target: bia.id, reason: 'harassment', message: id });
    await call(ana, 'report_user', { target: bia.id, reason: 'harassment', message: id });
    for (const name of ['admin_overview', 'admin_queue']) await refuses(call(ana, name), /forbidden/);
    await refuses(call(ana, 'admin_set_status', { target: bia.id, new_status: 'banned', note: '' }), /forbidden/);

    // A equipe só é criada pelo dono do banco, nunca pela API.
    const { execFileSync } = await import('node:child_process');
    execFileSync('psql', [process.env.SUPABASE_DB_URL, '-qc',
      `insert into private.staff (user_id) values ('${mod.id}')`]);
    const queue = await call(mod, 'admin_queue');
    const report = queue.reports.find((r) => r.reported === bia.id);
    assert.equal(report.excerpt, 'mensagem ruim');
    assert.equal(queue.reports.filter((r) => r.reported === bia.id).length, 1);
    await call(mod, 'admin_set_status', { target: bia.id, new_status: 'suspended', note: 'assédio' });
    await call(mod, 'admin_resolve', { report: report.id, actioned: true, note: 'assédio' });
    await refuses(call(bia, 'discover'), /account_suspended/);
    await refuses(call(bia, 'delete_account'), /account_suspended/);
    assert.equal((await call(ana, 'connections')).length, 0);
    const photo = (await call(ana, 'my_account')).photos[0];
    await call(mod, 'admin_review_photo', { photo: photo.id, approve: false });
    assert.equal((await call(ana, 'my_account')).profile.completed_at, null);
    const { audit } = await call(mod, 'admin_queue');
    for (const action of ['status:suspended', 'report:actioned', 'photo:rejected']) {
      assert.ok(audit.some((entry) => entry.action === action), action);
    }
  });
});

describe('abuso e dados pessoais', () => {
  it('limita ações em massa, mesmo em paralelo', async () => {
    const ana = await person('Ana');
    const results = await Promise.allSettled(Array.from({ length: 110 }, () =>
      call(ana, 'swipe', { target: randomUUID(), kind: 'pass' })));
    assert.ok(results.some((r) => /rate_limited|not_available/.test(r.reason?.message)));
    const bia = await person('Bia');
    const match = await matched(bia, await person('Cris'));
    const sent = await Promise.allSettled(Array.from({ length: 60 }, (_, i) =>
      call(bia, 'send_message', { id: randomUUID(), match, body: `spam ${i}` })));
    assert.equal(sent.filter((r) => r.status === 'fulfilled').length, 40);
  });

  it('exporta os próprios dados e apaga tudo ao excluir a conta', async () => {
    const ana = await person('Ana');
    const bia = await person('Bia');
    const match = await matched(ana, bia);
    await call(ana, 'accept_terms', { version: 'v1' });
    await call(ana, 'send_message', { id: randomUUID(), match, body: 'minha' });
    await call(bia, 'send_message', { id: randomUUID(), match, body: 'dela' });
    const data = await call(ana, 'export_my_data');
    assert.equal(data.email, ana.email);
    assert.equal(data.consents.length, 3);
    assert.ok(!JSON.stringify(data).includes('dela'));
    const files = await call(ana, 'delete_account');
    assert.deepEqual(files.photos.sort(), [...ana.paths].sort());
    assert.equal((await call(bia, 'connections')).length, 0);
    assert.ok((await service.auth.admin.getUserById(ana.id)).error);
    assert.ok((await ana.db.auth.signInWithPassword({ email: ana.email, password: PASSWORD })).error);
  });
});
