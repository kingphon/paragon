import type { Context as HonoContext } from 'hono';
import { supabaseAuth } from '../lib/supabase';
import { db } from '../db';

export async function createContext({ req }: { req: HonoContext['req'] }) {
  const authHeader = req.header('authorization');
  let user = null;

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const { data, error } = await supabaseAuth.auth.getUser(token);
    if (!error && data.user) {
      user = data.user;
    }
  }

  return { user, db };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
