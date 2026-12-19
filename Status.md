# Project Status — Journal (Blog Platform with Comments)

> **Purpose**: Fast, low-context reference for the full project structure, recent changes, and current state. Read this before exploring files.

## Snapshot
- **App**: Journal — full-stack Blog Platform with Comments (Apple-inspired minimal UI).
- **Branch**: `main` (local commits ahead of `origin/main` until pushed manually).
- **Stack**: React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, React Router DOM v7, Lucide React, Firebase (`firebase/auth`, `firebase/firestore`), `oxlint`.
- **Backend** (`src/lib/firebase.ts`): Production-only Firebase Authentication + Cloud Firestore (`isFirebaseConfigured()`, `app`, `auth`, `db`).

## Last Changes
- **Author Comment Pinning & Writer LinkedIn Profile Badge**:
  - Added `pinned` / `pinned_at` on `Comment` (`src/types/index.ts`), `commentService.setCommentPinned()` (unpins prior pinned comment on the same post and sorts pinned comments first), `firestore.rules` author-only `comments` update rule (`pinned`, `pinned_at`, `updated_at`), and **Pin / Unpin** + **Pinned by Author** badge in `CommentSection.tsx`.
  - Added `linkedin_url` on `Profile`, `normalizeLinkedInUrl()` in `src/lib/moderation.ts`, LinkedIn Profile URL input in `ProfilePage.tsx`, and pro **LinkedIn** profile badges in `AuthorProfilePage.tsx` and `PostDetailPage.tsx`.
- **Contact Us & Support Page (`/contact`)**:
  - Created `src/pages/ContactPage.tsx` with direct contact email (`sibambijali@gmail.com` with Copy & Send Email actions), interactive email composer form, LinkedIn profile link (`https://www.linkedin.com/in/sibambijali/`), project credits (**Created by Sibam Developer** `https://github.com/devolopersibam`, **Managed by Editing Studio**), and bottom **Support Us** Razorpay section (`https://razorpay.me/@editingstudio`).
  - Wired `/contact` route in `App.tsx` and added **Contact Us** links in `Footer.tsx`.
- **Mobile View UI Animation & Unslop Polish**:
  - Updated mobile navigation drawer (`Navbar.tsx`) with active route highlighting, `Profile Settings` link, `44px`-friendly tap targets, `aria-expanded`, and tactile press feedback.
  - Refined mobile layouts and motion in `HomePage.tsx` (stacked full-width CTAs, responsive `text-3xl` hero, `p-6` topics banner), `BlogListPage.tsx` (edge-to-edge horizontal category pill scroll, aligned sort/search controls), `DashboardPage.tsx` (email wrapping, compact 2-col mobile stat cards), and `PostDetailPage.tsx` (wrapping author header + `data-tooltip` action pills).
