import { createClient } from '@supabase/supabase-js';

let client = null;

export function getDb() {
  if (!client) {
    client = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SECRET_KEY,
    );
  }
  return client;
}
