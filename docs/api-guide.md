# QuestLog API Guide

## Overview

tRPC-based API providing type-safe procedures for frontend. Server runs at configured PORT (default 3000).

## Architecture

**Framework**: tRPC 11 with Hono HTTP server
**Transport**: HTTP (POST)
**Auth**: JWT Bearer token in Authorization header
**Error Handling**: tRPC error codes with user-friendly messages

## Authentication

### Getting a Token

1. User signs up/logs in via Supabase Auth UI or API
2. Supabase returns JWT in response
3. Frontend stores token (Supabase SDK handles this)
4. Token auto-refreshes before expiry

### Using Tokens

Include in every request:
```
Authorization: Bearer <jwt_token>
```

Supabase client automatically adds this header. For manual requests:
```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/trpc/...
```

### Token Validation

Server validates JWT in tRPC context:
1. Extract Authorization header
2. Call supabaseAuth.auth.getUser(token)
3. If valid, populate ctx.user
4. If invalid, ctx.user = null

Protected procedures throw UNAUTHORIZED if ctx.user is null.

---

## Error Codes

tRPC standard error codes with HTTP mappings:

| Code | HTTP | Meaning | Example |
|------|------|---------|---------|
| UNAUTHORIZED | 401 | No auth or invalid token | JWT expired |
| FORBIDDEN | 403 | Auth'd but no permission | User not quest owner |
| BAD_REQUEST | 400 | Invalid input | Missing required field |
| NOT_FOUND | 404 | Resource doesn't exist | Quest ID not found |
| CONFLICT | 409 | Resource conflict | Duplicate season number |
| UNPROCESSABLE_ENTITY | 422 | Validation failed | XP reward < 0 |
| INTERNAL_SERVER_ERROR | 500 | Server error | DB connection failed |

Example error response:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "User must be authenticated"
  }
}
```

---

## Procedure Types

### Public Procedures

No authentication required. Example: signup, login (future).

```typescript
export const publicProcedure = t.procedure;
```

### Protected Procedures

Requires valid JWT. Throws UNAUTHORIZED if missing.

```typescript
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});
```

---

## Calling from Frontend

### Using tRPC Client (Recommended)

Setup client in frontend:
```typescript
// lib/trpc.ts
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';
import type { AppRouter } from '@questlog/server';

export const trpc = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: import.meta.env.VITE_API_URL || 'http://localhost:3000',
      headers: async () => {
        const { data } = await supabase.auth.getSession();
        return {
          Authorization: `Bearer ${data.session?.access_token}`,
        };
      },
    }),
  ],
});
```

Call procedure:
```typescript
// In component
const quests = await trpc.quests.list.query();

// Or mutation
const newQuest = await trpc.quests.create.mutate({
  title: 'Finish docs',
  rank: 'C',
});
```

### Manual HTTP Calls

For debugging or non-TS clients:
```bash
curl -X POST http://localhost:3000/trpc/quests.list \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

## Planned API Routes

### Authentication (Phase 2)

No explicit routes needed; Supabase SDK handles signup/login/logout.

---

### Quests (Phase 3)

#### quests.create
**Type**: Protected Mutation
**Input**:
```typescript
{
  title: string;
  description?: string;
  rank: 'F' | 'D' | 'C' | 'B' | 'A' | 'S';
  xpReward?: number;  // optional; defaults to rank-based
  dueDate?: ISO8601DateTime;
  isRestQuest?: boolean;
  seasonId?: UUID;
}
```

**Output**:
```typescript
{
  id: UUID;
  userId: UUID;
  title: string;
  rank: string;
  xpReward: number;
  status: 'active';
  createdAt: ISO8601DateTime;
}
```

