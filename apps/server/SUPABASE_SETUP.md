# Supabase Setup Guide

## 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note these values from Settings > API:
   - Project URL → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `anon` public key → `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`
3. Note DB connection strings from Settings > Database:
   - Connection pooler (port 6543) → `DATABASE_URL`
   - Direct connection (port 5432) → `DATABASE_MIGRATION_URL`

## 2. Configure Auth Providers

### Email/Password
- Enabled by default in Authentication > Providers

### GitHub OAuth
1. Create OAuth app at GitHub > Settings > Developer Settings > OAuth Apps
2. Set callback URL: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Add Client ID and Secret in Supabase Auth > Providers > GitHub

### Google OAuth
1. Create OAuth credentials in Google Cloud Console > APIs > Credentials
2. Set authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Add Client ID and Secret in Supabase Auth > Providers > Google

### Redirect URLs
Add to Authentication > URL Configuration > Redirect URLs:
- `http://localhost:5173/auth/callback` (dev)
- `https://yourdomain.com/auth/callback` (prod, add later)

## 3. Run Migrations

```bash
# Fill .env with real credentials first
cd apps/server
bun run db:generate
bun run db:migrate
```

## 4. Apply RLS Policies

Run in Supabase SQL Editor (SQL Editor > New Query):

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Users: read/update own row
CREATE POLICY "users_select_own" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_update_own" ON users FOR UPDATE USING (auth.uid() = id);

-- Quests: full CRUD on own quests
CREATE POLICY "quests_all_own" ON quests FOR ALL USING (auth.uid() = user_id);

-- Seasons: full CRUD on own seasons
CREATE POLICY "seasons_all_own" ON seasons FOR ALL USING (auth.uid() = user_id);

-- Badges: select and insert own
CREATE POLICY "badges_select_own" ON badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "badges_insert_own" ON badges FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User settings: full CRUD on own
CREATE POLICY "settings_all_own" ON user_settings FOR ALL USING (auth.uid() = user_id);
```

> Note: Server uses service role key (bypasses RLS). These policies are defense-in-depth.

## 5. Create User Signup Trigger

Run in Supabase SQL Editor:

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

This automatically creates rows in `users` and `user_settings` when a new user signs up.
