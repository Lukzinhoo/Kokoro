/**
 * O que muda quando o servidor fica aberto na internet (KOKORO_ONLINE=1):
 * códigos sorteados e enviados por e-mail, limites por visitante e cópias
 * diárias do banco.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const KEEP_BACKUPS = 7;

/** Lê e confere as variáveis. Sem alguma delas, o servidor nem inicia. */
export function onlineConfig(env, dataFolder) {
  if (env.KOKORO_ONLINE !== '1') {
    return null;
  }
  // Os e-mails saem pelo Gmail de quem administra ou pelo Brevo.
  const gmail = Boolean(env.KOKORO_GMAIL_URL?.trim() || env.KOKORO_GMAIL_SENHA?.trim());
  const missing = (
    gmail
      ? ['KOKORO_GMAIL_URL', 'KOKORO_GMAIL_SENHA']
      : ['BREVO_API_KEY', 'KOKORO_EMAIL']
  ).filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`faltam variáveis: ${missing.join(', ')}. Veja docs/HOSPEDAGEM.md.`);
  }
  // Sem disco permanente, cada atualização apagaria todas as contas.
  if (
    env.RAILWAY_ENVIRONMENT_ID &&
    path.resolve(env.RAILWAY_VOLUME_MOUNT_PATH ?? '/') !== dataFolder
  ) {
    throw new Error(`falta criar o volume em ${dataFolder}. Sem ele, os dados se perdem.`);
  }
  return {
    /** Endereço público, para a imagem que aparece ao compartilhar. */
    site: env.KOKORO_SITE ?? env.RAILWAY_PUBLIC_DOMAIN ?? '',
    mail: gmail
      ? {
          gmail: true,
          key: env.KOKORO_GMAIL_SENHA.trim(),
          endpoint: env.KOKORO_GMAIL_URL.trim(),
        }
      : {
          key: env.BREVO_API_KEY.trim(),
          from: env.KOKORO_EMAIL.trim(),
          endpoint: env.BREVO_API_URL ?? 'https://api.brevo.com/v3/smtp/email',
        },
    ipHeader: (env.KOKORO_IP_HEADER ?? 'x-real-ip').toLowerCase(),
  };
}

let warned = false;

/** Quem está pedindo. Atrás da hospedagem, o endereço vem em um cabeçalho. */
export function clientOf(request, online) {
  const header = online && request.headers[online.ipHeader];
  // A verificação de saúde vem de dentro da hospedagem, sem cabeçalho.
  if (online && !header && !warned) {
    warned = true;
    console.warn(
      `Kokoro: cabeçalho ${online.ipHeader} ausente. Os limites por visitante juntam todo mundo. Veja docs/HOSPEDAGEM.md.`,
    );
  }
  const address = String(header || request.socket.remoteAddress || '');
  // No IPv6 cada casa tem um bloco inteiro: vale o bloco, não o endereço.
  return address.includes(':') && !address.includes('.')
    ? address.split(':').slice(0, 4).join(':')
    : address;
}

/** Limite simples por chave, em memória: até `max` a cada `span`. */
export function createLimiter() {
  const seen = new Map();
  setInterval(() => {
    for (const [key, entry] of seen) {
      if (entry.until < Date.now()) {
        seen.delete(key);
      }
    }
  }, MINUTE).unref();
  return (key, max, span) => {
    const now = Date.now();
    let entry = seen.get(key);
    if (!entry || entry.until < now) {
      entry = { count: 0, until: now + span };
      seen.set(key, entry);
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

/** Envia pelo script em docs/gmail.gs, publicado na conta Google. */
async function sendByGmail({ key, endpoint }, to, subject, text, html) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senha: key, para: to, assunto: subject, texto: text, html }),
    signal: AbortSignal.timeout(20000),
  });
  // O Google responde 200 até quando falha: só vale a confirmação do script.
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok !== true) {
    throw new Error(`Gmail recusou (${response.status} ${result.erro ?? 'sem confirmação'})`);
  }
}

