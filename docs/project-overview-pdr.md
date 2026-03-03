# QuestLog RPG Task Manager - Project Overview & PDR

## Project Vision

QuestLog is an RPG-themed task management application that gamifies productivity. Users complete real-world tasks as "quests" and earn experience points (XP), level up, and progress through seasonal chapters. The system combines familiar task management workflows with game mechanics to increase engagement and motivation.

## Problem Statement

Traditional task managers lack engagement mechanisms. Users often abandon tools due to lack of motivation to maintain habits. By gamifying productivity with RPG elements (quests, levels, ranks, badges), QuestLog aims to increase task completion rates and user retention.

## Core Features

### Phase 1: Foundation (Completed)
- Monorepo setup (Bun workspaces)
- React frontend with Tailwind CSS
- Bun + Hono backend
- Shared package with constants (quest ranks, XP values)
- RPG theming (UI colors, fonts, styling)
- Project structure and dev environment

### Phase 2: Database & Auth (Completed)
- PostgreSQL schema (5 tables, 3 enums)
- Drizzle ORM for type-safe queries
- Supabase Auth for user authentication
- tRPC for type-safe backend API
- Server-side session management
- Frontend auth state management (useAuth hook)
- Row-level security (RLS) policies
- User signup trigger with auto-provisioning

### Phase 3: Core Quest Management (Planned)
- Create/read/update/delete quests via tRPC
- Quest status lifecycle (active → completed → archived)
- Quest rank system (F-S) with XP rewards
- Due date tracking
- Rest quests (passive XP, reduce overwork)
- Search and filtering
- Quest detail editing and completion

### Phase 4: Frontend Core (Completed)
- Complete React UI with 30+ components
- 7 page components (login, signup, quest board, quest detail, profile, seasons, settings)
- React Router v7 with protected routes
- Authentication flow (login, signup, OAuth)
- Quest board interface with card display
- Player profile with stats and progression
- Season tracking interface
- Settings form with preferences
- Component library with Radix UI + shadcn/ui (15 primitives)
- tRPC client integration with React Query
- Responsive design (desktop/mobile)

### Phase 5: Leveling & Progression (Planned)
- XP accumulation across seasons
- Automatic level calculation
- Level milestones
- Lifetime stats tracking
- Progress visualization

### Phase 6: Analytics & Gamification (Planned)
- Dashboard with stats
- Productivity charts
- Badge/achievement system
- Streak tracking
- Wellness mode (prevent overwork)

## Technical Requirements

### Functional Requirements

**FR-1: User Authentication**
- Users can sign up with email/password
- Users can sign in with email/password
- Users can sign out
- Users can reset password
- Support OAuth (GitHub, Google) - future

**FR-2: Quest Management**
- Authenticated users can create quests
- Users can view their quests
- Users can edit quest details
- Users can mark quests complete
- Users can archive quests
- Users can assign quests to seasons

**FR-3: Quest Ranks & XP**
- Quests have ranks (F-S)
- Rank determines base XP reward
- XP calculation: rank-based multiplier
- Complete quest → add XP to lifetime & current season
- Prevent negative XP

**FR-4: Seasons**
- Users can create seasons
- Seasons have number, XP target, status
- Active season tracks current XP earned
- Season completion when target reached
- Completed seasons are archived

**FR-5: User Progression**
- Track lifetime XP across seasons
- Calculate level from total XP (e.g., 500 XP per level)
- Display current level and next level threshold
- Persist user stats to database

**FR-6: User Settings**
- Users can toggle sound effects
- Users can toggle animations
- Users can toggle wellness mode
- Users can set default XP target
- Users can set timezone

### Non-Functional Requirements

**NFR-1: Performance**
- Quest load time <500ms for 100 quests
- Database queries optimized (use pooling, indexes)
- Frontend render <16ms (60 FPS)
- No N+1 queries

**NFR-2: Security**
- All endpoints require authentication (except signup/login)
- User data isolated (RLS policies)
- JWT validation on server
- Secure password hashing (Supabase handles)
- XSS prevention (React escapes by default)
- CSRF protection via same-origin requests (tRPC)

**NFR-3: Scalability**
- Monorepo scales to 5+ services
- Database connection pooling for concurrency
- Stateless server (horizontal scalable)
- CDN-ready frontend (static assets)

**NFR-4: Maintainability**
- Type-safe codebase (TypeScript strict mode)
- Clear separation of concerns (DB, API, UI)
- Comprehensive documentation
- Consistent code style (ESLint, Prettier)
- Automated tests (unit, integration, E2E)

**NFR-5: Reliability**
- Graceful error handling (user-friendly messages)
- Data validation (client & server)
- Database backups (Supabase provides)
- Monitoring & logging (future)
- 99.9% uptime goal (within cloud provider SLA)

## Architecture Decisions

### Why Bun?
- Fast JavaScript runtime (5x faster than Node)
- Built-in bundler and test runner
- Native TypeScript support
- Monorepo support via workspaces
- Good for development velocity

### Why Drizzle ORM?
- Type-safe schema definition
- Auto-generated migrations
- Minimal runtime overhead
- Better than TypeORM/Sequelize for our use case
- Works great with Supabase

