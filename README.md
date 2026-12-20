# Journal — Editorial Blog Platform with Comments

A modern, full-stack **Blog Platform with Comments** built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, and **Firebase** (Authentication + Cloud Firestore), featuring a quiet editorial UI, Lexical rich-text publishing, PWA installability with device notifications, an Admin moderation console, and a Help & Support ticket system.

---

## Key Features

- **Editorial UI & Mobile-First Experience**:
  - Quiet, Apple-inspired surfaces with `unslop` typography, `tabular-nums` metadata, custom `[data-tooltip]` hover captions, and smooth reduced-motion-aware transitions.
  - Responsive mobile layouts with a horizontally scrollable bottom navigation bar in the Admin Panel.
- **Progressive Web App (PWA) & Device Notifications**:
  - Installable PWA (`public/manifest.webmanifest`, `public/sw.js`, custom app icon & maskable icons).
  - One-click **Install App** cards on the Dashboard and Profile pages that automatically hide in standalone PWA mode or after installation, plus a compact footer in PWA mode.
  - Real-time **Notifications** bell in the navbar with **Alerts** On/Off toggle for desktop and mobile OS notification panels (`ServiceWorkerRegistration.showNotification` + `notificationclick` routing).
- **Authentication & Security**:
  - Google Sign-In (`GoogleRegisterModal` for first-time setup) and Email/Password authentication with mandatory email verification, trusted mail provider checks, brute-force lockouts, and Google reCAPTCHA v3 verification (`/api/verify-recaptcha`).
  - DPDP Act (India) consent checkboxes (`PolicyConsentBox`) and password management (`Set / Update / Reset Password`) in Profile Settings.
- **Lexical Rich-Text & Markdown Editor**:
  - Meta Lexical editor (`LexicalEditor.tsx`) for both Article Body and Short Excerpt, supporting 106 on-demand Google Fonts, text/highlight colors, alignment, lists, code blocks, links, Google Drive image embeds, Find & Replace, and Rich Text / Markdown mode conversion.
  - Debounced auto-save for drafts, local recovery backup, live preview, and a collapsible Card & Article Layout Guide.
- **Comments, Pinning & Moderation**:
  - Interactive comment threads (`CommentSection.tsx`) with author **Pin / Unpin** support, privacy-breach comment blocking, and user reporting (`ReportModal.tsx`).
- **Help Ticket System & Contact Us**:
  - **Say Your Problem** in-page support ticket system (`/help`) with problem tags, `TKT-XXXXXX` IDs, and **My Support Tickets** tracker with live notifications when an admin replies or marks a ticket **Solved**.
  - **Contact Us** (`/contact`) saves messages directly to Firestore (`contact_messages`), alerts admins in real time, and supports database-backed admin replies.
- **Admin Panel (`/editorial-console`)**:
  - Protected by `AdminRoute` (non-admins receive 404).
  - Manage pending article approvals, 30-day soft-deleted posts, users (block/comment-block/role/delete including Firebase Auth purge via `/api/admin/delete-user`), comments, reports, support tickets, contact messages, broadcast notifications, email unsubscribes, and platform settings (including a live site-wide announcement banner with On/Off toggle).

---

## Tech Stack

- **Frontend**: React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, React Router DOM v7, Meta Lexical, Lucide React.
- **Backend & Auth**: Firebase v11 (`firebase/auth`, `firebase/firestore`), Cloud Firestore Security Rules (`firestore.rules`).
- **Hosting & Serverless**: Vercel (`api/post-preview.ts`, `api/verify-recaptcha.ts`, `api/admin/delete-user.ts`, `vercel.json`).
- **Linting**: `oxlint` (`.oxlintrc.json`).

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (copy .env.example to .env.local)
# 3. Start local development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Firebase & Environment Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password and Google providers) and **Cloud Firestore**.
3. Publish the security rules from `firestore.rules` in **Firestore Database -> Rules**.
4. Create `.env.local` in the project root (note: this project uses `FIREBASE_`, `UNSPLASH_`, and `EMAILJS_` prefixes configured in `vite.config.ts`):

```env
# Firebase Configuration (Required)
FIREBASE_API_KEY=your-firebase-api-key
FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
FIREBASE_APP_ID=your-firebase-app-id

# Unsplash Image Search (Access Key)
UNSPLASH_ACCESS_KEY=your-unsplash-access-key

# Optional: EmailJS for automatic reporter email notifications
EMAILJS_SERVICE_ID=your-emailjs-service-id
EMAILJS_TEMPLATE_ID=your-emailjs-template-id
EMAILJS_PUBLIC_KEY=your-emailjs-public-key
```

---

## Project Structure

```text
Blog-Platform-with-Comments/
├── api/
│   ├── admin/delete-user.ts   # Server-side Firebase Auth user purge endpoint
│   ├── post-preview.ts        # Dynamic Open Graph / Twitter Card metadata for crawlers
│   └── verify-recaptcha.ts    # Google reCAPTCHA v3 token verification
├── public/
│   ├── manifest.webmanifest   # PWA manifest
│   ├── sw.js                  # Service worker (caching + notificationclick handler)
│   └── app-logo.png / pwa-*.png / apple-touch-icon.png / og-cover.png
├── src/
│   ├── components/
│   │   ├── blog/              # LexicalEditor, LexicalImageNode, PostCard, PostGrid
│   │   ├── comments/          # CommentSection
│   │   └── common/            # Navbar, Footer, AnnouncementBanner, NotificationBell, PwaInstallCard, Modal, MediaPickerModal, ReportModal, Toast, ProtectedRoute, AvatarImg, MotionPrimitives, etc.
│   ├── context/               # AuthContext, PwaInstallContext
│   ├── hooks/                 # usePosts
│   ├── lib/                   # firebase, media, googleFonts, emailSecurity, moderation, recaptcha, pwaNotifications
│   ├── pages/                 # HomePage, BlogListPage, PostDetailPage, AuthorProfilePage, DashboardPage, CreateEditPostPage, ProfilePage, AdminPanelPage, HelpPage, ContactPage, LoginPage, RegisterPage, ResetPasswordPage, PolicyPages, UnsubscribePage, NotFoundPage
│   ├── services/              # authService, postService, commentService, adminService, reportService, ticketService, contactService
│   ├── types/                 # Shared TypeScript interfaces
│   ├── App.tsx                # Routes, providers, and layout shell
│   ├── main.tsx               # App entry point & service worker registration
│   └── index.css              # Tailwind CSS v4 & motion/tooltip styles
├── firestore.rules            # Cloud Firestore security rules
├── vercel.json                # Security headers, crawler rewrites, SPA routing
├── vite.config.ts             # Vite 8 & envPrefix config
├── Status.md                  # Architecture, routes, and recent change log
└── README.md
```

---

## Commands

```bash
npm run dev      # Start Vite dev server
npm run lint     # Run oxlint
npm run build    # Production build (dist/)
npm run preview  # Preview production build
```

---

## Deployment (Vercel)

1. Push the repository to GitHub and import it into [Vercel](https://vercel.com).
2. Add the environment variables from `.env.example` (plus `FIREBASE_SERVICE_ACCOUNT_JSON` and `RECAPTCHA_SECRET_KEY` for serverless endpoints if used).
3. Deploy — `vercel.json` handles security headers, `/api/*` routing, crawler Open Graph rewrites, and SPA fallbacks.
