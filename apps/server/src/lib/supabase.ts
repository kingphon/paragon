import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL) throw new Error('SUPABASE_URL is required');
if (!SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY is required');
if (!ANON_KEY) throw new Error('SUPABASE_ANON_KEY is required');

// Admin client: bypasses RLS, used for server-side data operations
export const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Auth client: used only for JWT token verification
export const supabaseAuth = createClient(SUPABASE_URL, ANON_KEY);
