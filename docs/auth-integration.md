# QuestLog Authentication & Authorization Guide

## Overview

Two-layer authentication system: Supabase Auth (user identity) + tRPC context (request authorization).

## Architecture

```
┌─────────────────┐
│  Supabase Auth  │ ← Signup, login, token management
│  (auth.users)   │
└────────┬────────┘
         │ JWT token
         ↓
┌─────────────────┐
│  tRPC Context   │ ← Validate token, extract user
│  (ctx.user)     │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  Procedures     │ ← Check ctx.user for authorization
│  (queries/mut)  │
└─────────────────┘
```

## Supabase Auth Setup

### Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create new project (PostgreSQL required)
3. Note credentials from **Settings > API**:
   - Project URL → SUPABASE_URL
   - anon key → SUPABASE_ANON_KEY
   - service_role key → SUPABASE_SERVICE_ROLE_KEY

### Enable Email/Password Auth

Default provider. Verify in **Authentication > Providers > Email**:
- [ ] Email confirmation enabled (optional)
- [ ] Double confirm email enabled (optional)

### Configure Redirect URLs

**Authentication > URL Configuration > Redirect URLs**:
```
http://localhost:5173/auth/callback
http://localhost:3000/auth/callback
https://yourdomain.com/auth/callback
```

Required for OAuth redirects and password reset emails.

### Enable OAuth (Optional)

#### GitHub OAuth
1. Create OAuth app: GitHub > Settings > Developer Settings > OAuth Apps > New
2. Set **Authorization callback URL** to:
   ```
   https://<project-ref>.supabase.co/auth/v1/callback
   ```
3. Copy Client ID and Secret
4. Add to Supabase: **Authentication > Providers > GitHub**

#### Google OAuth
1. Create credentials: Google Cloud Console > APIs & Services > Credentials > Create
2. Set **Authorized redirect URIs** to:
   ```
   https://<project-ref>.supabase.co/auth/v1/callback
   ```
3. Copy Client ID and Secret
4. Add to Supabase: **Authentication > Providers > Google**

### User Signup Trigger

Automatically create database rows on signup. Run in **Supabase > SQL Editor**:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**What it does**:
- Inserts row in `users` table when auth user created
- Sets `display_name` from metadata or email prefix
- Creates default `user_settings` row
- Runs automatically on signup

**When it runs**: After Supabase Auth inserts into auth.users

### Row-Level Security Policies

Restrict data access at database level. Run in **Supabase > SQL Editor**:

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Users: read/update own profile
CREATE POLICY "users_select_own" ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON users FOR UPDATE
  USING (auth.uid() = id);

-- Quests: full CRUD on own quests
CREATE POLICY "quests_select_own" ON quests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "quests_insert_own" ON quests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "quests_update_own" ON quests FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "quests_delete_own" ON quests FOR DELETE
  USING (auth.uid() = user_id);

-- Seasons: full CRUD on own
CREATE POLICY "seasons_select_own" ON seasons FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "seasons_insert_own" ON seasons FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "seasons_update_own" ON seasons FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "seasons_delete_own" ON seasons FOR DELETE
  USING (auth.uid() = user_id);

-- Badges: read own badges
CREATE POLICY "badges_select_own" ON badges FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "badges_insert_own" ON badges FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- User settings: full CRUD on own
CREATE POLICY "settings_select_own" ON user_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "settings_insert_own" ON user_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "settings_update_own" ON user_settings FOR UPDATE
  USING (auth.uid() = user_id);