export function createMailer(mail) {
  const { key, from, endpoint } = mail;
  return async function send(to, subject, lines) {
    const text = lines.join('\n\n');
    const html = `<div style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#1b1722">${lines
      .map((line) =>
        /^\d{6}$/.test(line)
          ? `<p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#d6245f">${line}</p>`
          : `<p>${line}</p>`,
      )
      .join('')}</div>`;
    if (mail.gmail) {
      return sendByGmail(mail, to, subject, text, html);
    }
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Kokoro', email: from },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      // O corpo pode repetir o endereço da pessoa: fica só o motivo.
      const { code } = await response.json().catch(() => ({}));
      throw new Error(`e-mail recusado (${response.status} ${code ?? ''})`);
    }
  };
}

/** Códigos de 6 dígitos: valem 15 minutos, uma vez, com 5 tentativas. */
export function createCodes({ db, send, secret }) {
  const hash = (userId, kind, code) =>
    crypto
      .createHmac('sha256', secret)
      .update(`${userId}:${kind}:${code}`)
      .digest('hex');

  return {
    async issue(user, kind) {
      const code = String(crypto.randomInt(1_000_000)).padStart(6, '0');
      await db.query(
        `insert into auth.codes (user_id, kind, hash, expires_at)
         values ($1, $2, $3, now() + interval '15 minutes')
         on conflict (user_id, kind) do update
           set hash = excluded.hash, expires_at = excluded.expires_at, tries = 0`,
        [user.id, kind, hash(user.id, kind, code)],
      );
      await send(
        user.email,
        kind === 'recovery' ? 'Sua nova senha no Kokoro' : 'Seu código do Kokoro',
        [
          kind === 'recovery'
            ? 'Use este código para criar uma nova senha:'
            : 'Use este código para confirmar seu e-mail:',
          code,
          'Ele vale por 15 minutos. Não passe o código para ninguém: a equipe do Kokoro nunca pede.',
          'Se não foi você, ignore este e-mail.',
        ],
      );
    },
    async check(user, kind, code) {
      // Conta a tentativa antes de comparar: pedidos juntos não furam as 5.
      const { rows } = await db.query(
        `update auth.codes set tries = tries + 1
         where user_id = $1 and kind = $2 and tries < 5 and expires_at > now()
         returning hash`,
        [user.id, kind],
      );
      const expected = Buffer.from(rows[0]?.hash ?? '');
      const received = Buffer.from(hash(user.id, kind, String(code)));
      if (
        expected.length !== received.length ||
        !crypto.timingSafeEqual(expected, received)
      ) {
        return false;
      }
      await db.query('delete from auth.codes where user_id = $1 and kind = $2', [
        user.id,
        kind,
      ]);
      return true;
    },
  };
}

/** Uma cópia por dia, guardando as últimas 7. Devolve o nome do arquivo. */
export async function backup(db, folder) {
  fs.mkdirSync(folder, { recursive: true });
  const name = `${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.tar.gz`;
  const copy = await db.dumpDataDir('gzip');
  // Só ganha o nome final inteira: uma queda no meio não deixa cópia ruim.
  const partial = path.join(folder, 'em-andamento');
  fs.writeFileSync(partial, Buffer.from(await copy.arrayBuffer()), {
    mode: 0o600,
  });
  fs.renameSync(partial, path.join(folder, name));
  const old = listBackups(folder).slice(0, -KEEP_BACKUPS);
  old.forEach((file) => fs.rmSync(path.join(folder, file)));
  return name;
}

export const listBackups = (folder) =>
  fs.existsSync(folder)
    ? fs.readdirSync(folder).filter((name) => name.endsWith('.tar.gz')).sort()
    : [];

/** Rotina diária: cópia do banco e limpeza do que venceu. */
export function startRoutine(db, folder) {
  async function run() {
    try {
      const last = listBackups(folder).at(-1);
      const age = last
        ? Date.now() - fs.statSync(path.join(folder, last)).mtimeMs
        : Infinity;
      if (age > DAY - MINUTE) {
        await db.exec(`
          delete from auth.codes where expires_at < now();
          delete from auth.sessions where used_at < now() - interval '60 days';
          delete from auth.users u where email_confirmed_at is null
            and created_at < now() - interval '2 days'
            and not exists (select 1 from public.profiles p where p.id = u.id);
        `);
        console.log(`Kokoro: cópia do banco salva (${await backup(db, folder)}).`);
      }
    } catch (error) {
      console.error('Kokoro: a rotina diária falhou', error);
    }
  }
  void run();
  setInterval(run, 60 * MINUTE).unref();
}
