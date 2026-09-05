# Journal — Blog Platform with Comments

A modern, full-stack **Blog Platform with Comments** featuring an Apple-inspired minimal design language, user authentication, rich article CRUD management, interactive comments, creator dashboard analytics, real-time search/filtering, and zero-config Demo Mode.

---

## ✨ Key Features

- **Apple-Inspired Design System**: Clean typography, rounded glassmorphism panels, soft borders, pill controls, generous whitespace, and responsive layouts.
- **Dual Backend Architecture (Demo & Supabase)**:
  - **Demo Mode**: Zero-config instant exploration using `localStorage` and pre-loaded editorial sample posts.
  - **Production Mode**: Full integration with **Supabase PostgreSQL**, **Supabase Auth**, and **Row Level Security (RLS)**.
- **Authentication**:
  - Email & Password registration/login with session persistence.
  - 1-Click Demo Login button for instant testing.
  - Protected author routes (`/dashboard`, `/create-post`, `/edit-post/:id`, `/profile`).
- **Article & Content Management**:
  - Full CRUD operations for blog posts.
  - Live markdown split preview tab during creation and editing.
  - Auto-generated URL slugs, reading time calculator, category tags, and cover image picker.
  - Published vs Draft status control.
- **Interactive Comment System**:
  - Nested post discussion threads.
  - Character counter & validation.
  - Ownership restriction allowing users to delete their own comments.
- **Creator Dashboard**:
  - Stats overview (Total Posts, Published Count, Draft Count, Total Comments).
  - Filterable post management table with quick View, Edit, and Delete actions.
- **Discovery & Search**:
  - Real-time search across titles, excerpts, and authors.
  - Category pill filter tabs (Design, Technology, Engineering, Productivity, Tutorials).
  - Sorting by latest or oldest.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS v4, Lucide React icons, React Router DOM v7.
- **Backend / Database**: Supabase (PostgreSQL, Supabase Auth, Row Level Security).
- **Hosting**: Vercel ready.

---

## 🚀 Quick Start (Demo Mode)

The application works **out of the box** without requiring any Supabase setup!

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Supabase Setup (Production Mode)

To connect your own Supabase database:

1. Create a project at [supabase.com](https://supabase.com).
2. Execute the SQL script in `supabase/migrations/20260905000000_initial_schema.sql` in your Supabase SQL Editor to create tables and RLS policies.
3. Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_MODE=production
```

4. Restart dev server (`npm run dev`).

---

## 🏗️ Project Structure

```text
Blog Platform with Comments/
├── src/
│   ├── components/
│   │   ├── blog/          # PostCard, PostGrid
│   │   ├── comments/      # CommentSection
│   │   └── common/        # Navbar, Footer, Modal, Toast, ProtectedRoute
│   ├── context/           # AuthContext (Dual-mode state)
│   ├── data/              # Initial editorial demo data
│   ├── hooks/             # usePosts custom hook
│   ├── lib/               # Supabase client initializer
│   ├── pages/             # HomePage, BlogListPage, PostDetailPage, DashboardPage, etc.
│   ├── services/          # authService, postService, commentService data layers
│   ├── types/             # TypeScript data models
│   ├── App.tsx            # Routes and layout wrap
│   ├── main.tsx           # Entry point
│   └── index.css          # Tailwind CSS v4 design tokens
├── supabase/
│   └── migrations/        # PostgreSQL SQL migration
├── .env.example
├── .env.local
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 📦 Build & Deployment

### Build for Production
```bash
npm run build
```

### Vercel Deployment
1. Push project to GitHub.
2. Import repository in [Vercel](https://vercel.com).
3. Set environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_MODE`).
4. Click **Deploy**.
