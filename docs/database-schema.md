# QuestLog Database Schema

## Overview

PostgreSQL database managed with Drizzle ORM. 5 tables with cascading relationships, 3 enums for quest ranks/statuses.

## Tables

### users

Core user entity, linked to Supabase auth.users.

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,              -- matches auth.users.id
  email TEXT NOT NULL UNIQUE,       -- from auth.users.email
  display_name TEXT,                -- user's chosen display name
  lifetime_xp INTEGER DEFAULT 0,    -- cumulative XP across all seasons
  level INTEGER DEFAULT 1,          -- calculated from lifetime_xp
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Key Points**:
- `id` is UUID, must match auth.users.id (enforced by trigger)
- `email` indexed (unique constraint)
- `level` is denormalized for quick access; recalculate on XP change
- `created_at` auto-populated by Supabase trigger

**Relationships**:
- Has many: seasons, quests, badges, user_settings
- Cascade delete: removes all associated seasons, quests, badges

**RLS Policies**:
- SELECT: users can read their own row
- UPDATE: users can update their own row
- Server (service role): full access

---

### seasons

Track seasonal progression and XP targets.

```sql
CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,         -- e.g., Season 1, Season 2
  xp_target INTEGER NOT NULL,      -- goal XP for season
  xp_earned INTEGER DEFAULT 0,     -- current XP in season
  status season_status DEFAULT 'active',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, number)          -- one season per user per number
);
```

**Key Points**:
- Composite unique key: (user_id, number) prevents duplicate season numbers
- `xp_target` typically 500-5000 depending on difficulty
- `xp_earned` incremented when quests completed
- `ended_at` NULL until season completed

**Relationships**:
- Belongs to: users
- Has many: quests (optional via seasonId), badges
- Cascade delete on user deletion
- Quests set seasonId to NULL on season deletion (not cascade)

**RLS Policies**:
- ALL: users full CRUD on own seasons
- Server (service role): full access

---

### quests

Individual tasks with RPG metadata.

```sql
CREATE TABLE quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,                -- optional details
  rank quest_rank DEFAULT 'F',     -- difficulty: F, D, C, B, A, S
  xp_reward INTEGER DEFAULT 10,    -- should match rank_to_xp mapping
  status quest_status DEFAULT 'active',  -- active, completed, archived
  due_date TIMESTAMP WITH TIME ZONE,
  is_rest_quest BOOLEAN DEFAULT FALSE,  -- passive XP, wellness feature
  completed_at TIMESTAMP WITH TIME ZONE,
  season_id UUID REFERENCES seasons(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Key Points**:
- `rank` determines `xp_reward` (F=10, D=20, C=40, B=80, A=160, S=320)
- `status` transitions: active → completed → archived (or active → archived)
- `completed_at` set when status changes to completed
- `is_rest_quest` = TRUE: don't count toward season progress, but award XP (wellness)
- `season_id` optional; quest can exist without season
- `due_date` for optional deadline feature

**Relationships**:
- Belongs to: users, seasons (optional)
- Cascade delete on user deletion
- Set seasonId to NULL on season deletion

**RLS Policies**:
- ALL: users full CRUD on own quests
- Server (service role): full access

**Indexes**:
- (user_id, status) for filtering by user & status
- (user_id, season_id) for season-based queries
- (due_date) for deadline features

---

### badges

Achievements earned per season.

```sql
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  season_id UUID NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  type TEXT NOT NULL,              -- e.g., 'first_quest', 'all_s_rank', 'speedrunner'
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Key Points**:
- `type` is string; future: could be ENUM if set is finite
- Examples: 'first_quest', 'all_s_rank', 'speedrunner', 'wellness', 'consistent'
- `earned_at` immutable; created once, never updated

**Relationships**:
- Belongs to: users, seasons
- Cascade delete on user or season deletion

**RLS Policies**:
- SELECT: users can read own badges
- INSERT: users can insert own badges
- DELETE: not allowed (immutable achievements)
- Server (service role): full access

---

### user_settings

Preferences and configuration per user.

```sql
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sound_enabled BOOLEAN DEFAULT TRUE,
  animations_enabled BOOLEAN DEFAULT TRUE,
  wellness_enabled BOOLEAN DEFAULT FALSE,  -- prevent overwork
  default_xp_target INTEGER DEFAULT 500,   -- for new seasons
  timezone TEXT DEFAULT 'UTC'               -- user's timezone
);
```

**Key Points**:
- 1:1 with users (primary key is foreign key)
- Created automatically on user signup (trigger)
- `wellness_enabled` = TRUE: weekly XP cap, nudge to rest
- `default_xp_target` used when creating new seasons
- `timezone` for scheduling future features (daily quests, streaks)

**Relationships**:
- Belongs to: users (1:1)
- Cascade delete on user deletion

**RLS Policies**:
- ALL: users full CRUD on own settings
- Server (service role): full access

---

## Enums

### quest_rank

Difficulty levels and XP rewards.

