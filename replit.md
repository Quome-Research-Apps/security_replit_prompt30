# CloudFlow - Modern SaaS Platform

## Overview

CloudFlow is a full-stack SaaS application built with React frontend and Express backend. It provides subscription management, team collaboration, project organization, and usage tracking features. The platform supports tiered pricing (Free, Pro, Enterprise) with feature gating based on subscription level.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack Query (React Query) for server state
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming (light/dark mode support)
- **Build Tool**: Vite with HMR support

The frontend follows a page-based structure in `client/src/pages/` with shared components in `client/src/components/`. Custom hooks handle authentication (`use-auth`) and responsive design (`use-mobile`).

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **Authentication**: Replit Auth integration using OpenID Connect (OIDC) with Passport.js

The backend follows a modular structure:
- `server/routes.ts` - API route definitions
- `server/storage.ts` - Database operations abstraction layer
- `server/db.ts` - Database connection pool
- `server/replit_integrations/auth/` - Authentication module

### Data Storage
- **Primary Database**: PostgreSQL
- **Schema Location**: `shared/schema.ts` using Drizzle ORM schema definitions
- **Migrations**: Managed via `drizzle-kit push` command

Key database tables:
- `users` and `sessions` - Authentication (required for Replit Auth)
- `subscriptions` - User subscription tiers and billing status
- `teams` and `teamMembers` - Team collaboration
- `projects` - User projects with limits based on subscription tier
- `usageRecords` - API calls, storage tracking per billing period
- `invoices` - Billing history
- `teamInvites` - Pending team invitations

### Shared Code
The `shared/` directory contains code used by both frontend and backend:
- `schema.ts` - Database schema, pricing tier configuration, and Zod validation schemas
- `models/auth.ts` - User and session type definitions

## External Dependencies

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Drizzle ORM for type-safe database operations
- connect-pg-simple for session storage

### Authentication
- Replit Auth (OpenID Connect)
- Requires `ISSUER_URL`, `REPL_ID`, and `SESSION_SECRET` environment variables

### UI Framework
- Radix UI primitives for accessible components
- Tailwind CSS for styling
- Lucide React for icons

### Build and Development
- Vite for frontend bundling with React plugin
- esbuild for production server bundling
- TypeScript for type safety across the stack