```

**Purpose**: Prevent users from accessing other users' data via direct DB queries.

**Note**: Server-side (service_role) bypasses RLS. These policies are defense-in-depth for client requests.

---

## Server-Side Auth

### Initialize Supabase Clients

File: `apps/server/src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL) throw new Error('SUPABASE_URL is required');
if (!SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY is required');
if (!ANON_KEY) throw new Error('SUPABASE_ANON_KEY is required');

// Service role: bypasses RLS, used for server operations
export const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Auth client: used for JWT verification
export const supabaseAuth = createClient(SUPABASE_URL, ANON_KEY);
```

**Two clients**:
- `supabaseAdmin`: Full access, bypasses RLS. Server only.
- `supabaseAuth`: Limited access, respects RLS. Validates JWTs.

**Why two?**:
- Principle of least privilege
- Client-side auth (browser) should not have service role key
- Server can use admin for internal operations

### Extract User from JWT

File: `apps/server/src/trpc/context.ts`

```typescript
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
```

**How it works**:
1. Extract Authorization header
2. Check if it starts with "Bearer "
3. Call supabaseAuth.auth.getUser(token)
4. If valid, set ctx.user; else leave null

**Timing**: Runs for every tRPC request

### Define Protected Procedure

File: `apps/server/src/trpc/trpc.ts`

```typescript
import { initTRPC, TRPCError } from '@trpc/server';
import type { Context } from './context';

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});
```

**Usage**:
- `publicProcedure`: No auth required
- `protectedProcedure`: Throws UNAUTHORIZED if ctx.user is null

---

## Client-Side Auth

### Initialize Supabase Client

File: `apps/web/src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);
```

**Env vars** (.env.local):
```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx
```

### useAuth Hook

File: `apps/web/src/hooks/useAuth.ts`

```typescript
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .catch(() => {
        // Network error, leave state as null
      })
      .finally(() => setLoading(false));

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Cleanup subscription on unmount
    return () => subscription.unsubscribe();
  }, []);

  return { user, session, loading };
}
```

**Returns**:
- `user`: Supabase User object (null if not authenticated)
- `session`: Auth session with JWT token
- `loading`: True while checking initial session

**Side effects**:
- Calls getSession() on mount
- Subscribes to auth state changes
- Auto-refreshes token before expiry

### Using Auth in Components

```typescript
import { useAuth } from '../hooks/useAuth';

export function App() {
  const { user, session, loading } = useAuth();

  if (loading) return <div>Loading...</div>;

  if (!user) {
    return <LoginPage />;
  }

  return <Dashboard user={user} />;
}
```

### Signup

Using Supabase Auth UI (future):
```typescript
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from './lib/supabase';

