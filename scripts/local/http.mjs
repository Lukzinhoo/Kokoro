/** Login, funções do banco e arquivos, no formato que o supabase-js espera. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { clientOf, createLimiter } from './online.mjs';

/** Sem servidor de e-mail, o código de confirmação é sempre este. */
const CODE = '123456';
const TOKEN_SECONDS = 3600;
const MAX_BODY = 6 * 1024 * 1024;
const MAX_FAILURES = 10;
const MINUTE = 60 * 1000;
/** Guardado em vez do token: uma cópia do banco não abre sessões. */
const sealed = (token) =>
  `sha256:${crypto.createHash('sha256').update(token).digest('hex')}`;

class HttpError extends Error {
  constructor(status, code, message = code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createTokens(secret) {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const sign = (text) =>
    crypto.createHmac('sha256', secret).update(text).digest('base64url');
  return {
    issue(claims, seconds) {
      const now = Math.floor(Date.now() / 1000);
      const head = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ ...claims, iat: now, exp: now + seconds })}`;
      return `${head}.${sign(head)}`;
    },
    read(token) {
      const [head, body, signature] = String(token ?? '').split('.');
      if (!signature) {
        return null;
      }
      const expected = Buffer.from(sign(`${head}.${body}`));
      const received = Buffer.from(signature);
      if (
        expected.length !== received.length ||
        !crypto.timingSafeEqual(expected, received)
      ) {
        return null;
      }
      const claims = JSON.parse(Buffer.from(body, 'base64url').toString());
      return claims.exp > Date.now() / 1000 ? claims : null;
    },
  };
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'too_large'));
        request.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

/** `online` e `codes` só existem no servidor aberto na internet. */
export function createApi({ database, tokens, files, online, codes, send: mail }) {
  const db = database.raw;
  const failures = new Map();
  const within = createLimiter();
  let signatures = null;

  // ── Login ──

  const publicUser = (user) => ({
    id: user.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: user.email,
    email_confirmed_at: user.email_confirmed_at,
    created_at: user.created_at,
    app_metadata: { provider: 'email' },
    user_metadata: {},
    identities: [],
  });

  async function findUser(column, value) {
    const { rows } = await db.query(
      `select * from auth.users where ${column} = $1`,
      [value],
    );
    return rows[0];
  }

  function sessionFor(user, id, refresh) {
    return {
      access_token: tokens.issue(
        {
          sub: user.id,
          aud: 'authenticated',
          role: 'authenticated',
          email: user.email,
          session_id: id,
        },
        TOKEN_SECONDS,
      ),
      token_type: 'bearer',
      expires_in: TOKEN_SECONDS,
      refresh_token: refresh,
      user: publicUser(user),
    };
  }

  async function startSession(user) {
    const refresh = crypto.randomBytes(24).toString('base64url');
    const { rows } = await db.query(
      `insert into auth.sessions (user_id, refresh_token)
       values ($1, $2) returning id`,
      [user.id, sealed(refresh)],
    );
    return sessionFor(user, rows[0].id, refresh);
  }

  function checkStrength(password) {
    const strong =
      typeof password === 'string' &&
      password.length >= 8 &&
      password.length <= 72 &&
      [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9\s]/].every((rule) =>
        rule.test(password),
      );
    if (!strong) {
      throw new HttpError(422, 'weak_password');
    }
  }

  /** Trava tentativas em série de adivinhar senha ou código. */
  async function guarded(email, attempt) {
    const recent = (failures.get(email) ?? []).filter(
      (at) => at > Date.now() - 10 * 60 * 1000,
    );
    if (recent.length >= MAX_FAILURES) {
      throw new HttpError(429, 'over_request_rate_limit');
    }
    try {
      const result = await attempt();
      failures.delete(email);
      return result;
    } catch (error) {
      failures.set(email, [...recent, Date.now()]);
      throw error;
    }
  }

  const passwordHash = `crypt($2, gen_salt('bf', 10))`;

  /**
   * Redes de celular juntam muita gente no mesmo endereço, então o limite por
   * endereço é folgado e o por e-mail, apertado.
   */
  function limitAuth(route, client, email) {
    if (!online) {
      return;
    }
    const sends = ['signup', 'resend', 'recover'].includes(route);
    const allowed = sends
      ? within(`send:${client}`, 40, 60 * MINUTE) &&
        within(`mail:${email}`, 5, 60 * MINUTE)
      : within(`auth:${client}`, 200, 10 * MINUTE);
    if (!allowed) {
      throw new HttpError(429, 'over_request_rate_limit');
    }
  }

  async function sendCode(user, kind) {
    try {
      await codes.issue(user, kind);
    } catch (error) {
      console.error('Kokoro: não foi possível enviar o e-mail:', error.message);
      throw new HttpError(502, 'email_send_failed');
    }
  }

  async function auth(method, route, query, body, claims, client) {
    const email = String(body?.email ?? '').trim().toLowerCase();
    limitAuth(route, client, email);

    if (route === 'signup') {
      checkStrength(body.password);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'validation_failed');
      }
      const { rows } = await db.query(
        `insert into auth.users (email, encrypted_password)
         values ($1, ${passwordHash})
         on conflict (email) do update
           set encrypted_password = excluded.encrypted_password
           where auth.users.email_confirmed_at is null
         returning *`,
        [email, body.password],
      );
      if (codes && rows[0]) {
        await sendCode(rows[0], 'email');
      } else if (codes) {
        // Mesma espera e mesma resposta; só quem lê o e-mail fica sabendo.
        await mail(email, 'Você já tem conta no Kokoro', [
          'Alguém tentou criar uma conta com este e-mail, mas você já tem uma.',
          'Para entrar, use sua senha ou toque em “Esqueci minha senha”.',
          'Se não foi você, ignore este e-mail.',
        ]).catch((error) => {
          console.error('Kokoro: não foi possível enviar o e-mail:', error.message);
          throw new HttpError(502, 'email_send_failed');
        });
      }
      // Conta que já existe recebe a mesma resposta, sem revelar isso.
      return publicUser(
        rows[0] ?? { id: crypto.randomUUID(), email, created_at: new Date() },
      );
    }
    if (route === 'resend') {
      const user = codes && (await findUser('email', email));
      if (user && !user.email_confirmed_at) {
        await sendCode(user, 'email');
      }
      return {};
    }
    if (route === 'recover') {
      await db.query(
        'update auth.users set recovery_sent_at = now() where email = $1',
        [email],
      );
      const user = codes && (await findUser('email', email));
      if (user) {
        // Sem esperar: a demora não pode revelar quem tem conta. A falha fica
        // no registro do servidor.
        void sendCode(user, 'recovery').catch(() => {});
      }
      return {};
    }
    if (route === 'verify') {
      return guarded(email, async () => {
        const user = await findUser('email', email);
        const waiting =
          body.type === 'recovery'
            ? user?.recovery_sent_at
            : user && !user.email_confirmed_at;
        const kind = body.type === 'recovery' ? 'recovery' : 'email';
        const right =
          waiting &&
          (codes
            ? await codes.check(user, kind, body.token)
            : body.token === CODE);
        if (!right) {
          throw new HttpError(403, 'otp_expired');
        }
        await db.query(
          `update auth.users set recovery_sent_at = null,
             email_confirmed_at = coalesce(email_confirmed_at, now())
           where id = $1`,
          [user.id],
        );
        return startSession(await findUser('id', user.id));
      });
    }
    if (route === 'token' && query.get('grant_type') === 'password') {
      return guarded(email, async () => {
        const { rows } = await db.query(
          `select * from auth.users where email = $1
             and encrypted_password = crypt($2, encrypted_password)`,
          [email, String(body.password ?? '')],
        );
        if (!rows[0]) {
          throw new HttpError(400, 'invalid_credentials');
        }
        if (!rows[0].email_confirmed_at) {
          throw new HttpError(400, 'email_not_confirmed');
        }
        return startSession(rows[0]);
      });
    }
    if (route === 'token' && query.get('grant_type') === 'refresh_token') {
      const refresh = String(body.refresh_token ?? '');
      // O segundo formato é o das sessões abertas antes desta versão.
      const { rows } = await db.query(
        `update auth.sessions s set used_at = now(), refresh_token = $1
         from auth.users u
         where u.id = s.user_id and (s.refresh_token = $1
           or (s.refresh_token = $2 and $2 not like 'sha256:%'))
         returning u.*, s.id as session_id`,
        [sealed(refresh), refresh],
      );
      if (!rows[0]) {
        throw new HttpError(400, 'refresh_token_not_found');
      }
      return sessionFor(rows[0], rows[0].session_id, body.refresh_token);
    }

    // Daqui em diante, só com sessão.
    const user = claims && (await findUser('id', claims.sub));
    if (!user) {
      throw new HttpError(403, 'user_not_found');
    }
    if (route === 'user' && method === 'GET') {
      return publicUser(user);
    }
    if (route === 'user' && method === 'PUT') {
      checkStrength(body.password);
      const { rows } = await db.query(
        `update auth.users set encrypted_password = ${passwordHash}
         where id = $1 and encrypted_password <> crypt($2, encrypted_password)
         returning *`,
        [user.id, body.password],
      );
      if (!rows[0]) {
        throw new HttpError(422, 'same_password');
      }
      return publicUser(rows[0]);
    }
    if (route === 'logout') {
      const scope = query.get('scope') ?? 'global';
      await db.query(
        `delete from auth.sessions where user_id = $1 and case $2
           when 'local' then id = $3 when 'others' then id <> $3 else true end`,
        [user.id, scope, claims.session_id],
      );
      return null;
    }
    throw new HttpError(404, 'not_found');
  }

  // ── Funções do banco ──

  async function rpc(name, body, claims) {
    if (!signatures) {
      const { rows } = await db.query(`
        select p.proname as name, p.prorettype::regtype::text as returns,
          array(select json_build_object('name', p.proargnames[i],
              'type', p.proargtypes[i - 1]::regtype::text)
            from generate_series(1, p.pronargs) i) as args
        from pg_proc p where p.pronamespace = 'public'::regnamespace`);
      signatures = new Map(rows.map((row) => [row.name, row]));
    }
    const found = signatures.get(name);
    const given = Object.keys(body ?? {});
    const args = (found?.args ?? []).filter((arg) => given.includes(arg.name));
    if (!found || args.length !== given.length) {
      throw new HttpError(404, 'PGRST202', 'função não encontrada');
    }
    const quote = (text) => `"${text.replaceAll('"', '""')}"`;
    const sql = args.length
      ? `with a as (select * from jsonb_to_record($1::jsonb) as x (${args
          .map((arg) => `${quote(arg.name)} ${arg.type}`)
          .join(', ')}))
         select public.${quote(name)}(${args
           .map((arg) => `${quote(arg.name)} := (select ${quote(arg.name)} from a)`)
           .join(', ')}) as result`
      : `select public.${quote(name)}() as result`;
    const { rows } = await database.as(claims, (tx) =>
      tx.query(sql, args.length ? [JSON.stringify(body)] : []),
    );
    return found.returns === 'void' ? null : rows[0].result;
  }

