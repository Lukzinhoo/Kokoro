/** Tempo real, no protocolo (Phoenix 2.0) que o supabase-js usa. */
import { WebSocketServer } from 'ws';

import { WATCHED } from './database.mjs';

/** Quadro binário de broadcast enviado pelo cliente. */
function decodeBroadcast(data) {
  const [kind, joinRef, ref, topic, event, metadata, encoding] = data;
  if (kind !== 3 || encoding !== 1) {
    return null;
  }
  let offset = 7;
  const take = (size) => {
    const text = data.subarray(offset, offset + size).toString('utf8');
    offset += size;
    return text;
  };
  const frame = [take(joinRef), take(ref), take(topic), 'broadcast'];
  const name = take(event);
  take(metadata);
  const payload = JSON.parse(data.subarray(offset).toString('utf8') || '{}');
  return [...frame, { type: 'broadcast', event: name, payload }];
}

export function attachRealtime(server, { database, tokens }) {
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024,
  });
  /** Cada canal aberto: conexão, assunto, pessoa e tabelas acompanhadas. */
  const channels = new Set();
  let nextId = 1;

  server.on('upgrade', (request, socket, head) => {
    if (!request.url.startsWith('/realtime/v1/websocket')) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(request, socket, head, (ws) => accept(ws));
  });

  /** As políticas de realtime.messages decidem quem entra no canal. */
  async function allowed(claims, topic) {
    if (!claims) {
      return false;
    }
    try {
      await database.as(
        claims,
        (tx) =>
          tx.query(
            "insert into realtime.messages (topic, extension) values ($1, 'broadcast')",
            [topic],
          ),
        { topic },
      );
      await database.raw.query('delete from realtime.messages');
      return true;
    } catch {
      return false;
    }
  }

  function accept(ws) {
    const mine = new Map();
    const send = (...frame) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(frame));
      }
    };
    const leave = (topic) => {
      channels.delete(mine.get(topic));
      mine.delete(topic);
    };

    async function receive(data, isBinary) {
      const frame = isBinary ? decodeBroadcast(data) : JSON.parse(data);
      if (!frame) {
        return;
      }
      const [joinRef, ref, topic, event, payload] = frame;
      const reply = (status, response = {}) =>
        send(joinRef, ref, topic, 'phx_reply', { status, response });
      const channel = mine.get(topic);

      if (event === 'heartbeat') {
        reply('ok');
      } else if (event === 'phx_join') {
        const name = topic.replace('realtime:', '');
        const claims = tokens.read(payload.access_token);
        const { config = {} } = payload;
        // Todo canal exige login, até os públicos.
        if (!claims || (config.private && !(await allowed(claims, name)))) {
          reply('error', { reason: 'Unauthorized' });
          return;
        }
        leave(topic);
        const watching = (config.postgres_changes ?? []).map((filter) => ({
          ...filter,
          id: nextId++,
        }));
        const created = {
          topic,
          claims,
          watching,
          isPrivate: Boolean(config.private),
          send: (name2, value) => send(joinRef, null, topic, name2, value),
        };
        mine.set(topic, created);
        channels.add(created);
        reply('ok', { postgres_changes: watching });
        if (watching.length > 0) {
          created.send('system', {
            status: 'ok',
            extension: 'postgres_changes',
            message: 'Subscribed to PostgreSQL',
            channel: name,
          });
        }
      } else if (event === 'access_token' && channel) {
        channel.claims = tokens.read(payload.access_token) ?? channel.claims;
      } else if (event === 'phx_leave') {
        leave(topic);
        reply('ok');
      } else if (event === 'broadcast' && channel) {
        // Confere de novo: o match pode ter acabado com o canal aberto.
        if (
          channel.isPrivate &&
          !(await allowed(channel.claims, topic.replace('realtime:', '')))
        ) {
          return;
        }
        for (const other of channels) {
          if (
            other !== channel &&
            other.topic === topic &&
            other.isPrivate === channel.isPrivate
          ) {
            other.send('broadcast', payload);
          }
        }
        if (ref) {
          reply('ok');
        }
      }
    }

    ws.on('message', (data, isBinary) =>
      receive(data, isBinary).catch((error) =>
        console.error('Kokoro: erro no tempo real', error.message),
      ),
    );
    ws.on('close', () => [...mine.keys()].forEach(leave));
    ws.on('error', () => ws.terminate());
  }

  function matches({ event, table, filter }, change) {
    const [column, value] = filter ? filter.split('=eq.') : [];
    return (
      (event === '*' || event === change.type) &&
      table === change.table &&
      (!column || change.row[column] === value)
    );
  }

  return database.onChange(async (change) => {
    const keys = WATCHED[change.table];
    for (const channel of channels) {
      const ids = channel.watching
        .filter((item) => matches(item, change))
        .map((item) => item.id);
      // Sessão vencida para de receber até o app renovar.
      if (ids.length === 0 || channel.claims.exp < Date.now() / 1000) {
        continue;
      }
      // Lê a linha como a pessoa: se ela não pode ver, não recebe nada.
      let record = null;
      if (change.type === 'DELETE') {
        const mayKnow =
          change.row.user_id === channel.claims.sub ||
          (change.row.match_id &&
            (
              await database.as(channel.claims, (tx) =>
                tx.query('select public.is_my_match($1) as ok', [
                  change.row.match_id,
                ]),
              )
            ).rows[0].ok);
        if (!mayKnow) {
          continue;
        }
      } else {
        const { rows } = await database.as(channel.claims, (tx) =>
          tx.query(
            `select to_jsonb(t) as record from public.${change.table} t where ${keys
              .map((key, index) => `${key} = $${index + 1}`)
              .join(' and ')}`,
            keys.map((key) => change.row[key]),
          ),
        );
        record = rows[0]?.record;
        if (!record) {
          continue;
        }
      }
      channel.send('postgres_changes', {
        ids,
        data: {
          schema: 'public',
          table: change.table,
          type: change.type,
          commit_timestamp: new Date().toISOString(),
          columns: [],
          errors: null,
          record: record ?? {},
          old_record: change.type === 'DELETE' ? change.row : {},
        },
      });
    }
  });
}
