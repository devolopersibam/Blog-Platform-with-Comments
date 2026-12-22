<div align="center">
  <img src="public/pwa-192x192.png" alt="Journal Logo" width="72" height="72" />
  <h1>Journal — Editorial Blog Platform with Comments</h1>
  <p>
    An independent publishing platform for long-form essays on design, technology, and software engineering — built with <strong>React 19</strong>, <strong>TypeScript</strong>, <strong>Vite 8</strong>, <strong>Tailwind CSS v4</strong>, and <strong>Firebase</strong>.
  </p>
  <p>
    <a href="https://bjournal.us.ci">Live Site (bjournal.us.ci)</a> ·
    <a href="https://bj0urnal.vercel.app">Vercel Mirror</a> ·
    <a href="https://bjournal.us.ci/sitemap.xml">Sitemap</a>
  </p>
</div>

---

![Journal Editorial Homepage Preview](docs/preview.jpg)

---

## Overview

**Journal** is a full-stack editorial publishing platform designed around calm typography, fast performance, and production-grade security. Writers compose rich-text or Markdown essays with Meta Lexical, readers engage in moderated discussions, and admins oversee the platform from a dedicated moderation console.

## Core Capabilities

| Area | Highlights |
| :--- | :--- |
| **Editorial Publishing** | Meta Lexical rich-text & Markdown editor (`LexicalEditor.tsx`) with 106 on-demand Google Fonts, Google Drive image embeds, Find & Replace, Rich Text / Markdown conversion, debounced draft auto-save, and live preview. |
| **Reader Discussions** | Interactive comment threads (`CommentSection.tsx`) with author **Pin / Unpin**, privacy-breach comment blocking, and abuse reporting (`ReportModal.tsx`). |
| **Authentication & Security** | Google Sign-In (`signInWithPopup` with redirect fallback) and Email/Password auth with mandatory email verification, trusted mail provider checks, brute-force lockouts, DPDP consent, and Google reCAPTCHA v3 (`/api/verify-recaptcha`). |
| **PWA & Device Alerts** | Installable Progressive Web App (`manifest.webmanifest`, `sw.js`), one-click **Install App** cards on Dashboard & Profile (auto-hidden in standalone mode), and a navbar **Notifications** bell with an **Alerts** toggle for desktop and mobile OS notification panels. |
| **Help & Contact Systems** | **Say Your Problem** support ticket system (`/help`) with problem tags, `TKT-XXXXXX` tracking, and live reply notifications (`/help#my-tickets`), plus Firestore-backed **Contact Us** (`/contact`) with real-time admin alerts. |
| **Admin Console** | Protected `/editorial-console` (`AdminRoute`) for article approvals, 30-day soft-deleted post retention, user management & Firebase Auth purge (`/api/admin/delete-user`), reports, support tickets, contact replies, broadcast notifications, unsubscribes, and a live site-wide announcement banner. |
| **SEO & Performance** | Route-level `React.lazy()` code splitting, Vite manual chunking, non-blocking Google Fonts, dynamic `/sitemap.xml` (`/api/sitemap`), `robots.txt`, `llms.txt`, `/.well-known/ard.json`, and crawler-aware Open Graph previews (`/api/post-preview`). |

---

## Tech Stack

- **Frontend**: React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, React Router DOM v7, Meta Lexical, Lucide React
- **Backend & Database**: Firebase v11 (`firebase/auth`, `firebase/firestore`), Cloud Firestore Security Rules (`firestore.rules`)
- **Hosting & Serverless**: Vercel (`api/post-preview.ts`, `api/sitemap.ts`, `api/verify-recaptcha.ts`, `api/admin/delete-user.ts`, `vercel.json`)
- **Code Quality**: `oxlint` (`.oxlintrc.json`)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template and fill in your keys
cp .env.example .env.local

# 3. Start the local development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Firebase & Environment Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password and Google providers) and **Cloud Firestore**.
3. Publish the security rules from `firestore.rules` under **Firestore Database → Rules**.
4. Configure `.env.local` using the project prefixes defined in `vite.config.ts`:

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