  // ── Arquivos ──

  const fileOf = (id) => path.join(files, `${id}.jpg`);

  async function visible(claims, bucket, names) {
    const { rows } = await database.as(claims, (tx) =>
      tx.query(
        `select id, name from storage.objects
         where bucket_id = $1 and name = any ($2::text[])`,
        [bucket, names],
      ),
    );
    return new Map(rows.map((row) => [row.name, row.id]));
  }

  const signedUrl = (bucket, name, id, seconds) =>
    `/object/sign/${bucket}/${name}?token=${tokens.issue({ file: id }, Math.min(Number(seconds) || 60, 86400))}`;

  async function storage(method, parts, body, raw, type, claims) {
    if (!claims) {
      throw new HttpError(403, 'not_authenticated');
    }
    const [area, bucket, ...rest] = parts;
    if (method === 'POST' && area === 'sign') {
      if (rest.length > 0) {
        const name = rest.join('/');
        const id = (await visible(claims, bucket, [name])).get(name);
        if (!id) {
          throw new HttpError(400, 'not_found', 'Object not found');
        }
        return { signedURL: signedUrl(bucket, name, id, body.expiresIn) };
      }
      const found = await visible(claims, bucket, body.paths);
      return body.paths.map((name) => {
        const id = found.get(name);
        return id
          ? {
              path: name,
              error: null,
              signedURL: signedUrl(bucket, name, id, body.expiresIn),
            }
          : { path: name, error: 'not_found', signedURL: null };
      });
    }
    if (method === 'POST' && area === 'list') {
      const prefix = `${body.prefix}/`;
      const { rows } = await database.as(claims, (tx) =>
        tx.query(
          `select id, name from storage.objects
           where bucket_id = $1 and starts_with(name, $2)`,
          [bucket, prefix],
        ),
      );
      return rows.map(({ id, name }) => ({
        id,
        name: name.slice(prefix.length),
      }));
    }
    if (method === 'DELETE') {
      const { rows } = await database.as(claims, (tx) =>
        tx.query(
          `delete from storage.objects
           where bucket_id = $1 and name = any ($2::text[]) returning id, name`,
          [area, body.prefixes],
        ),
      );
      for (const { id } of rows) {
        fs.rmSync(fileOf(id), { force: true });
      }
      return rows;
    }
    if (method === 'POST') {
      // Só JPEG de verdade: confere o começo do arquivo, não só o rótulo.
      const isJpeg = raw[0] === 0xff && raw[1] === 0xd8 && raw[2] === 0xff;
      if (type !== 'image/jpeg' || !isJpeg || raw.length > 5 * 1024 * 1024) {
        throw new HttpError(415, 'invalid_mime_type');
      }
      if (!within(`upload:${claims.sub}`, 60, 60 * MINUTE)) {
        throw new HttpError(429, 'rate_limited');
      }
      const name = [bucket, ...rest].join('/');
      const id = crypto.randomUUID();
      fs.writeFileSync(fileOf(id), raw);
      try {
        await database.as(claims, (tx) =>
          tx.query(
            'insert into storage.objects (id, bucket_id, name) values ($1, $2, $3)',
            [id, area, name],
          ),
        );
      } catch (error) {
        fs.rmSync(fileOf(id), { force: true });
        throw error;
      }
      return { Id: id, Key: `${area}/${name}` };
    }
    throw new HttpError(404, 'not_found');
  }

