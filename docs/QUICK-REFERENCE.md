# QuestLog Quick Reference

## File Locations

### Core Backend
| File | Purpose |
|------|---------|
| `apps/server/src/db/schema.ts` | Database tables & enums |
| `apps/server/src/db/index.ts` | Drizzle client |
| `apps/server/src/lib/supabase.ts` | Auth clients |
| `apps/server/src/trpc/context.ts` | JWT validation |
| `apps/server/src/trpc/trpc.ts` | Procedures (public/protected) |
| `apps/server/drizzle.config.ts` | Migration config |
| `apps/server/SUPABASE_SETUP.md` | Setup instructions |

### Core Frontend
| File | Purpose |
|------|---------|
| `apps/web/src/App.tsx` | Root component with routing |
| `apps/web/src/lib/supabase.ts` | Browser Supabase client |
| `apps/web/src/lib/trpc.ts` | tRPC client setup |
| `apps/web/src/hooks/useAuth.ts` | Auth state hook |
| `apps/web/src/vite-env.d.ts` | Env types |
| `apps/web/src/pages/*.tsx` | 7 page components |
| `apps/web/src/components/layout/` | AppLayout, Sidebar, ProtectedRoute |
| `apps/web/src/components/auth/` | Login, Signup, OAuth, Callback |
| `apps/web/src/components/quest-board/` | QuestBoard, QuestCard, QuestForm |
| `apps/web/src/components/season/` | SeasonBar, SeasonCard, SeasonHistory |
| `apps/web/src/components/player/` | PlayerCard, LevelProgress, BadgeGrid, Streak |
| `apps/web/src/components/settings/` | SettingsForm |
| `apps/web/src/components/ui/` | 15 Radix/shadcn UI primitives |

### Configuration
| File | Purpose |
|------|---------|
| `.env` (server) | Database & Supabase keys |
| `.env.local` (web) | Frontend env vars |
| `package.json` (root) | Workspaces & scripts |
| `package.json` (server) | Server dependencies |
| `package.json` (web) | Web dependencies |

---

## Database Schema Quick Lookup

### users
```
id (UUID) → matches auth.users.id
email (TEXT) → from auth
displayName (TEXT)
lifetimeXp (INTEGER)
level (INTEGER) → denormalized
createdAt (TIMESTAMP)
```
**Has many**: seasons, quests, badges, user_settings

### seasons
```
id (UUID)
userId (UUID) → references users.id
number (INTEGER) → e.g., 1, 2, 3
xpTarget (INTEGER) → goal
xpEarned (INTEGER) → current progress
status (ENUM) → active | completed
startedAt (TIMESTAMP)
endedAt (TIMESTAMP) → NULL until done
```

### quests
```
id (UUID)
userId (UUID)
title (TEXT)
description (TEXT)
rank (ENUM) → F | D | C | B | A | S
xpReward (INTEGER)
status (ENUM) → active | completed | archived
dueDate (TIMESTAMP)
isRestQuest (BOOLEAN)
completedAt (TIMESTAMP) → set on completion
seasonId (UUID) → optional
createdAt (TIMESTAMP)
```

### badges
```
id (UUID)
userId (UUID)
seasonId (UUID)
type (TEXT) → e.g., 'first_quest'
earnedAt (TIMESTAMP)
```

### user_settings
```
userId (UUID) → references users.id (1:1)
soundEnabled (BOOLEAN)
animationsEnabled (BOOLEAN)
wellnessEnabled (BOOLEAN)
defaultXpTarget (INTEGER)
timezone (TEXT)
```

---

## Commands

### Database
```bash
cd apps/server
bun run db:generate    # Create migration from schema.ts changes
bun run db:migrate     # Apply pending migrations
bun run db:studio      # Open Drizzle Studio UI
```

### Development
```bash
# From root
bun run dev           # Both server + web
bun run dev:server    # Server only
bun run dev:web       # Web only

# Type check & lint
bun run typecheck
bun run lint
bun run format
```

