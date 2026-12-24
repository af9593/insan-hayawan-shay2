import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type ConnStatus = 'connecting' | 'online' | 'offline';

export interface RoomOptions {
  code: string;
  /** Presence key: 'host' for the TV, the player id for phones. */
  key: string;
  onMessage: (event: string, payload: unknown) => void;
  onPresence: (keys: string[]) => void;
  onStatus: (status: ConnStatus) => void;
  /** Called every time the channel (re)joins. */
  onJoined?: () => void;
}

export interface Room {
  send: (event: string, payload: unknown) => void;
  close: () => void;
}

/**
 * One realtime channel per room, with a watchdog that rebuilds it if it
 * stays disconnected (phones sleeping, Wi-Fi hiccups).
 */
export function openRoom(opts: RoomOptions): Room {
  let channel: RealtimeChannel | null = null;
  let joined = false;
  let closed = false;
  let lastJoinAttempt = 0;
  const pending: Array<[string, unknown]> = [];

  const build = () => {
    if (closed) return;
    if (channel) supabase.removeChannel(channel);
    joined = false;
    lastJoinAttempt = Date.now();
    opts.onStatus('connecting');
    const ch = supabase.channel(`ihs-${opts.code}`, {
      config: { broadcast: { self: false, ack: false }, presence: { key: opts.key } },
    });
    channel = ch;
    ch.on('broadcast', { event: '*' }, (msg) => {
      if (ch === channel) opts.onMessage(msg.event, msg.payload);
    });
    ch.on('presence', { event: 'sync' }, () => {
      if (ch === channel) opts.onPresence(Object.keys(ch.presenceState()));
    });
    ch.subscribe((status) => {
      if (ch !== channel) return;
      if (status === 'SUBSCRIBED') {
        joined = true;
        opts.onStatus('online');
        ch.track({ at: Date.now() }).catch(() => undefined);
        while (pending.length) {
          const [e, p] = pending.shift()!;
          ch.send({ type: 'broadcast', event: e, payload: p }).catch(() => undefined);
        }
        opts.onJoined?.();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        joined = false;
        opts.onStatus('offline');
      }
    });
  };

  const watchdog = window.setInterval(() => {
    if (!joined && Date.now() - lastJoinAttempt > 8000) build();
  }, 2000);

  const onVisible = () => {
    if (document.visibilityState === 'visible' && !joined) build();
    else if (document.visibilityState === 'visible') opts.onJoined?.();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);

  build();

  return {
    send(event, payload) {
      if (channel && joined) channel.send({ type: 'broadcast', event, payload }).catch(() => undefined);
      else {
        pending.push([event, payload]);
        if (pending.length > 20) pending.shift();
      }
    },
    close() {
      closed = true;
      window.clearInterval(watchdog);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
      if (channel) supabase.removeChannel(channel);
      channel = null;
    },
  };
}