export function SignupPage() {
  return (
    <Auth
      supabaseClient={supabase}
      appearance={{ theme: ThemeSupa }}
      theme="dark"
      redirectTo="http://localhost:5173/auth/callback"
      providers={['github', 'google']}
    />
  );
}
```

### Login

Same UI component handles both signup and login.

### Logout

```typescript
const handleLogout = async () => {
  await supabase.auth.signOut();
  // useAuth hook automatically updates state
};
```

---

## JWT Token Management

### Token Structure

JWT contains:
- `sub`: User ID (UUID)
- `email`: User email
- `iat`: Issued at (timestamp)
- `exp`: Expiration time (timestamp)
- `aud`: Audience (usually 'authenticated')

Decode at jwt.io to inspect.

### Token Lifespan

- **Issued**: On signup/login
- **Expiration**: Typically 1 hour
- **Refresh**: Automatic (Supabase SDK refreshes before expiry)
- **Storage**: localStorage (Supabase SDK handles)

### Token in Requests

Supabase client automatically adds to requests:
```
Authorization: Bearer <token>
```

For manual requests:
```bash
TOKEN=$(curl -s ... | jq -r '.session.access_token')
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/trpc/quests.list
```

### Token Expiration Handling

Supabase SDK auto-refreshes. Manual refresh:
```typescript
const { data, error } = await supabase.auth.refreshSession();
```

If refresh fails:
```typescript
if (error) {
  // Token expired permanently
  await supabase.auth.signOut();
  // Redirect to login
}
```

---

## Security Best Practices

### Server-Side

1. **Never expose service role key to client**
   - Store only in environment variables
   - Used only server-side for admin operations

2. **Always validate JWT on protected procedures**
   - Check ctx.user exists
   - Throw UNAUTHORIZED early

3. **Validate user ownership before modifying**
   ```typescript
   const quest = await db.query.quests.findFirst({
     where: eq(quests.id, questId),
   });

   if (!quest || quest.userId !== ctx.user.id) {
     throw new TRPCError({ code: 'FORBIDDEN' });
   }
   ```

4. **Use service role sparingly**
   - Only for internal background jobs
   - Never in user-triggered endpoints

### Client-Side

1. **Never store sensitive data in localStorage**
   - Supabase stores JWT (auto-refreshed)
   - Don't store password, API keys, etc.

2. **Always send HTTPS in production**
   - JWT in Authorization header only over HTTPS
   - localStorage vulnerable to XSS; HTTPS + CSP mitigate

3. **Validate input before sending to server**
   ```typescript
   if (!questTitle || questTitle.length === 0) {
     setError('Title required');
     return;
   }
   ```

4. **Handle token expiration gracefully**
   - Supabase SDK handles; trust it
   - Show "Please log in again" if refresh fails

5. **Set CORS properly**
   ```typescript
   // In server/index.ts (Hono)
   app.use(cors({
     origin: 'http://localhost:5173',
     credentials: true,
   }));
   ```

### Database-Level

1. **RLS policies enforce data isolation**
   - Server bypasses; handles authorization manually
   - Client cannot access other users' data

2. **Never trust client-sent user IDs**
   - Always use ctx.user.id from JWT
   - Ignore user_id from request body

3. **Audit sensitive operations**
   - Log quest completions, season endings, etc. (future)

---

## Troubleshooting

### "UNAUTHORIZED" Error

**Cause**: Missing or invalid JWT

**Fix**:
1. Check Authorization header sent
2. Verify token hasn't expired
3. Check SUPABASE_ANON_KEY is correct
4. Try signing out and back in

```typescript
const { data } = await supabase.auth.getSession();
console.log('Token:', data.session?.access_token); // should exist
```

### "User not found in JWT"

**Cause**: JWT valid but user doesn't exist in database

**Fix**:
1. Ensure signup trigger created users row
2. Check users table has user.id matching auth.users.id
3. Re-signup if trigger didn't fire

### RLS Policy Denies Access

**Cause**: Client query violates RLS policy

**Examples**:
```sql
-- Denied: trying to read other user's quest
SELECT * FROM quests WHERE id = 'other-user-quest-id';

-- Allowed: reading own quests
SELECT * FROM quests WHERE user_id = auth.uid();
```

**Fix**:
1. Add RLS policy
2. Or use server-side query (service role bypasses)
3. Verify `auth.uid()` matches `user_id` in query

### Token Not Refreshing

**Cause**: Network error or Supabase down

**Fix**:
1. Check network connection
2. Check Supabase status page
3. Manual refresh:
```typescript
const { error } = await supabase.auth.refreshSession();
if (error) {
  // Force re-login
  await supabase.auth.signOut();
}
```

---

## Testing Auth

### Manual Testing

1. **Signup**:
   ```bash
   curl -X POST https://xxx.supabase.co/auth/v1/signup \
     -H "apikey: $ANON_KEY" \
     -d '{"email":"test@test.com","password":"password123"}'
   ```

2. **Login**:
   ```bash
   curl -X POST https://xxx.supabase.co/auth/v1/token?grant_type=password \
     -d 'email=test@test.com&password=password123'
   ```

3. **Call tRPC endpoint**:
   ```bash
   curl -X POST http://localhost:3000/trpc/quests.list \
     -H "Authorization: Bearer $TOKEN"
   ```

### Automated Testing (Future)

Use test user:
```typescript
beforeAll(async () => {
  await supabase.auth.signUp({
    email: 'test@example.com',
    password: 'TestPassword123!',
  });
});

test('protectedProcedure requires auth', async () => {
  const result = await caller.quests.list(); // no token
  expect(result).toThrow('UNAUTHORIZED');
});
```

---

## Document Metadata

- **Version**: 1.0
- **Last Updated**: 2026-03-03
- **Status**: Phase 2 implementation
- **Author**: QuestLog Team
