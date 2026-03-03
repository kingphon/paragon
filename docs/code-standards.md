# QuestLog Code Standards & Conventions

## Language & Tooling

- **Language**: TypeScript (strict mode)
- **Package Manager**: Bun
- **Formatter**: Prettier (2-space indent)
- **Linter**: ESLint with @eslint/js + typescript-eslint

## Naming Conventions

### TypeScript/JavaScript

**Variables & Functions**: camelCase
```typescript
const questTitle = 'Defeat the dragon';
function calculateTotalXp() { }
```

**Classes & Types**: PascalCase
```typescript
class UserManager { }
interface Quest { }
type Season = { };
enum QuestStatus { }
```

**Constants**: UPPER_SNAKE_CASE (for module-level constants)
```typescript
const MAX_QUEST_RANK = 'S';
const DEFAULT_XP_TARGET = 500;
```

**React Components**: PascalCase
```typescript
export function QuestCard() { }
export function useAuth() { }
```

### Database (Drizzle)

**Table names**: snake_case (lowercase)
```typescript
export const users = pgTable('users', { });
export const user_settings = pgTable('user_settings', { });
```

**Column names**: snake_case (lowercase)
```typescript
{
  display_name: text('display_name'),
  lifetime_xp: integer('lifetime_xp'),
  created_at: timestamp('created_at'),
}
```

**Enum names**: snake_case (lowercase)
```typescript
export const quest_rank = pgEnum('quest_rank', ['F', 'D', 'C', 'B', 'A', 'S']);
export const quest_status = pgEnum('quest_status', ['active', 'completed', 'archived']);
```

### File Names

- **Components**: PascalCase.tsx → `QuestCard.tsx`
- **Hooks**: camelCase.ts → `useAuth.ts`
- **Utilities**: camelCase.ts → `formatDate.ts`
- **Types**: camelCase.ts → `types.ts` or `quest.types.ts`
- **Config**: camelCase or snake_case → `drizzle.config.ts`, `vite.config.ts`

### Directories

- Use lowercase, hyphens for multi-word → `src/lib`, `src/hooks`, `src/db`

## Code Organization

### Server (`apps/server/src`)

```
server/
├── index.ts              # Hono app entry point
├── db/
│   ├── schema.ts         # Drizzle table definitions
│   └── index.ts          # DB client initialization
├── lib/
│   └── supabase.ts       # Supabase client setup
└── trpc/
    ├── context.ts        # Auth context factory
    └── trpc.ts           # tRPC setup & procedures
```

**Key files**:
- `db/schema.ts`: Define all tables, enums, relationships here
- `db/index.ts`: Initialize and export Drizzle client
- `lib/supabase.ts`: Initialize Supabase admin & auth clients
- `trpc/context.ts`: Extract user & pass DB to procedures
- `trpc/trpc.ts`: Define publicProcedure & protectedProcedure

### Web (`apps/web/src`)

```
web/
├── main.tsx              # React entry point
├── App.tsx               # Root component & routing
├── lib/
│   ├── supabase.ts       # Supabase client
│   ├── trpc.ts           # tRPC client initialization
│   └── utils.ts          # Helper functions
├── hooks/
│   └── useAuth.ts        # Auth state hook
├── components/
│   ├── ui/               # Radix UI + shadcn/ui primitives
│   ├── auth/             # LoginForm, SignupForm, OAuthButtons, AuthCallback
│   ├── layout/           # ProtectedRoute, AppLayout, Sidebar
│   ├── quest-board/      # QuestBoard, QuestCard, QuestFormDialog, RankBadge
│   ├── season/           # SeasonBar, SeasonCard, SeasonHistory
│   ├── player/           # PlayerCard, LevelProgress, BadgeGrid, StreakDisplay
│   └── settings/         # SettingsForm
└── pages/
    ├── LoginPage.tsx     # Auth entry point
    ├── SignupPage.tsx    # User registration
    ├── QuestBoardPage.tsx     # Main quest view
    ├── QuestDetailPage.tsx    # Individual quest details
    ├── PlayerProfilePage.tsx   # User stats & profile
    ├── SeasonHistoryPage.tsx   # Season tracking
    └── SettingsPage.tsx        # User preferences
```

### Shared (`packages/shared`)

```
shared/
├── index.ts              # Export all public API
├── constants.ts          # QUEST_RANKS, QUEST_XP, etc.
├── types.ts              # Shared TS types/interfaces
└── utils.ts              # Shared utility functions
```

## Type Safety

### Drizzle ORM

Use column helpers for type inference:
```typescript
import { pgTable, uuid, text, integer } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull().unique(),
  level: integer('level').default(1).notNull(),
});

// Inferred type
type User = typeof users.$inferSelect;
type NewUser = typeof users.$inferInsert;
```

### tRPC Procedures

Always type context and procedures:
```typescript
// In trpc.ts
import type { Context } from './context';
const t = initTRPC.context<Context>().create();

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
  return next({ ctx: { ...ctx, user: ctx.user } });
});

// In router
export const questRouter = t.router({
  create: protectedProcedure
    .input(z.object({ title: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // ctx.user is typed
      // ctx.db is Drizzle client
    }),
});
```

### React Hooks

Type hook return values and props:
```typescript
interface UseAuthReturn {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export function useAuth(): UseAuthReturn {
  // ...
}

interface QuestCardProps {
  quest: Quest;
  onComplete: (id: string) => void;
}

export function QuestCard({ quest, onComplete }: QuestCardProps) {
  // ...
}
```

