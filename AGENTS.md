# Project AI Rules — Journal (Blog Platform with Comments)

## 1. Context & Status Workflow
- **Read `Status.md` first** at the start of any task to understand the current architecture, routes, schema, and recent changes without scanning the whole repo.
- **Update `Status.md`** whenever you add/remove files, change routes or database schema, or complete a feature/fix—keep the **Last Changes** and **Current State** sections accurate and concise.

## 2. Architecture & Dual-Mode Invariant
- This app supports two runtime modes controlled by `getAppMode()` in `src/lib/firebase.ts`:
  - **Demo Mode** (default when Firebase env vars are missing/placeholder or `VITE_APP_MODE !== 'production'`): uses `localStorage` and `src/data/demoData.ts`.
  - **Production Mode**: uses Firebase (`firebase/auth` for Authentication and `firebase/firestore` for Cloud Firestore).
- **Never break Demo Mode**: any new data feature or mutation in `src/services/` (`authService.ts`, `postService.ts`, `commentService.ts`) must work in both Demo and Production modes.
- Keep data-fetching and Firebase/localStorage logic inside `src/services/` and `src/hooks/`, not directly inside page or presentational components.

## 3. Tech Stack & Code Conventions
- **Stack**: React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4 (`src/index.css`), React Router DOM v7, Lucide React, Firebase v12 (`firebase/auth`, `firebase/firestore`).
- **Types**: Define and export shared interfaces/types (`User`, `Profile`, `BlogPost`, `Comment`, `Category`, `FilterOptions`, `DashboardStats`, `AuthState`) in `src/types/index.ts`.
- **Components**:
  - `src/components/common/` for shared UI (`Navbar`, `Footer`, `Modal`, `Toast`, `ProtectedRoute`).
  - `src/components/blog/` and `src/components/comments/` for domain components.
  - `src/pages/` for route-level views wired in `src/App.tsx`.
- **Linting**: Respect `.oxlintrc.json` (`react/rules-of-hooks: error`, `react/only-export-components: warn`).

## 4. Media, Icons & SVG Libraries (Free Commercial Use)
- **Pictures / Cover Images**: Use open-source, free-for-commercial-use providers via `src/lib/media.ts` (**Lorem Picsum** `https://picsum.photos/seed/...`). Never hardcode proprietary/restricted stock photo URLs.
- **Avatars**: Use **DiceBear** (`https://api.dicebear.com/7.x/avataaars/svg?seed=...`, MIT) via `getAvatarUrl()` in `src/lib/media.ts`.
- **Icons**: Use `lucide-react` (ISC license) for all UI icons.
- **SVGs**: Place reusable open-source inline SVG graphics/illustrations in `src/components/common/SvgLibrary.tsx`.

## 5. Database & Security
- Firestore collections: `profiles`, `posts`, `comments`.
- Security rules live in `firestore.rules`. Keep owner-only write/delete checks (`request.auth.uid == ...`) and draft-post read restrictions (`published == true || request.auth.uid == resource.data.author_id`) enforced whenever adding fields or collections.
- Never commit `.env.local` or real Firebase keys; only `.env.example` belongs in git.

## 6. Verification & Git Workflow
- Run `npm run lint` (`oxlint`) and `npm run build` (`vite build`) after code changes and report actual results.
- **Commit locally, never push**: after any changes are made and verified, stage and create a local `git commit` with a concise, descriptive message. **Never run `git push`** — the user handles pushing manually.