```sql
CREATE TYPE quest_rank AS ENUM ('F', 'D', 'C', 'B', 'A', 'S');
```

Mapping (suggested):
| Rank | XP | Difficulty | Example |
|------|----|-----------|---------|
| F    | 10 | Trivial   | Drink water |
| D    | 20 | Easy      | Check email |
| C    | 40 | Normal    | Write document |
| B    | 80 | Hard      | Design system |
| A    | 160| Very Hard | Deploy feature |
| S    | 320| Extreme   | Ship product |

---

### quest_status

Quest lifecycle states.

```sql
CREATE TYPE quest_status AS ENUM ('active', 'completed', 'archived');
```

Transitions:
- **active** → completed (user marks done)
- **active** → archived (user abandons)
- **completed** → archived (historical cleanup)

Note: No "completed → active" allowed (immutable history).

---

### season_status

Season lifecycle states.

```sql
CREATE TYPE season_status AS ENUM ('active', 'completed');
```

Transitions:
- **active** → completed (when xp_earned >= xp_target, manual action)
- No reverse transition (immutable)

---

## Relationships Diagram

```
users (1) ──→ (many) seasons
         ├──→ (many) quests
         ├──→ (many) badges
         └──→ (1) user_settings

seasons (1) ──→ (many) quests
         └──→ (many) badges

quests (many) ──→ (1) seasons [optional]
```

**Cascade Behavior**:
- DELETE user → DELETE seasons, quests, badges, user_settings
- DELETE season → SET quests.season_id = NULL, DELETE badges
- CREATE user (auth) → INSERT users row + user_settings row (trigger)

---

## Triggers

### handle_new_user()

Automatically creates entries in users and user_settings when a new auth user is created.

```sql
CREATE FUNCTION public.handle_new_user()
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Purpose**: Sync auth.users with public.users table
**Timing**: Runs after signup completes
**Side Effects**: Creates user_settings with defaults

---

## Indexes

Recommended indexes for performance:

```sql
-- users table
CREATE INDEX idx_users_email ON users(email);

-- seasons table
CREATE INDEX idx_seasons_user_id ON seasons(user_id);
CREATE INDEX idx_seasons_status ON seasons(status);
CREATE UNIQUE INDEX idx_seasons_user_number ON seasons(user_id, number);

-- quests table
CREATE INDEX idx_quests_user_id ON quests(user_id);
CREATE INDEX idx_quests_season_id ON quests(season_id);
CREATE INDEX idx_quests_status ON quests(status);
CREATE INDEX idx_quests_due_date ON quests(due_date);
CREATE INDEX idx_quests_user_status ON quests(user_id, status);

-- badges table
CREATE INDEX idx_badges_user_id ON badges(user_id);
CREATE INDEX idx_badges_season_id ON badges(season_id);

-- user_settings table
CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
```

Note: Drizzle auto-creates primary key and foreign key indexes.

---

## Migration Strategy

### Generate Migration

When schema changes:
```bash
cd apps/server
bun run db:generate
```

Creates timestamped migration in `src/db/migrations/`.

### Apply Migration

```bash
bun run db:migrate
```

Runs pending migrations against DATABASE_MIGRATION_URL.

### Drizzle Studio

Inspect data and test queries:
```bash
bun run db:studio
```

Opens browser UI at http://localhost:5555

---

## Denormalization Notes

### Users.level

Denormalized from lifetime_xp for quick queries:
```typescript
const level = Math.floor(lifetimeXp / 500) + 1;  // or use lookup table
```

**Sync Point**: Update on every quest completion.
**Risk**: Stale data if not updated immediately. Add test for consistency.

### Quests.xp_reward

Derived from quest.rank but stored for historical accuracy:
```typescript
const xpReward = { F: 10, D: 20, C: 40, B: 80, A: 160, S: 320 }[rank];
```

**Reason**: If XP scaling changes, old quests still have correct reward.

---

## Type Generation (Drizzle)

Exported types for use in frontend/tRPC:

```typescript
import { users, quests, seasons, badges, userSettings } from './schema';

type User = typeof users.$inferSelect;
type NewUser = typeof users.$inferInsert;

type Quest = typeof quests.$inferSelect;
type NewQuest = typeof quests.$inferInsert;

// Use in tRPC procedures:
export const questRouter = t.router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const quests: Quest[] = await ctx.db.query.quests.findMany({
      where: eq(quests.userId, ctx.user.id)
    });
    return quests;
  })
});
```

---

## Backup & Recovery

Supabase handles:
- Daily backups (30-day retention on paid)
- Point-in-time recovery (PITR)
- Automated failover to replica

For manual backup:
```bash
pg_dump postgresql://user:pass@host/db > backup.sql
```

Restore:
```bash
psql postgresql://user:pass@host/db < backup.sql
```

---

## Document Metadata

- **Version**: 1.0
- **Last Updated**: 2026-03-03
- **Managed By**: Drizzle ORM
- **Environment**: Supabase PostgreSQL
