# QuestLog Documentation Index

Welcome to QuestLog's comprehensive documentation. All docs are in Markdown format and organized by topic.

## Start Here

**New to QuestLog?** Read in this order:
1. [PROJECT-OVERVIEW-PDR.md](#project-overview-pdr) - Vision and requirements
2. [PHASE-2-SUMMARY.md](#phase-2-summary) - What was just implemented
3. [SYSTEM-ARCHITECTURE.md](#system-architecture) - How everything fits together
4. [QUICK-REFERENCE.md](#quick-reference) - Cheat sheet for daily work

## By Topic

### Project & Planning

#### project-overview-pdr.md {#project-overview-pdr}
**Purpose**: Project vision, requirements, roadmap, success metrics
**Audience**: Product managers, stakeholders, new team members
**Key Sections**:
- Problem statement and core features
- Functional & non-functional requirements
- Development roadmap (phases 1-6)
- Acceptance criteria
- Risk analysis
- Glossary of terms

**When to Read**: Before starting development, during planning meetings

---

### Architecture & Design

#### system-architecture.md {#system-architecture}
**Purpose**: Complete system design, tech stack, data flows
**Audience**: Developers, architects
**Key Sections**:
- Tech stack (React, Hono, tRPC, Drizzle, Supabase)
- Monorepo structure
- Database schema overview
- Authentication flow
- API layer (tRPC)
- Environment variables
- Data flow diagrams
- Key design decisions
- Performance & security considerations

**When to Read**: Start of project, before writing code, during code reviews

---

#### code-standards.md {#code-standards}
**Purpose**: Coding conventions, patterns, best practices
**Audience**: All developers
**Key Sections**:
- Naming conventions (camelCase, PascalCase, snake_case)
- Code organization (folder structure)
- Type safety patterns
- Error handling
- Performance tips
- Testing strategy
- Git conventions
- Environment management
- Accessibility guidelines
- Approved dependencies
- Deprecated patterns
- Review checklist

**When to Read**: Before writing code, during code reviews, when unsure about style

---

### Implementation Guides

#### database-schema.md {#database-schema}
**Purpose**: Complete database schema reference
**Audience**: Developers, DBAs
**Key Sections**:
- Table definitions (5 tables)
- Enum definitions (3 enums)
- Relationships & cascade behavior
- Triggers (user signup automation)
- Recommended indexes
- RLS policies overview
- Migration strategy
- Type generation from Drizzle
- Backup & recovery

**When to Read**: Planning queries, setting up database, troubleshooting data issues

---

#### api-guide.md {#api-guide}
**Purpose**: API reference and usage guide
**Audience**: Frontend & backend developers
**Key Sections**:
- tRPC architecture
- Authentication with JWT
- Error codes and handling
- Planned procedures (phases 3-5)
- Context object
- Data types (DTOs)
- Rate limiting (future)
- Debugging tips
- Development server setup

**When to Read**: Before calling APIs, building new endpoints, debugging errors

---

#### auth-integration.md {#auth-integration}
**Purpose**: Complete authentication setup and security guide
**Audience**: Backend developers, DevOps
**Key Sections**:
- Supabase Auth setup (project creation, providers)
- OAuth configuration (GitHub, Google)
- RLS policies (SQL)
- User signup trigger
- Server-side auth (JWT validation)
- Client-side auth (useAuth hook)
- Token management and refresh
- Security best practices
- Troubleshooting auth issues
- Testing auth manually and automated

**When to Read**: Setting up Supabase, implementing auth features, fixing auth bugs

---

### Reference

#### PHASE-2-SUMMARY.md {#phase-2-summary}
**Purpose**: Summary of Phase 2 implementation
**Audience**: All developers (context)
**Key Sections**:
- What was implemented in Phase 2
- Architecture diagrams
- Key files and functions
- Database setup checklist
- What's not included yet
- Testing Phase 2
- Performance notes
- Security checklist
- Known issues
- Migration path to Phase 3
- Quick start guide

**When to Read**: Start of Phase 3, onboarding new team members, sprint planning

---

#### QUICK-REFERENCE.md {#quick-reference}
**Purpose**: Fast lookup for common tasks and patterns
**Audience**: All developers (quick access)
**Key Sections**:
- File locations table
- Database schema tables (compact)
- Command cheat sheet
- Environment variables
- Code patterns (tRPC, Drizzle, React)
- Type inference examples
- Common errors & fixes
- Naming conventions quick lookup
- RLS policies snippets
- JWT inspection
- Troubleshooting checklist
- SQL queries
- Resources

**When to Read**: Daily work, when you need a quick answer, forgotten syntax

---

## File Organization

```
docs/
├── INDEX.md                      ← You are here
├── PROJECT-OVERVIEW-PDR.md       ← Start here
├── PHASE-2-SUMMARY.md            ← Context on Phase 2
├── SYSTEM-ARCHITECTURE.md        ← How it all fits
├── CODE-STANDARDS.md             ← Style guide
├── DATABASE-SCHEMA.md            ← Table reference
├── API-GUIDE.md                  ← tRPC endpoints
├── AUTH-INTEGRATION.md           ← Auth setup & security
└── QUICK-REFERENCE.md            ← Cheat sheet
```

## How to Use This Documentation

### I Want to...

**Understand the project**
- Read: project-overview-pdr.md

**Set up the database**
- Read: SUPABASE_SETUP.md (in apps/server/)
- Read: database-schema.md
- Read: auth-integration.md

**Implement a new feature**
1. Read: project-overview-pdr.md (requirements)
2. Read: system-architecture.md (design)
3. Read: code-standards.md (style)
4. Read: api-guide.md or database-schema.md (specifics)

**Debug an error**
- Check: quick-reference.md (common errors)
- Read: relevant implementation guide (auth, db, api)

**Remember a command**
- Check: quick-reference.md (commands section)
- Check: PHASE-2-SUMMARY.md (quick start)

**Write better code**
- Read: code-standards.md
- Check: quick-reference.md (patterns)

**Fix an auth issue**
- Read: auth-integration.md (troubleshooting)
- Check: quick-reference.md (JWT inspection)

**Query the database**
- Read: database-schema.md (schema)
- Check: quick-reference.md (SQL queries)

**Understand data flow**
- Read: system-architecture.md (data flow section)
- Read: api-guide.md (data types)

## Documentation Quality

All documentation:
- ✓ Uses clear, concise language
- ✓ Includes code examples
- ✓ Cross-references related docs
- ✓ Has table of contents
- ✓ Kept up-to-date with code
- ✓ Organized logically
- ✓ Uses consistent terminology

## Keeping Docs Current

When code changes:
1. Update the relevant documentation file
2. Update code-standards.md if patterns changed
3. Update quick-reference.md if commands changed
4. Update system-architecture.md if architecture changed
5. Add note to PHASE-2-SUMMARY.md or create new phase summary

## Document Metadata

All docs include:
- **Version**: Document version (1.0, 1.1, etc.)
- **Last Updated**: Date last modified
- **Status**: Phase context (Phase 2, Phase 3, etc.)
- **Author**: QuestLog Team

## Contributing

To improve documentation:
1. Identify gap or inaccuracy
2. Update the relevant .md file
3. Update cross-references if needed
4. Commit with message: `docs: update <topic>`
5. Request review if unsure

## FAQs About Docs

**Q: Which doc should I read first?**
A: Start with project-overview-pdr.md, then system-architecture.md

**Q: Where do I find API documentation?**
A: api-guide.md for endpoint list, quick-reference.md for patterns

**Q: How do I set up Supabase?**
A: See apps/server/SUPABASE_SETUP.md first, then auth-integration.md

**Q: Where are code examples?**
A: code-standards.md and quick-reference.md have many examples

**Q: How do I know if docs are correct?**
A: Check the "Last Updated" date; if recent, likely accurate. Report discrepancies.

**Q: Can I copy examples from docs?**
A: Yes! Examples are meant to be copied and adapted

**Q: Where's the API reference?**
A: api-guide.md (detailed) or quick-reference.md (compact)

## Other Documentation

- **README.md** (project root): Quick start and overview
- **SUPABASE_SETUP.md** (apps/server/): Step-by-step Supabase setup
- **Code comments**: Implementation details
- **Git history**: Why decisions were made (use `git log` and `git blame`)

## Need Help?

1. **Check quick-reference.md** first (fastest)
2. **Search docs** using Ctrl+F / Cmd+F
3. **Read relevant guide** (full documentation)
4. **Check code examples** in the repo
5. **Ask team members** or create issue

## Version History

### Version 1.0 (2026-03-03)
- Initial documentation set
- Covers Phase 1 & Phase 2
- 8 comprehensive guides

### Version 1.1 (2026-03-03)
- Phase 4 Frontend Core components documented
- Updated code organization to reflect pages, components structure
- Updated system architecture with frontend components

### Future Updates
- Phase 3: Quest Management docs (API endpoints)
- Phase 5: Leveling & Progression docs
- Phase 6: Analytics & Gamification docs
- Deployment guide
- Troubleshooting guide expansion

---

**Last Updated**: 2026-03-03
**Status**: Phase 4 Frontend Core Complete, Phase 2 Backend Complete
**Next Review**: After Phase 3 completion

---

## Quick Links

- **Project Repo**: https://github.com/your-org/questlog
- **Supabase Dashboard**: https://supabase.com/dashboard
- **Drizzle Docs**: https://orm.drizzle.team
- **tRPC Docs**: https://trpc.io
- **React Docs**: https://react.dev

Happy documenting! If you find an error or have a suggestion, please file an issue or submit a PR.
