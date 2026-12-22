import { create } from 'zustand';

import { api } from '../data';
import { messageOf } from '../data/errors';
import type { Connection, LikeItem, Notice } from '../data/types';

interface InboxState {
  loaded: boolean;
  error: string;
  connections: Connection[];
  received: LikeItem[];
  sent: LikeItem[];
  notices: Notice[];
}

const EMPTY: InboxState = {
  loaded: false,
  error: '',
  connections: [],
  received: [],
  sent: [],
  notices: [],
};

export const useInbox = create<InboxState>(() => EMPTY);

let running: Promise<void> | null = null;
let again = false;
/** Muda a cada sessão, para descartar respostas da conta anterior. */
let session = 0;

async function load(current: number): Promise<void> {
  try {
    const [connections, likes, notices] = await Promise.all([
      api.connections(),
      api.likes(),
      api.notices(),
    ]);
    if (current === session) {
      useInbox.setState({
        loaded: true,
        error: '',
        connections,
        ...likes,
        notices,
      });
    }
  } catch (error) {
    if (current === session) {
      useInbox.setState({ loaded: true, error: messageOf(error) });
    }
  }
}

/** Atualiza tudo; pedidos durante uma atualização viram um só no final. */
export function refreshInbox(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await load(session);
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

export function startInbox(): () => void {
  session += 1;
  useInbox.setState(EMPTY);
  void refreshInbox();

  // Várias mudanças seguidas (mensagem + aviso) geram uma só consulta.
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stop = api.watchInbox(() => {
    timer ??= setTimeout(() => {
      timer = null;
      void refreshInbox();
    }, 250);
  });
  return () => {
    session += 1;
    if (timer) {
      clearTimeout(timer);
    }
    stop();
    useInbox.setState(EMPTY);
  };
}

export const unreadCount = (state: InboxState) =>
  state.connections.reduce((total, item) => total + item.unread, 0);

export const newNotices = (state: InboxState) =>
  state.notices.filter((notice) => !notice.read && notice.type !== 'message')
    .length;