### Why tRPC?
- End-to-end type safety (client knows server types)
- No API schema drift
- Smaller bundle than GraphQL
- Easy to add procedures incrementally
- Built-in error handling

### Why Supabase Auth?
- PostgreSQL-native auth system
- Pre-built UI components
- OAuth out of box
- RLS policies integrated with auth
- Free tier for development

### Why React 19?
- Modern hooks-based API
- Server components (future)
- Stable and widely adopted
- Great dev experience with Vite
- Large ecosystem

### Why Tailwind CSS?
- Utility-first (fast iteration)
- Small bundle with PurgeCSS
- Theming support (RPG colors)
- Responsive design (mobile-first)
- Accessibility built-in

## Success Metrics

### User Engagement
- Daily active users (DAU)
- Session length average
- Quest completion rate (%)
- Return rate after 7/30 days

### Product Quality
- Bug report rate
- Performance metrics (p95 response time)
- Uptime (target: 99.9%)
- Test coverage (target: >80%)

### Business Metrics
- User acquisition rate
- Churn rate
- Features shipped per sprint
- Time-to-market for features

## Development Roadmap

### Current Phase
- Phase 2: Database & Auth (75% complete)
  - [x] Schema design and Drizzle setup
  - [x] Supabase Auth integration
  - [x] tRPC context and procedures
  - [x] Frontend useAuth hook
  - [ ] API router implementation
  - [ ] E2E auth tests

### Next 4 Weeks
- Phase 3: Quest Management (0%)
  - tRPC router for CRUD operations
  - Frontend forms (create, edit quest)
  - Quest list with filtering/search
  - Quest detail view

### Weeks 5-8
- Phase 4: Seasonal System (0%)
  - Season creation and management
  - XP calculation and tracking
  - Season UI dashboard

### Weeks 9-12
- Phase 5: Leveling & Progression (0%)
  - Level calculation algorithm
  - Level-up animations
  - Progression UI

### Long-Term (Months 4+)
- Phase 6: Analytics
- Mobile app (React Native)
- AI-powered quest suggestions
- Social features (friend quests, guilds)

## Constraints & Risks

### Technical Constraints
- Bun runtime only (not compatible with traditional Node deployment)
- Supabase regional lock-in (migrating DBs is complex)
- tRPC requires TypeScript on both client/server
- React 19 has limited community content (pre-release)

### Business Constraints
- Team of 1 developer
- Limited budget for infrastructure
- Early product stage (pivot risk)

### Identified Risks

**Risk 1: Auth Session Loss**
- Impact: Users logged out unexpectedly
- Probability: Low (Supabase is reliable)
- Mitigation: Implement token refresh logic, error recovery

**Risk 2: Database Scaling**
- Impact: Slow queries with large datasets
- Probability: Medium (unknown growth rate)
- Mitigation: Index strategies, query optimization, connection pooling

**Risk 3: Type Safety Regression**
- Impact: Runtime errors slip through
- Probability: Low (TypeScript strict mode)
- Mitigation: Add tests, pre-commit type checks, code review

**Risk 4: Feature Scope Creep**
- Impact: Ship date pushed, quality suffers
- Probability: High (common in solo projects)
- Mitigation: Strict sprint planning, MVP focus, defer nice-to-haves

## Acceptance Criteria (Phase 2 Complete)

- [ ] All 5 tables created with correct relationships
- [ ] All 3 enums defined and tested
- [ ] Drizzle migrations generate without error
- [ ] Supabase auth setup documented
- [ ] Server Supabase clients (admin, auth) working
- [ ] tRPC context extracts user from JWT
- [ ] protectedProcedure throws on unauthenticated request
- [ ] Frontend useAuth hook manages state correctly
- [ ] User signup creates users + user_settings rows
- [ ] RLS policies enforce data isolation
- [ ] Env variables validated on startup
- [ ] All types exported and usable in frontend
- [ ] Signup/login E2E test passes
- [ ] 0 type errors (tsc --noEmit)

## Dependencies & Integrations

### External Services
- **Supabase**: Auth, PostgreSQL database, RLS policies
- **Vercel** (future): Frontend deployment
- **GitHub**: Source control, CI/CD

### Internal Packages
- `shared`: Constants, types, utilities
- `questlog-server`: Backend API
- `questlog-web`: Frontend

### Critical Dependencies
- Node/Bun: Runtime
- TypeScript: Type system
- React: UI library
- Drizzle ORM: Database abstraction
- tRPC: API layer
- Tailwind CSS: Styling

## Glossary

- **Quest**: A task with a rank (F-S) and XP reward
- **Rank**: Difficulty level; F=easy, S=hardest
- **XP**: Experience points earned by completing quests
- **Season**: A chapter with an XP target; seasons reset progression
- **Level**: Calculated from lifetime XP; typically 500 XP per level
- **Badge**: Achievement/unlock earned per season
- **RLS**: Row-Level Security; Supabase feature limiting data access
- **tRPC**: TypeScript RPC framework; backend procedure definitions
- **Drizzle**: ORM library with type-safe schema definition
- **Monorepo**: Single Git repo containing multiple packages/apps

## Document Metadata

- **Version**: 1.0
- **Last Updated**: 2026-03-03
- **Status**: Phase 2 in progress
- **Author**: QuestLog Team
- **Next Review**: After Phase 2 completion
