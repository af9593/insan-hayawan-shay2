import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { params: { eventsPerSecond: 20 } },
});

/** A tiny read so the free project counts as active and is not paused. */
export function pingServer() {
  supabase.from('keepalive').select('id').limit(1).then(
    () => undefined,
    () => undefined,
  );
}
