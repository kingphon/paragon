# QuestLog RPG Task Manager - System Architecture

## Overview

QuestLog is a full-stack web application built with a monorepo structure using Bun workspaces. It combines task management with RPG mechanics, allowing users to gamify their productivity through quests, levels, and seasons.

## Technology Stack

### Frontend (Web App)
- **Framework**: React 19
- **Build Tool**: Vite 6
- **Styling**: Tailwind CSS 4.2 + Radix UI components
- **State Management**: React hooks + Supabase client
- **Language**: TypeScript

### Backend (Server)
- **Runtime**: Bun
- **HTTP Framework**: Hono 4.6
- **RPC Layer**: tRPC 11
- **Database**: PostgreSQL via Supabase
- **ORM**: Drizzle ORM 0.45
- **Authentication**: Supabase Auth

### Shared Package
- Contains constants, types, and utilities used by both frontend and backend

## Monorepo Structure

```
paragon/
├── apps/
│   ├── server/          # Backend API
│   │   ├── src/
│   │   │   ├── db/              # Database schema & client
│   │   │   │   ├── schema.ts     # Drizzle table definitions
│   │   │   │   └── index.ts      # DB client initialization
│   │   │   ├── lib/
│   │   │   │   └── supabase.ts   # Supabase clients
│   │   │   ├── trpc/             # tRPC procedures & context
│   │   │   │   ├── context.ts    # Auth context
│   │   │   │   └── trpc.ts       # Router & procedure definitions
│   │   │   └── index.ts          # Server entry point
│   │   ├── drizzle.config.ts    # Migration config
│   │   ├── SUPABASE_SETUP.md    # Setup guide
│   │   └── package.json
│   └── web/             # Frontend app
│       ├── src/
│       │   ├── lib/
│       │   │   ├── supabase.ts   # Supabase client
│       │   │   ├── trpc.ts       # tRPC client setup
│       │   │   └── utils.ts
│       │   ├── hooks/
│       │   │   └── useAuth.ts    # Auth state hook
│       │   ├── components/       # Component library
│       │   │   ├── ui/           # Radix UI primitives
│       │   │   ├── auth/         # Login, signup, OAuth
│       │   │   ├── layout/       # App shell & routing
│       │   │   ├── quest-board/  # Quest display & creation
│       │   │   ├── season/       # Season display & management
│       │   │   ├── player/       # Player stats & progression
│       │   │   └── settings/     # User settings
│       │   ├── pages/            # Page/route components
│       │   ├── App.tsx           # Root with routing
│       │   ├── main.tsx
│       │   └── vite-env.d.ts     # Env type definitions
│       ├── vite.config.ts
│       └── package.json
├── packages/
│   └── shared/          # Shared types & constants
└── package.json         # Root workspace config
```

## Database Schema

### Tables

**users**
- Primary user data, linked to Supabase auth.users
- Fields: id (uuid), email, displayName, lifetimeXp, level, createdAt
- Cascade delete on auth user deletion

**seasons**
- Track seasonal progression (e.g., "Season 1: Spring")
- Fields: id, userId, number, xpTarget, xpEarned, status, startedAt, endedAt
- Status: active | completed
- Cascade delete when user deleted

**quests**
- Individual tasks with RPG progression
- Fields: id, userId, title, description, rank, xpReward, status, dueDate, isRestQuest, completedAt, seasonId, createdAt
- Rank: F | D | C | B | A | S (F = easiest, S = hardest)
- Status: active | completed | archived
- Set null on season deletion (orphaned quests)

**badges**
- Achievement unlocks per season
- Fields: id, userId, seasonId, type, earnedAt
- Cascade delete when user or season deleted

**user_settings**
- Preferences and defaults
- Fields: userId, soundEnabled, animationsEnabled, wellnessEnabled, defaultXpTarget, timezone
- Cascade delete when user deleted

### Enums

- **quest_rank**: F, D, C, B, A, S
- **quest_status**: active, completed, archived
- **season_status**: active, completed

## Authentication Flow

### Server-Side Auth

1. **Client sends JWT**: Authorization header with Bearer token
2. **tRPC context extraction** (`createContext`):
   - Extracts Bearer token from request
   - Verifies with Supabase auth client
   - Populates `ctx.user` with Supabase User object