- **UI Animation & Unslop System-Wide Polish**:
  - Created `src/components/common/MotionPrimitives.tsx` (`Reveal` with `IntersectionObserver` + `PageTransition` keyed by `location.pathname`) and unified editorial motion tokens/keyframes in `src/index.css` (`--ease-editorial`, `--ease-exit`, `@media (hover: hover) and (pointer: fine)`, and `@media (prefers-reduced-motion: reduce)`).
  - Upgraded `HomePage.tsx` with staggered hero entrances, live essay/topic counts (`tabular-nums`), scroll-triggered reveals, a 3-pillar **Built for focused reading and writing** section, and tactile topic pills.
  - Added enter/exit modal & toast animations (`Modal.tsx`, `Toast.tsx`, `ReportModal.tsx`, `Navbar.tsx` dropdown & mobile drawer) and staggered `PostGrid.tsx` card entrances.
  - Completed `unslop` cleanup across `Navbar.tsx`, `Footer.tsx`, `PostCard.tsx`, `PolicyLayout.tsx`, `PolicyConsentBox.tsx`, `GoogleRegisterModal.tsx`, `ForgotPasswordModal.tsx`, `CommentSection.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `ProfilePage.tsx`, and `CreateEditPostPage.tsx` (removed `Sparkles`, `font-extrabold`/`font-bold` headings, `uppercase tracking-wider` labels, `transition-all`, `animate-pulse` skeletons, and `hover:scale-105` card image zooms).
- **Rich-Text Short Excerpt & Writer Guide**:
  - Upgraded **Short Excerpt** in `CreateEditPostPage.tsx` to use `LexicalEditor` (all formatting, Google Fonts, colors, links, Rich Text/Markdown toggle) with `excerpt_editor_state` persisted on `BlogPost` (`src/types/index.ts`, `postService.ts`).
  - Added a collapsible **Writer Guide** above the Short Excerpt editor explaining length, supported formatting, and where excerpts appear.
  - Rendered rich-text excerpts via `LexicalContentRenderer` in `PostDetailPage.tsx` and Live Preview, while stripping Markdown to plain text via `stripMarkdownToPlainText()` in `PostCard.tsx`, `Layout Guide`, and Open Graph meta tags.
- **Short Excerpt on Article Detail & Live Preview**:
  - Rendered `post.excerpt` between the author header divider and cover image in `PostDetailPage.tsx` (and in `CreateEditPostPage.tsx` Live Preview + Layout Guide).
- **Custom UI Tooltips in Lexical Editor**:
  - Replaced native browser `title` attributes in `LexicalEditor.tsx` with `[data-tooltip]` CSS tooltips in `src/index.css`.
- **Editor Find & Replace with Temporary Yellow Highlighting**:
  - Added a **Find & Replace** button in the toolbar and a side floating pop box (with **Close (`X`)**, **Match Case (`Aa`)**, **Replace**, and **Replace All**).
  - Highlights matching and newly replaced words in light yellow (`#fef08a` via `CSS.highlights` / `::highlight(journal-find)`) while open, and clears all temporary highlights immediately when closed.
- **Rich Text / Markdown Editor Mode Toggle & Local Conversion**:
  - Added a **Rich Text | Markdown** toggle in the top-right of `LexicalEditor.tsx`.
  - When text is already written, switching locks behind a modal offering **Backup Text (Copy & Download `.md`)**, **Convert & Continue** (local conversion between Rich Text and Markdown via `$convertFromMarkdownString` / `$convertToMarkdownString`), and **Clear & Switch**.
  - Markdown mode writes directly to `content`, clears `editor_state`, and renders cleanly via `LexicalContentRenderer`.
- **106 Google Fonts Searchable Picker & On-Demand Loader**:
  - Created `src/lib/googleFonts.ts` (`GOOGLE_FONTS` with 106 fonts across Sans, Serif, Display, Handwriting, and Mono, plus `loadGoogleFont()` and `loadGoogleFontsFromEditorState()`).
  - Replaced the static font `<select>` in `LexicalEditor.tsx` with a searchable, category-filtered Google Fonts popover that loads fonts on demand and automatically loads article fonts in `LexicalContentRenderer`.
- **Animated Card & Article Layout Guide**:
  - Added a collapsible **Card & Article Layout Guide** in `CreateEditPostPage.tsx` with a circular hide/unhide button (`w-9 h-9 rounded-full`) and smooth `grid-rows` / `opacity` transition mapping `Category`, `Cover Image`, `Article Title`, `Short Excerpt`, and `Article Body` to Explore cards and the article view.
- **Full Rich-Text Editor Toolbar, Google Fonts & Policy Disclosure**:
  - Loaded **Google Fonts** (`Inter`, `Roboto`, `Open Sans`, `Lora`, `Merriweather`, `Playfair Display`, `JetBrains Mono`) in `index.html`.
  - Expanded `LexicalEditor.tsx` with Word-style font & formatting tools (Google Font selector, font size dropdown + `A^`/`Av` steppers, `Aa` text case converter, clear formatting, subscript, superscript, text color & highlight color pickers, text alignment) plus read-only `LexicalContentRenderer` using `BlogPost.editor_state`.
  - Disclosed **Google Fonts** in `PolicyPages.tsx` (`PrivacyPolicyPage` & `CopyrightPolicyPage`).