### Build
```bash
bun run build         # Build all
```

---

## Environment Variables

### Server Required
- `DATABASE_URL` - Connection pooler (port 6543)
- `DATABASE_MIGRATION_URL` - Direct connection (port 5432)
- `SUPABASE_URL` - Project URL
- `SUPABASE_ANON_KEY` - Public key
- `SUPABASE_SERVICE_ROLE_KEY` - Secret key

### Web Required
- `VITE_SUPABASE_URL` - Project URL
- `VITE_SUPABASE_ANON_KEY` - Public key
- `VITE_API_URL` (optional) - tRPC server URL

### Optional
- `PORT` - Server port (default 3000)

---

## Code Patterns

### Define tRPC Procedure
```typescript
import { protectedProcedure } from './trpc';
import { z } from 'zod';
import { eq } from 'drizzle-orm';

const getMyQuests = protectedProcedure.query(async ({ ctx }) => {
  return ctx.db.query.quests.findMany({
    where: eq(quests.userId, ctx.user.id),
  });
});
```

### Validate Input
```typescript
const createQuest = protectedProcedure
  .input(z.object({
    title: z.string().min(1).max(100),
    rank: z.enum(['F', 'D', 'C', 'B', 'A', 'S']),
  }))
  .mutation(async ({ ctx, input }) => {
    // input.title and input.rank are type-safe
    return ctx.db.insert(quests).values({
      userId: ctx.user.id,
      title: input.title,
      rank: input.rank,
    });
  });
```

### Use Auth Hook
```typescript
import { useAuth } from '../hooks/useAuth';

export function MyComponent() {
  const { user, session, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <LoginForm />;

  return <div>Welcome {user.email}</div>;
}
```

### Call tRPC Query (React)
```typescript
import { trpc } from '../lib/trpc';

export function QuestListPage() {
  const { data: quests, isLoading } = trpc.quest.list.useQuery();

  if (isLoading) return <Spinner />;

  return (
    <div>
      {quests?.map(q => (
        <QuestCard key={q.id} quest={q} />
      ))}
    </div>
  );
}
```

### Call tRPC Mutation (React)
```typescript
import { trpc } from '../lib/trpc';

export function CreateQuestForm() {
  const createQuest = trpc.quest.create.useMutation();
  const utils = trpc.useUtils();

  const handleSubmit = async (formData) => {
    try {
      await createQuest.mutateAsync(formData);
      // Invalidate list to refetch
      await utils.quest.list.invalidate();
    } catch (error) {
      console.error('Failed to create quest', error);
    }
  };

  return <form onSubmit={handleSubmit}>/* form */</form>;
}
```

### Create Protected Page
```typescript
import { useAuth } from '../hooks/useAuth';
import { Spinner } from '../components/ui/skeleton';

export function ProfilePage() {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" />;

  return <div>Profile for {user.email}</div>;
}

// In App.tsx routing:
// <Route element={<ProtectedRoute />}>
//   <Route path="/profile" element={<ProfilePage />} />
// </Route>
```

### Use Radix UI Component
```typescript
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent } from '../components/ui/dialog';

export function MyForm() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <Input placeholder="Enter text" />
          <Button>Submit</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

### Throw Errors
```typescript
import { TRPCError } from '@trpc/server';

throw new TRPCError({
  code: 'UNAUTHORIZED',        // 401
  message: 'Not authenticated'
});

// Other codes: FORBIDDEN (403), BAD_REQUEST (400), NOT_FOUND (404)
```

---

## Type Inference

### From Drizzle Tables
```typescript
// Auto-infer types from table schema
type User = typeof users.$inferSelect;
type NewUser = typeof users.$inferInsert;

const user: User = {
  id: '123',
  email: 'test@test.com',
  // ... all fields typed
};
```

### From tRPC
```typescript
// Client auto-gets return type from server
const quests = await trpc.quests.list.query();
// Type: Quest[]