3. **Protected procedures**: Check `ctx.user` exists, throw UNAUTHORIZED if not
4. **Service role operations**: tRPC uses Supabase admin client (bypasses RLS)

### Client-Side Auth

1. **Supabase client**: Browser-based Supabase SDK
2. **useAuth hook**: Manages local state (user, session, loading)
3. **Session management**: Supabase handles token refresh automatically
4. **Auth state subscription**: Real-time listener for login/logout events

### Security Architecture

- **RLS Policies**: Defense-in-depth row-level security on all tables
- **Service role isolation**: Server uses admin client; RLS policies protect client queries
- **Token validation**: JWT verified on every protected request
- **Environment separation**: Anon key (browser) vs service role key (server)

## API Layer (tRPC)

### Context

Provides to all procedures:
- `user`: Supabase User object (or null for public procedures)
- `db`: Drizzle database client

### Procedures

- **publicProcedure**: No auth required
- **protectedProcedure**: Auth required, throws UNAUTHORIZED if no user

### Router Structure

Built with `t.router()` and exported from `trpc.ts`. Accessed via HTTP by client using tRPC client library.

## Environment Variables

### Server (.env)
```
DATABASE_URL=                      # Connection pooler (port 6543)
DATABASE_MIGRATION_URL=            # Direct connection (port 5432)
SUPABASE_URL=                      # Project URL
SUPABASE_ANON_KEY=                 # Public key
SUPABASE_SERVICE_ROLE_KEY=         # Secret key (server only)
PORT=3000
```

### Web (.env.local)
```
VITE_API_URL=                      # tRPC server URL
VITE_SUPABASE_URL=                 # Project URL
VITE_SUPABASE_ANON_KEY=            # Public key
```

## Data Flow

### Quest Creation
1. User submits form (web) → tRPC call
2. tRPC uses protectedProcedure → ctx.user verified
3. Server inserts row via Drizzle ORM
4. Client receives mutation response
5. Optimistic/reactive updates via Supabase real-time (future)

### User Signup
1. User signs up via Supabase auth UI
2. `handle_new_user()` trigger fires on auth.users INSERT
3. Creates rows in users and user_settings tables
4. Users can now query their data via RLS policies

### Session Persistence
1. Supabase stores JWT in localStorage
2. useAuth hook retrieves on mount via getSession()
3. Supabase auto-refreshes JWT before expiry
4. Auth state changes trigger onAuthStateChange listener

## Development Workflow

### Database Migrations

```bash
cd apps/server
bun run db:generate    # Create migration from schema changes
bun run db:migrate     # Apply pending migrations
bun run db:studio      # Open Drizzle Studio UI
```

### Running Locally

```bash
# Both apps (server + web)
bun run dev

# Individual apps
bun run dev:server
bun run dev:web
```

### Type Checking & Linting

```bash
bun run typecheck      # TypeScript check all apps
bun run lint           # ESLint
bun run format         # Prettier
```

## Key Design Decisions

1. **Drizzle ORM**: Type-safe schema definition, minimal runtime overhead
2. **tRPC**: End-to-end type safety from server to client
3. **Supabase RLS**: Defense-in-depth; server bypasses via service role
4. **Bun workspaces**: Monorepo with shared code and single lockfile
5. **Vite + React**: Fast HMR, modern tooling
6. **Hono + tRPC**: Lightweight HTTP layer with RPC on top

## Performance Considerations

- **Database pooling**: Uses Supabase connection pooler for scalability
- **Migration connection**: Direct connection (non-pooled) for migrations
- **Lazy loading**: Hooks and components load auth state on mount
- **Service worker**: (Future) Token management and offline support
- **Query optimization**: Drizzle enables selective fields, eager loading

## Security Considerations

- **Env separation**: Service role key never exposed to browser
- **JWT validation**: On every protected tRPC call
- **RLS policies**: Fallback if client somehow gains direct DB access
- **CORS**: Configure for production domain
- **HTTPS only**: Required in production for auth cookies
- **Redirect URLs**: Whitelist auth callback URLs in Supabase

## Future Enhancements

- tRPC router definition with season, quest, badge endpoints
- Real-time subscriptions via Supabase
- Offline support with service worker
- Caching layer (React Query, SWR)
- Analytics dashboard
- Mobile app (React Native)