## Error Handling

### tRPC

Use TRPCError for API errors:
```typescript
import { TRPCError } from '@trpc/server';

throw new TRPCError({
  code: 'UNAUTHORIZED',
  message: 'User must be authenticated',
});

// Common codes: UNAUTHORIZED, BAD_REQUEST, NOT_FOUND, INTERNAL_SERVER_ERROR
```

### Database

Validate before queries:
```typescript
const quest = await db.query.quests.findFirst({
  where: eq(quests.id, questId),
});

if (!quest) {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'Quest not found' });
}
```

### React

Use try-catch in hooks; display errors to users:
```typescript
export function useAuth() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession()
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  return { user, session, loading, error };
}
```

## Testing Strategy

### Unit Tests
- Test utilities, helpers, pure functions
- Use Jest or Vitest
- Aim for >80% coverage on shared logic

### Integration Tests
- Test tRPC procedures with real DB (test instance)
- Test auth flows
- Use Supertest or similar

### E2E Tests
- Test critical user flows (signup, create quest, complete quest)
- Use Playwright
- Run against staging environment

## Documentation

### Code Comments

Use sparingly; prefer self-documenting code:
```typescript
// Good: clear naming
const isQuestOverdue = quest.dueDate < new Date();

// Avoid: unnecessary comment
const x = q.due < new Date(); // is quest overdue?
```

**Comment when**:
- Complex algorithm or non-obvious logic
- Why a decision was made (not what)
- Workaround for a bug or limitation

```typescript
// Workaround: Supabase JWT refresh doesn't trigger onAuthStateChange
// So we manually check for new token after 5 minutes
useEffect(() => {
  const refreshInterval = setInterval(async () => {
    await supabase.auth.refreshSession();
  }, 5 * 60 * 1000);
  return () => clearInterval(refreshInterval);
}, []);
```

### File Headers

Not required but useful for complex files:
```typescript
/**
 * Database schema and ORM initialization
 *
 * Defines tables: users, quests, seasons, badges, user_settings
 * Enums: quest_rank, quest_status, season_status
 */
import { drizzle } from 'drizzle-orm/postgres-js';
// ...
```

## Performance

### Database

- Use Drizzle query builders for selective field loading
- Index foreign keys (Drizzle creates these automatically)
- Prefer connection pooling (Supabase default)

### Frontend

- Lazy load routes (future: React.lazy)
- Memoize expensive components (React.memo)
- Avoid inline function definitions in render
- Use useCallback for event handlers in lists

```typescript
const handleClick = useCallback((questId: string) => {
  // ...
}, []);

return <QuestList onComplete={handleClick} />;
```

### Build

- Tree-shake unused code (Vite default)
- Code split at route boundaries (future)
- Minify CSS (Tailwind purges unused classes)

## Git Conventions

### Commit Messages

Format: `type(scope): description`

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`

Examples:
```
feat(db): add user_settings table
fix(auth): validate JWT before parsing
docs(arch): update database schema diagram
chore(deps): upgrade drizzle-orm to 0.46
```

### Branch Names

Format: `type/short-description`

Examples:
```
feat/user-authentication
fix/quest-xp-calculation
docs/setup-guide
```

## Environment Management

### .env Files

Never commit `.env` files. Use `.env.example`:

```env
# apps/server/.env.example
DATABASE_URL=postgresql://user:pass@host/db
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx
PORT=3000
```

### Runtime Validation

Validate env vars at startup:
```typescript
// In db/index.ts
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required');
```

## Accessibility (a11y)

- Use semantic HTML (button, nav, etc.)
- Label form inputs with <label>
- ARIA attributes for custom components
- Test with keyboard navigation
- Ensure color contrast (WCAG AA minimum)

## Dependencies

### Approved Libraries

**Backend**:
- @supabase/supabase-js: Auth & database
- @trpc/server: RPC framework
- drizzle-orm: Type-safe ORM
- hono: HTTP framework
- postgres: PostgreSQL driver

**Frontend**:
- react, react-dom: UI library
- @supabase/supabase-js: Auth & database
- tailwindcss: Styling
- radix-ui: Accessible components
- lucide-react: Icons

**Shared**:
- None yet (keep dependencies minimal)

### Adding Dependencies

1. Discuss in issue first
2. Check bundle size impact
3. Prefer fewer, larger libraries over many small ones
4. Document why in PR
5. Keep dev and prod dependencies separate

## Linting & Formatting

### Pre-commit Hooks (Future)

```bash
# Check formatting
prettier --check .

# Type check
tsc --noEmit

# Lint
eslint .
```

### IDE Configuration

Recommended: VS Code with ESLint + Prettier extensions configured

## Deprecated Patterns

Avoid:
- `var` (use `const` or `let`)
- `any` type (use proper types)
- Loose equality `==` (use `===`)
- Callback hell (use async/await)
- Global state (use React context or Zustand)

## Review Checklist

Before submitting PR:
- [ ] Types are correct (no `any`)
- [ ] Tests written/updated
- [ ] Error cases handled
- [ ] Environment variables documented
- [ ] Database migrations included
- [ ] Naming follows conventions
- [ ] No unused imports
- [ ] Formatted with Prettier
- [ ] No console.log() left in code
- [ ] Comments explain "why", not "what"