**Errors**: BAD_REQUEST (invalid rank), NOT_FOUND (seasonId doesn't exist)

---

#### quests.list
**Type**: Protected Query
**Input**:
```typescript
{
  status?: 'active' | 'completed' | 'archived';
  seasonId?: UUID;
  limit?: number;  // default 50
  offset?: number; // default 0
}
```

**Output**:
```typescript
{
  quests: Quest[];
  total: number;
}
```

**Errors**: None (returns empty if no matches)

---

#### quests.get
**Type**: Protected Query
**Input**:
```typescript
{
  id: UUID;
}
```

**Output**:
```typescript
Quest
```

**Errors**: NOT_FOUND (quest doesn't exist or not owned by user)

---

#### quests.update
**Type**: Protected Mutation
**Input**:
```typescript
{
  id: UUID;
  title?: string;
  description?: string;
  status?: 'active' | 'completed' | 'archived';
  dueDate?: ISO8601DateTime;
  xpReward?: number;
  seasonId?: UUID | null;
}
```

**Output**:
```typescript
Quest (updated)
```

**Errors**: NOT_FOUND, BAD_REQUEST (invalid status)

**Side Effects**: If status → 'completed', set completedAt = now()

---

#### quests.delete
**Type**: Protected Mutation
**Input**:
```typescript
{
  id: UUID;
}
```

**Output**:
```typescript
{
  success: true;
}
```

**Errors**: NOT_FOUND

---

#### quests.complete
**Type**: Protected Mutation (shorthand for update status)
**Input**:
```typescript
{
  id: UUID;
}
```

**Output**:
```typescript
{
  quest: Quest;
  xpAwarded: number;
  newLevel?: number;  // if level up
}
```

**Errors**: NOT_FOUND, UNPROCESSABLE_ENTITY (already completed)

**Side Effects**:
- Set status = 'completed', completedAt = now()
- Add xpReward to user.lifetimeXp
- Add xpReward to season.xpEarned (if seasonId set)
- Recalculate user.level
- Check for level-ups and badge unlocks

---

### Seasons (Phase 4)

#### seasons.create
**Type**: Protected Mutation
**Input**:
```typescript
{
  number: number;
  xpTarget: number;
}
```

**Output**:
```typescript
{
  id: UUID;
  number: number;
  xpTarget: number;
  status: 'active';
  startedAt: ISO8601DateTime;
}
```

**Errors**: CONFLICT (season number already exists for user), BAD_REQUEST (xpTarget <= 0)

---

#### seasons.list
**Type**: Protected Query
**Input**:
```typescript
{
  status?: 'active' | 'completed';
}
```

**Output**:
```typescript
Season[]
```

---

#### seasons.complete
**Type**: Protected Mutation
**Input**:
```typescript
{
  id: UUID;
}
```

**Output**:
```typescript
Season (with status = 'completed', endedAt set)
```

**Errors**: NOT_FOUND, UNPROCESSABLE_ENTITY (not owned by user)

---

### Users (Phase 5)

#### users.get
**Type**: Protected Query
**Input**: None

**Output**:
```typescript
{
  id: UUID;
  email: string;
  displayName: string;
  lifetimeXp: number;
  level: number;
  createdAt: ISO8601DateTime;
}
```

---

#### users.update
**Type**: Protected Mutation
**Input**:
```typescript
{
  displayName?: string;
}
```

**Output**: User (updated)

**Errors**: BAD_REQUEST (invalid displayName length)

---

#### users.updateSettings
**Type**: Protected Mutation
**Input**:
```typescript
{
  soundEnabled?: boolean;
  animationsEnabled?: boolean;
  wellnessEnabled?: boolean;
  defaultXpTarget?: number;
  timezone?: string;
}
```

**Output**:
```typescript
UserSettings (updated)
```

---

### Badges (Phase 5)

#### badges.list
**Type**: Protected Query
**Input**:
```typescript
{
  seasonId?: UUID;
}
```

**Output**:
```typescript
Badge[]
```

---

## Context Object

Available to all procedures (passed as second parameter):

```typescript
interface Context {
  user: SupabaseUser | null;  // null for public procedures
  db: Drizzle;                // database client
}
```

Example procedure:
```typescript
const getMyQuests = protectedProcedure.query(async ({ ctx }) => {
  return ctx.db.query.quests.findMany({
    where: eq(quests.userId, ctx.user.id),  // user guaranteed non-null
  });
});
```

---

## Data Types

### SupabaseUser
```typescript
{
  id: string;          // UUID
  email: string;
  email_confirmed_at?: string;
  phone?: string;
  confirmed_at?: string;
  last_sign_in_at?: string;
  app_metadata: {
    provider: string;
    providers: string[];
  };
  user_metadata: {
    display_name?: string;
    [key: string]: any;
  };
  identities?: Identity[];
  created_at: string;  // ISO8601
  updated_at: string;  // ISO8601
}
```

### Common DTOs

**Quest**:
```typescript
{
  id: UUID;
  userId: UUID;
  title: string;
  description?: string;
  rank: QuestRank;
  xpReward: number;
  status: QuestStatus;
  dueDate?: ISO8601DateTime;
  isRestQuest: boolean;
  completedAt?: ISO8601DateTime;
  seasonId?: UUID;
  createdAt: ISO8601DateTime;
}
```

**Season**:
```typescript
{
  id: UUID;
  userId: UUID;
  number: number;
  xpTarget: number;
  xpEarned: number;
  status: SeasonStatus;
  startedAt: ISO8601DateTime;
  endedAt?: ISO8601DateTime;
}
```

**User**:
```typescript
{
  id: UUID;
  email: string;
  displayName?: string;
  lifetimeXp: number;
  level: number;
  createdAt: ISO8601DateTime;
}
```

---

## Rate Limiting

Not implemented yet. Add for production:
- 100 requests/minute per user
- 1000 requests/minute per IP
- Return 429 Too Many Requests

---

## Caching

Currently none. Consider for future:
- Cache user profile (cache invalidate on update)
- Cache quest list with 5s TTL
- Cache season data

---

## Versioning

No API versioning (single version). If major breaking changes needed:
1. Deploy old + new versions side-by-side
2. Update client gradually
3. Retire old version

---

## Development Server

Start server:
```bash
cd apps/server
bun run dev
```

Server runs at http://localhost:3000

Health check:
```bash
curl http://localhost:3000/health
# { "status": "ok" }
```

---

## Debugging

### Enable Logging

Add to context.ts:
```typescript
console.log('tRPC request:', req.method, req.url);
console.log('User:', user?.id);
```

### Inspect Requests

Use browser DevTools or tRPC DevTools (future):
```bash
npm install @trpc/devtools
```

### Test Procedures

In terminal:
```typescript
import { db } from './src/db';
import { quests } from './src/db/schema';
import { eq } from 'drizzle-orm';

const myQuests = await db.query.quests.findMany({
  where: eq(quests.userId, 'user-id-here'),
});
console.log(myQuests);
```

---

## Document Metadata

- **Version**: 1.0 (Phase 2 baseline)
- **Last Updated**: 2026-03-03
- **Status**: Phase 3 routes planned
- **Author**: QuestLog Team