- **Trusted Drive Allowlist for Cover & Profile Picture Links**:
  - Added `normalizeTrustedImageUrl()` and `isTrustedDriveHost()` in `src/lib/media.ts` restricting pasted image URLs to trusted providers (**Google, Microsoft, Apple, Jio, Zoho**, plus built-in Unsplash/Picsum/DiceBear), and auto-converting Google Drive share links.
  - Enforced the allowlist in `MediaPickerModal.tsx` (for both Profile Picture and Cover Image URL fields) and `CreateEditPostPage.tsx` on submit.
- **Lexical Google Drive Image Tool & Link UI Popup**:
  - Added `parseGoogleDriveImageUrl()` in `src/lib/media.ts` (strictly restricts to `drive.google.com` / `lh3.googleusercontent.com` and converts share links to direct `https://lh3.googleusercontent.com/d/<ID>` preview URLs).
  - Added `src/components/blog/LexicalImageNode.tsx` (`ImageNode` + `IMAGE_TRANSFORMER`) and the **Insert Google Drive Image** + **Insert/Edit Link** UI popups in `LexicalEditor.tsx`.
  - Updated `PostDetailPage.tsx` and `CreateEditPostPage.tsx` Live Preview to render `![alt](url)` images cleanly.
- **Project Skills Installed (`.agents/skills/`)**:
  - Installed `ui-animation`, `vibe-security-audit`, `unslop`, and `pentagi-security-audit` into `.agents/skills/` for project-scoped discovery.
- **Meta Lexical Rich-Text Editor**:
  - Installed `lexical` and `@lexical/*` (`@lexical/react`, `@lexical/rich-text`, `@lexical/list`, `@lexical/link`, `@lexical/markdown`, `@lexical/code`, `@lexical/selection`, `@lexical/utils`, `@lexical/history`).
  - Created `src/components/blog/LexicalEditor.tsx` with formatting toolbar (Undo/Redo, H1/H2/H3, Bold, Italic, Underline, Strikethrough, Inline Code, Bullet/Numbered Lists, Quote, Code Block, validated Links) and two-way Markdown sync (`$convertFromMarkdownString` / `$convertToMarkdownString`), replacing the plain `<textarea>` in `CreateEditPostPage.tsx`.
- **Dynamic Blog & Root Domain Link Previews (Open Graph / Twitter Cards)**:
  - Added static Open Graph & Twitter Card meta tags + `public/og-cover.png` (1200x630) in `index.html` for the root domain (`https://bj0urnal.vercel.app/`).
  - Added `api/post-preview.ts` Vercel serverless handler + crawler-aware rewrite in `vercel.json` so sharing `/post/:slug` serves that blog's `cover_image`, `title`, and `excerpt` to link-preview bots.
  - Added dynamic `document.title` and `og:*` / `twitter:*` meta updates in `PostDetailPage.tsx`.
- **Removed `VITE_` Env Prefix**:
  - Configured `envPrefix: ['FIREBASE_', 'UNSPLASH_', 'EMAILJS_']` in `vite.config.ts` and typed `ImportMetaEnv` in `src/vite-env.d.ts`.
  - Removed `VITE_` from `src/lib/firebase.ts`, `src/lib/media.ts`, `src/services/reportService.ts`, `scripts/seedFirestore.mjs`, `.env.example`, `.env.local`, and `AGENTS.md`.
- **Second Unslop & Security Hardening Pass**:
  - Updated `PostDetailPage.tsx` and `CreateEditPostPage.tsx` moderation badges from `uppercase tracking-wide` to sentence-case `font-semibold`/`font-medium` and validated `coverImage` with `isSafeImageUrl()` on submit.
  - Hardened `firestore.rules` for `unsubscribes` (strict key allowlist, email regex, and field size bounds) and `reports` (`status == 'open'` and `reason` size check on create).
- **404 Page & Vercel SPA Routing**:
  - Added `src/pages/NotFoundPage.tsx` and catch-all `<Route path="*" element={<NotFoundPage />} />` in `src/App.tsx`.
  - Added `vercel.json` SPA rewrites for direct route links.
- **Email Unsubscribe Flow & Admin Tracking**:
  - Added `/unsubscribe` (`src/pages/UnsubscribePage.tsx`), `UnsubscribeRecord` (`src/types/index.ts`), `unsubscribes` Firestore rules (`firestore.rules`), `adminService.addUnsubscribe()` / `getUnsubscribes()` / `deleteUnsubscribe()`, and the **Unsubscribes** tab in `AdminPanelPage.tsx`.
