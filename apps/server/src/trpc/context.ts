import { supabaseAuth } from '../lib/supabase';
import { db } from '../db';

export async function createContext({ req }: { req: Request }) {
  const authHeader = req.headers.get('authorization');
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