  // ── Entrada ──

  function send(response, status, value) {
    response.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    response.end(value === null ? '' : JSON.stringify(value));
  }

  /** Devolve false se o endereço não é da API. */
  return async function handle(request, response) {
    let url;
    let service, version, parts;
    try {
      url = new URL(request.url, 'http://local');
      [service, version, ...parts] = url.pathname
        .slice(1)
        .split('/')
        .map(decodeURIComponent);
    } catch {
      send(response, 400, { code: 'bad_request', message: 'bad_request' });
      return true;
    }
    if (version !== 'v1' || !['auth', 'rest', 'storage'].includes(service)) {
      return false;
    }
    try {
      const client = clientOf(request, online);
      if (online && !within(`all:${client}`, 1500, MINUTE)) {
        throw new HttpError(429, 'rate_limited');
      }
      if (service === 'storage' && request.method === 'GET') {
        const claims = tokens.read(url.searchParams.get('token'));
        const file = claims?.file && fileOf(claims.file);
        if (!file || !fs.existsSync(file)) {
          throw new HttpError(400, 'not_found');
        }
        response.writeHead(200, {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        });
        fs.createReadStream(file).pipe(response);
        return true;
      }

      const raw = await readBody(request);
      const type = request.headers['content-type'] ?? '';
      let body = {};
      if (type.includes('json') && raw.length) {
        try {
          body = JSON.parse(raw) ?? {};
        } catch {
          throw new HttpError(400, 'bad_json');
        }
      }
      const claims = tokens.read(
        request.headers.authorization?.replace('Bearer ', ''),
      );
      let result;
      if (service === 'auth') {
        result = await auth(
          request.method,
          parts[0],
          url.searchParams,
          body,
          claims,
          client,
        );
      } else if (service === 'rest' && parts[0] === 'rpc') {
        result = await rpc(parts[1], body, claims);
      } else if (service === 'storage' && parts[0] === 'object') {
        result = await storage(
          request.method,
          parts.slice(1),
          body,
          raw,
          type,
          claims,
        );
      } else {
        throw new HttpError(404, 'not_found');
      }
      const empty = result === null && service !== 'rest';
      if (empty || result === undefined) {
        send(response, 204, null);
      } else {
        send(response, 200, result ?? undefined);
      }
    } catch (error) {
      const known = error instanceof HttpError;
      const fromDatabase = !known && /^[0-9A-Z]{5}$/.test(error.code ?? '');
      if (!known && !fromDatabase) {
        console.error('Kokoro: erro no servidor local', error);
      }
      const code = known || fromDatabase ? error.code : 'unexpected';
      send(
        response,
        known ? error.status : code === '42501' ? 403 : fromDatabase ? 400 : 500,
        {
          code,
          error_code: code,
          msg: error.message,
          message: known || fromDatabase ? error.message : 'erro interno',
        },
      );
    }
    return true;
  };
}