- **Custom Firebase Password Reset Action Page & Current Password Verification**:
  - Added `/reset-password` and `/auth/action` (`src/pages/ResetPasswordPage.tsx`) plus `verifyResetCode()`, `confirmResetPassword()`, and `applyEmailActionCode()` in `authService.ts` to handle Firebase Auth Action URL links (`oobCode`).
  - Updated `authService.setOrUpdatePassword()` and `ProfilePage.tsx` to require and verify the current password via `reauthenticateWithCredential()` before changing an existing password.
- **Unslop UI Polish & Security Hardening**:
  - Applied `unslop` polish across `index.css`, `HomePage.tsx`, `DashboardPage.tsx`, `BlogListPage.tsx`, `PostDetailPage.tsx`, and `CreateEditPostPage.tsx` (removed hero sparkles pill, replaced `font-extrabold` with `font-semibold`, removed `uppercase tracking-wider` stat/section labels, replaced `Welcome back` greeting with `Author Studio`, added `tabular-nums`, replaced `transition-all` and card hover lift with explicit transitions).
  - Hardened `firestore.rules` (enforced `requirePostApproval()` on non-admin `posts` create/update, `author_id` immutability on update, and `blocked == false` on comment creation), `src/lib/media.ts` + `MediaPickerModal.tsx` (image URL protocol allowlist via `isSafeImageUrl()` and 5 MB / MIME upload validation), `.gitignore` (added `.env`, `.env.*`, key/credential patterns), and patched `react-router-dom` via `npm audit fix`.
- **Admin Preview Moderation & 24h Rejection Reapply**:
  - Added an Admin Preview bar on `PostDetailPage.tsx` with **Accept & Publish** and **Reject** (with inline rejection reason input) for unpublished/pending posts.
  - Added `rejected_at` to `BlogPost` (`src/types/index.ts`) and `src/lib/moderation.ts` (`getReapplyCooldown`), storing `rejected_at` in `adminService.rejectPost()`.
  - Updated `DashboardPage.tsx`, `PostDetailPage.tsx`, and `CreateEditPostPage.tsx` so writers see the rejection reason and can reapply to publish after the 24-hour cooldown (while preserving auto-draft edits during the cooldown).
- **Admin Preview & Auto-Draft Permission Fixes**:
  - Updated `firestore.rules` to use safe `.data.get(...)` defaults for `role`, `blocked`, `comment_blocked`, and `published` (and initialized `blocked`/`comment_blocked` defaults in `authService.ts`).
  - Updated `AdminPanelPage.tsx` preview/user-post links to use `/post/${post.id}` and added an admin slug-query fallback in `postService.getPostBySlug()`.
- **Writer Profile & Comment Deep-Links**:
  - Added `/author/:authorId` (`src/pages/AuthorProfilePage.tsx`) and `authService.getProfileById()`.
  - Updated `PostCard.tsx` so clicking the writer profile opens `/author/:authorId`, clicking the comment badge opens `/post/:slug#comments` (scrolling to all comments + comment box), and clicking anywhere else on the card opens the full article.
  - Enriched `postService.getPosts()` with live `comments_count`.
- **DPDP Act (India) Consent & Policy Pages**:
  - Added `src/components/common/PolicyConsentBox.tsx` (unchecked-by-default, unbundled Privacy Notice + Terms checkboxes) on `LoginPage.tsx` and `RegisterPage.tsx` (required for both Email/Password and Google Sign-In), plus `consent_accepted_at` / `consent_version` audit logging in `authService.ts`.
- **Google Sign-In & Password Setup**:
  - Added Google Sign-In (`GoogleAuthProvider` + `signInWithPopup`) in `authService.ts`, `AuthContext.tsx`, `LoginPage.tsx`, and `RegisterPage.tsx`, fetching name, profile picture, and Gmail ID.
  - Added `GoogleRegisterModal.tsx` for first-time Google users (auto-filled registration popup without requiring a password).
  - Added **Set / Update / Reset Password** in `ProfilePage.tsx` (`linkWithCredential`, `updatePassword`, `sendPasswordResetEmail`).
