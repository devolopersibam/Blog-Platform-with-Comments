# Project AI Rules — Journal (Blog Platform with Comments)

## 1. Context & Status Workflow
- **Read `Status.md` first** at the start of any task to understand the current architecture, routes, schema, and recent changes without scanning the whole repo.
- **Update `Status.md`** whenever you add/remove files, change routes or database schema, or complete a feature/fix—keep the **Last Changes** and **Current State** sections accurate and concise.

## 2. Architecture (Production Firebase)
- This app runs in **Production Mode only**, backed by Firebase (`firebase/auth` for Authentication and `firebase/firestore` for Cloud Firestore via `src/lib/firebase.ts`).
- Keep data-fetching and Firebase logic inside `src/services/` (`authService.ts`, `postService.ts`, `commentService.ts`) and `src/hooks/`, not directly inside page or presentational components.

## 3. Tech Stack & Code Conventions
- **Stack**: React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4 (`src/index.css`), React Router DOM v7, Lucide React, Firebase v12 (`firebase/auth`, `firebase/firestore`).
- **Types**: Define and export shared interfaces/types (`User`, `Profile`, `BlogPost`, `Comment`, `Category`, `FilterOptions`, `DashboardStats`, `AuthState`) in `src/types/index.ts`.
- **Components**:
  - `src/components/common/` for shared UI (`Navbar`, `Footer`, `Modal`, `Toast`, `ProtectedRoute`).
  - `src/components/blog/` and `src/components/comments/` for domain components.
  - `src/pages/` for route-level views wired in `src/App.tsx`.
- **UI & Design Craft (`unslop`)**: Every time you create or update any UI (both mobile and desktop views), you **MUST** read and follow the `.agents/skills/unslop/SKILL.md` skill (4px spacing grid, quiet neutral chrome, `>= 11px` readable mobile labels, sentence-case labels, no `animate-pulse` / `transition-all` / `font-bold` headings / emoji labels).
- **Linting**: Respect `.oxlintrc.json` (`react/rules-of-hooks: error`, `react/only-export-components: warn`).

## 4. Media, Icons & SVG Libraries
- **Pictures / Cover Images**: Use **Unsplash** (`https://api.unsplash.com/search/photos` via `UNSPLASH_ACCESS_KEY`) and **Lorem Picsum** (`https://picsum.photos/seed/...`) via `src/lib/media.ts`. Never commit real Unsplash or Firebase keys (`.env.local` is gitignored).
- **Avatars**: Use **Unsplash** search or **DiceBear** (`https://api.dicebear.com/7.x/avataaars/svg?seed=...`, MIT) via `getAvatarUrl()` in `src/lib/media.ts`. Users cannot upload local photos for profile pictures.
- **Icons**: Use `lucide-react` (ISC license) for all UI icons.
- **SVGs**: Place reusable open-source inline SVG graphics/illustrations in `src/components/common/SvgLibrary.tsx`.

## 5. Database & Security
- Firestore collections: `profiles`, `posts`, `comments`.
- Security rules live in `firestore.rules`. Keep owner-only write/delete checks (`request.auth.uid == ...`) and draft-post read restrictions (`published == true || request.auth.uid == resource.data.author_id`) enforced whenever adding fields or collections.
- Never commit `.env.local` or real Firebase keys; only `.env.example` belongs in git.

## 6. Verification & Git Workflow
- Run `npm run lint` (`oxlint`) and `npm run build` (`vite build`) after code changes and report actual results.
- **Commit locally, never push**: after any changes are made and verified, stage and create a local `git commit` with a concise, descriptive message. **Never run `git push`** — the user handles pushing manually.