const newQuest = await trpc.quests.create.mutate({
  title: 'Test'
});
// Type: Quest
```

---

## Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| DATABASE_URL is required | Env var missing | Set in .env |
| UNAUTHORIZED | JWT invalid/missing | Check Bearer header |
| NOT_FOUND | Resource doesn't exist | Verify ID exists in DB |
| Type 'string' not assignable to 'quest_rank' | Wrong enum value | Use F\|D\|C\|B\|A\|S |
| Trigger on_auth_user_created does not exist | RLS setup incomplete | Run SQL from SUPABASE_SETUP.md |
| CORS error | Browser → server CORS issue | Check Hono CORS config |

---

## Naming Conventions

### Database
- Table names: `snake_case` (users, user_settings)
- Column names: `snake_case` (display_name, xp_reward)
- Enum names: `snake_case` (quest_rank, quest_status)
- Enum values: UPPERCASE or lowercase (F, D, C or F, d, c)

### Code
- Variables: `camelCase` (questTitle, xpReward)
- Functions: `camelCase` (getQuestList(), calculateXp())
- Types: `PascalCase` (Quest, User, QuestRank)
- Components: `PascalCase` (QuestCard, UserProfile)
- Hooks: `camelCase` (useAuth, useQuests)
- Files: Match exports (useAuth.ts, QuestCard.tsx)

---

## RLS Policies Cheat Sheet

### Read Own Data
```sql
CREATE POLICY "read_own" ON table_name FOR SELECT
  USING (auth.uid() = user_id);
```

### Write Own Data
```sql
CREATE POLICY "write_own" ON table_name FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "update_own" ON table_name FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "delete_own" ON table_name FOR DELETE
  USING (auth.uid() = user_id);
```

### Full CRUD Own
```sql
CREATE POLICY "all_own" ON table_name FOR ALL
  USING (auth.uid() = user_id);
```

---

## JWT Token Inspection

1. Get token from localStorage:
   ```javascript
   const token = localStorage.getItem('sb-xxx-auth-token');
   console.log(token);
   ```

2. Decode at https://jwt.io

3. Contains: `sub` (user ID), `email`, `iat`, `exp`, `aud`

4. Check expiration:
   ```javascript
   const decoded = JSON.parse(atob(token.split('.')[1]));
   new Date(decoded.exp * 1000); // expiration time
   ```

---

## Supabase Links

- **Project Dashboard**: https://supabase.com/dashboard
- **SQL Editor**: Database > SQL Editor
- **Auth Users**: Authentication > Users
- **RLS Policies**: Authentication > Policies
- **API Settings**: Project Settings > API

---

## Troubleshooting Checklist

- [ ] .env file copied and filled with real credentials
- [ ] Migrations generated and applied
- [ ] Supabase trigger created
- [ ] RLS policies applied
- [ ] Redirect URLs configured in Supabase
- [ ] Environment variables accessible (not typos)
- [ ] Server running on PORT 3000
- [ ] Web running on PORT 5173
- [ ] No TypeScript errors (`bun run typecheck`)
- [ ] Database URL uses pooler (port 6543) for server, direct (5432) for migrations

---

## Useful SQL Queries

### Check users table
```sql
SELECT id, email, display_name, level, lifetime_xp, created_at
FROM public.users
LIMIT 10;
```

### Check RLS policies
```sql
SELECT policyname, tablename, qual
FROM pg_policies
WHERE schemaname = 'public';
```

### Check for failed trigger
```sql
SELECT * FROM public.users WHERE id = 'user-id';
SELECT * FROM public.user_settings WHERE user_id = 'user-id';
```

### Drop and recreate trigger
```sql
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- Then rerun CREATE TRIGGER... from SUPABASE_SETUP.md
```

---

## Resources

- **Docs**: `/docs/` folder (7 comprehensive guides)
- **Examples**: `apps/server/src/` and `apps/web/src/`
- **External**: https://drizzle.team, https://trpc.io, https://supabase.com/docs

---

## Last Updated
2026-03-03