- **Legal & Policy Pages**:
  - Added `src/components/common/PolicyLayout.tsx` and `src/pages/PolicyPages.tsx` (`/privacy-policy`, `/terms-of-service`, `/community-guidelines`, `/copyright-policy`, `/moderation-policy`), wired in `App.tsx`, `Footer.tsx`, and `RegisterPage.tsx`.
- **Reporting & Email Notifications**:
  - Added `ReportModal.tsx` and `reportService.ts` (`reports` & `mail` Firestore collections) so users can report articles, publishers, and comments (`PostDetailPage.tsx`, `CommentSection.tsx`).
  - Added the **Reports** tab in `AdminPanelPage.tsx` to resolve/dismiss reports and notify the reporter via EmailJS (if `EMAILJS_*` configured), Firestore `mail` queue, or `mailto:` fallback.
- **Admin Panel & Moderation**:
  - Added `/admin` (`src/pages/AdminPanelPage.tsx`) and `src/services/adminService.ts` with 4 tabs: Pending Article Approvals (`approvePost`/`rejectPost`), User Management (`blocked`, `comment_blocked`, `role`), Comment Moderation (`blockComment` for privacy policy breaches, `unblockComment`, `delete`), and Platform Settings (`settings/platform`).
  - Updated `CreateEditPostPage.tsx`, `CommentSection.tsx`, `DashboardPage.tsx`, `Navbar.tsx`, `authService.ts`, and `firestore.rules` to enforce admin approval before publishing, user blocking, and comment privacy blocks.
- **Role-Based Access Control (RBAC)**:
  - Added `UserRole` (`'admin' | 'author'`), `role`, and `email` to `Profile`; configured `sibambijali@gmail.com` as Admin in `authService.ts` and `firestore.rules`.
  - Updated `DashboardPage.tsx`, `ProfilePage.tsx`, `PostDetailPage.tsx`, and `CommentSection.tsx` with role badges and admin moderation (view/edit/delete any post, delete any comment).
- **Openverse/Unsplash Image Library & Avatar Rules**:
  - Replaced Openverse with **Unsplash** (`searchUnsplashImages()` in `src/lib/media.ts` using `UNSPLASH_ACCESS_KEY`) and integrated live Unsplash search + quick tags into `MediaPickerModal.tsx`.
  - Disabled local photo upload for profile pictures (`mode="avatar"`) in `MediaPickerModal.tsx`.
- **Auto-Draft & Media Picker**:
  - Added `src/components/common/MediaPickerModal.tsx` (open-source gallery, keyword generator, local file upload, custom URL) used by both `ProfilePage.tsx` (avatar) and `CreateEditPostPage.tsx` (cover image).
  - Added debounced auto-save for drafts in `CreateEditPostPage.tsx` (auto-saves to Firestore when in Draft mode + local recovery backup).
- **Production-Only Firebase Cleanup**:
  - Removed Demo Mode, `src/data/demoData.ts`, `getAppMode()`, `setAppMode`, and mode-switcher UI from `Navbar.tsx`, `Footer.tsx`, `LoginPage.tsx`, `DashboardPage.tsx`, `AuthContext.tsx`, `usePosts.ts`, and all services.
  - Configured `.env.local` for Firebase project `my-blogs-d1903` and added `scripts/seedFirestore.mjs` (`npm run seed`).
- **Firebase, Open-Source Media & AI Workflow Setup**:
  - Replaced `@supabase/supabase-js` with `firebase` (`firebase/auth`, `firebase/firestore`).
  - Added `src/lib/firebase.ts`, `src/vite-env.d.ts`, and `firestore.rules`.
  - Migrated `authService.ts`, `postService.ts`, `commentService.ts`, `AuthContext.tsx`, `LoginPage.tsx`, and `RegisterPage.tsx` to Firebase Auth + Cloud Firestore while preserving Demo Mode.
  - Added open-source commercial-use media helpers (`src/lib/media.ts` using Lorem Picsum + DiceBear) and `src/components/common/SvgLibrary.tsx`; replaced Unsplash URLs in `demoData.ts` and `CreateEditPostPage.tsx`.
  - Added `AGENTS.md` (AI rules including local-commit-only workflow and open-source media/icon/SVG rules) and `Status.md`.