# Optional: Google reCAPTCHA v3
RECAPTCHA_SITE_KEY=your-recaptcha-v3-site-key
RECAPTCHA_SECRET_KEY=your-recaptcha-v3-secret-key
```

---

## Project Structure

```text
Blog-Platform-with-Comments/
├── api/
│   ├── admin/delete-user.ts       # Server-side Firebase Auth user purge
│   ├── post-preview.ts            # Dynamic Open Graph / Twitter Card HTML for crawlers
│   ├── sitemap.ts                 # Dynamic XML sitemap (/sitemap.xml)
│   └── verify-recaptcha.ts        # Google reCAPTCHA v3 verification
├── docs/
│   └── preview.jpg                # Application preview screenshot
├── public/
│   ├── .well-known/ard.json       # Agentic Resource Discovery manifest
│   ├── llms.txt                   # LLM-friendly site summary
│   ├── manifest.webmanifest       # PWA manifest
│   ├── robots.txt                 # Crawler directives & sitemap reference
│   ├── sw.js                      # Service worker (caching + notificationclick)
│   └── app-logo.png / pwa-*.png / apple-touch-icon.png / og-cover.png
├── src/
│   ├── components/
│   │   ├── blog/                  # LexicalEditor, LexicalImageNode, PostCard, PostGrid
│   │   ├── comments/              # CommentSection
│   │   └── common/                # Navbar, Footer, AnnouncementBanner, NotificationBell, PwaInstallCard, Modal, MediaPickerModal, ReportModal, Toast, ProtectedRoute, AvatarImg, MotionPrimitives
│   ├── context/                   # AuthContext, PwaInstallContext
│   ├── hooks/                     # usePosts
│   ├── lib/                       # firebase, media, googleFonts, emailSecurity, moderation, recaptcha, pwaNotifications, productionGuard
│   ├── pages/                     # HomePage, BlogListPage, PostDetailPage, AuthorProfilePage, DashboardPage, CreateEditPostPage, ProfilePage, AdminPanelPage, HelpPage, ContactPage, LoginPage, RegisterPage, ResetPasswordPage, PolicyPages, UnsubscribePage, NotFoundPage
│   ├── services/                  # authService, postService, commentService, adminService, reportService, ticketService, contactService
│   ├── types/                     # Shared TypeScript interfaces
│   ├── App.tsx                    # Lazy-loaded routes & providers
│   ├── main.tsx                   # Entry point, SW registration & production guard
│   └── index.css                  # Tailwind CSS v4 & design tokens
├── firestore.rules                # Cloud Firestore security rules
├── vercel.json                    # Security headers, rewrites & SPA routing
├── vite.config.ts                 # Vite 8, chunking & envPrefix config
├── Status.md                      # Architecture & change log
└── README.md
```

---

## Commands

```bash
npm run dev      # Start Vite development server
npm run lint     # Run oxlint across the codebase
npm run build    # Type-aware production bundle with source maps (dist/)
npm run preview  # Preview the production build locally
```

---

## Deployment (Vercel)

1. Push the repository to GitHub and import it into [Vercel](https://vercel.com).
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables** (along with `FIREBASE_SERVICE_ACCOUNT_JSON` and `RECAPTCHA_SECRET_KEY` for `/api/*` endpoints).
3. Deploy — `vercel.json` handles security headers, `/sitemap.xml`, crawler Open Graph rewrites, `/api/*` routes, and SPA fallbacks.

---

<div align="center">
  <p>
    Created by <a href="https://github.com/devolopersibam"><strong>Sibam Developer</strong></a> ·
    Managed by <strong>Editing Studio</strong> ·
    <a href="https://www.linkedin.com/in/sibambijali/">LinkedIn</a> ·
    <a href="mailto:support@bjournal.us.ci">support@bjournal.us.ci</a>
  </p>
  <p>
    <a href="https://bjournal.us.ci">Home</a> ·
    <a href="https://bjournal.us.ci/blog">Explore</a> ·
    <a href="https://bjournal.us.ci/help">Help</a> ·
    <a href="https://bjournal.us.ci/contact">Contact Us</a> ·
    <a href="https://bjournal.us.ci/privacy-policy">Privacy Policy</a> ·
    <a href="https://bjournal.us.ci/terms-of-service">Terms of Service</a>
  </p>
  <p><sub>© 2026 Journal Publishing Inc. All rights reserved.</sub></p>
</div>
