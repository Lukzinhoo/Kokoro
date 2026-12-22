/** O script do Gmail e o servidor precisam falar a mesma língua. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { test } from 'node:test';
import vm from 'node:vm';

import { createMailer, onlineConfig } from '../scripts/local/online.mjs';

/** Roda docs/gmail.gs com os serviços do Google trocados por imitações. */
function google({ quota = 100, breaks = false } = {}) {
  const props = new Map();
  const sent = [];
  const log = [];
  const context = vm.createContext({
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (name) => props.get(name) ?? null,
        setProperty: (name, value) => props.set(name, value),
      }),
    },
    Utilities: { getUuid: () => crypto.randomUUID() },
    Logger: { log: (line) => log.push(line) },
    MailApp: {
      getRemainingDailyQuota: () => quota,
      sendEmail: (mail) => {
        if (breaks) throw new Error('falhou');
        sent.push(mail);
      },
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (text) => ({ setMimeType: () => text }),
    },
  });
  vm.runInContext(fs.readFileSync(new URL('../docs/gmail.gs', import.meta.url), 'utf8'), context);
  return { context, sent, log };
}

/** Como no Google: o POST responde com um redirecionamento para o resultado. */
async function serve(script, page) {
  let result = '';
  const server = http.createServer(async (request, response) => {
    if (request.method === 'POST') {
      let body = '';
      for await (const chunk of request) body += chunk;
      result = page ?? script.context.doPost({ postData: { contents: body } });
      response.writeHead(302, { Location: '/resultado' }).end();
    } else {
      response.end(result);
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return { url: `http://localhost:${server.address().port}/`, close: () => server.close() };
}

async function deliver(script, { senha, page } = {}) {
  script.context.preparar();
  const right = script.log[0].split(': ')[1];
  const server = await serve(script, page);
  const { mail } = onlineConfig(
    { KOKORO_ONLINE: '1', KOKORO_GMAIL_URL: server.url, KOKORO_GMAIL_SENHA: senha ?? right },
    '/dados',
  );
  try {
    await createMailer(mail)('ana@teste.local', 'Seu código', ['Use este código:', '042137']);
  } finally {
    server.close();
  }
}

test('envia pelo Gmail com o código no texto e no HTML', async () => {
  const script = google();
  await deliver(script);
  assert.equal(script.sent[0].to, 'ana@teste.local');
  assert.equal(script.sent[0].name, 'Kokoro');
  assert.match(script.sent[0].body, /042137/);
  assert.match(script.sent[0].htmlBody, /042137/);
});

test('sem a senha certa não envia nada', async () => {
  const script = google();
  await assert.rejects(deliver(script, { senha: 'errada' }), /senha_errada/);
  assert.equal(script.sent.length, 0);
});

test('limite diário, falha e página de erro do Google são avisados', async () => {
  await assert.rejects(deliver(google({ quota: 0 })), /limite_diario/);
  await assert.rejects(deliver(google({ breaks: true })), /falha_no_envio/);
  await assert.rejects(deliver(google(), { page: '<html>Erro</html>' }), /sem confirmação/);
});

test('a senha é criada uma vez só', () => {
  const script = google();
  script.context.preparar();
  script.context.preparar();
  assert.equal(script.log[0], script.log[2]);
});

test('avisa qual variável falta em cada forma de envio', () => {
  const online = (env) => () => onlineConfig({ KOKORO_ONLINE: '1', ...env }, '/dados');
  assert.throws(online({}), /BREVO_API_KEY, KOKORO_EMAIL/);
  assert.throws(online({ KOKORO_GMAIL_URL: 'https://x' }), /variáveis: KOKORO_GMAIL_SENHA/);
});