- **`2f3bff1`** (`feat: initialize full-stack blog platform...`): Initialized full-stack TypeScript app, dual-mode services, pages, and components.

## Architecture & File Map
- `src/App.tsx` — Root router & layout (`Navbar`, `<main>`, `Footer`, `AuthProvider`).
- `src/types/index.ts` — Core types: `User`, `Profile`, `Category`, `BlogPost`, `Comment`, `FilterOptions`, `DashboardStats`, `AuthState`.
- `src/lib/firebase.ts` — `isFirebaseConfigured()`, `app`, `auth`, `db`.
- `src/lib/media.ts` — Image/avatar helpers (`searchUnsplashImages()`, `OPEN_SOURCE_COVER_IMAGES`, `getCoverImageUrl()`, `getAvatarUrl()`).
- `src/components/common/SvgLibrary.tsx` — Reusable open-source inline SVG brand mark & empty-state illustrations.
- `src/context/AuthContext.tsx` — Auth state, login/register/logout, profile updates.
- `src/services/`:
  - `authService.ts` — Firebase Auth + `profiles` Firestore doc operations.
  - `adminService.ts` — Platform settings, user blocking/roles, post approval, and comment privacy moderation.
  - `reportService.ts` — Submit and resolve reports on posts, publishers, and comments with email notifications.
  - `postService.ts` — `posts` Firestore CRUD, author profile hydration, filtering, dashboard stats.
  - `commentService.ts` — `comments` Firestore fetch, create, and owner-only delete.
- `src/hooks/usePosts.ts` — Post list/filter hook.
- `src/components/`:
  - `common/` — `Navbar.tsx`, `Footer.tsx`, `Modal.tsx`, `MediaPickerModal.tsx`, `ReportModal.tsx`, `GoogleRegisterModal.tsx`, `ForgotPasswordModal.tsx`, `PolicyConsentBox.tsx`, `Toast.tsx`, `ProtectedRoute.tsx`.
  - `blog/` — `PostCard.tsx`, `PostGrid.tsx`.
  - `comments/` — `CommentSection.tsx`.
- `src/pages/` — `HomePage.tsx`, `BlogListPage.tsx`, `PostDetailPage.tsx`, `AuthorProfilePage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `DashboardPage.tsx`, `CreateEditPostPage.tsx`, `ProfilePage.tsx`, `AdminPanelPage.tsx`.
- `firestore.rules` — Cloud Firestore security rules for `profiles`, `posts`, `comments`.
- `scripts/seedFirestore.mjs` — Idempotent Firebase Auth + Firestore seeder (`npm run seed`, reads `.env.local`).

## Routes
- **Public**: `/`, `/blog`, `/post/:slug`, `/author/:authorId`, `/login`, `/register`, `/privacy-policy`, `/terms-of-service`, `/community-guidelines`, `/copyright-policy`, `/moderation-policy`
- **Protected** (`ProtectedRoute`): `/dashboard`, `/create-post`, `/edit-post/:id`, `/profile`

## Database Schema (Cloud Firestore)
- `profiles/{userId}` — `id`, `email`, `display_name`, `avatar_url`, `bio`, `role` (`'admin' | 'author'`), `created_at`, `updated_at`.
- `posts/{postId}` — `author_id`, `title`, `slug`, `excerpt`, `content`, `cover_image`, `category`, `published`, `read_time_minutes`, `created_at`, `updated_at`.
- `comments/{commentId}` — `post_id`, `user_id`, `content`, `created_at`.

## Commands
- `npm run dev` — Start Vite dev server (`http://localhost:5173`).
- `npm run lint` — Run `oxlint`.
- `npm run build` — Production build (`vite build`).
- `npm run preview` — Preview production build.
- `npm run seed` — Seed Firebase Auth users (`alex.rivera@example.com`, `sophia.chen@example.com`) and Firestore collections (`profiles`: 2, `posts`: 7, `comments`: 4).

## Current State & Gaps
- No automated unit/e2e test suite is configured yet.
- TypeScript + Vite build and `oxlint` are the primary verification checks.
