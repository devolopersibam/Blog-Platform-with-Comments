# Journal — Blog Platform with Comments

A modern, full-stack **Blog Platform with Comments** featuring an Apple-inspired minimal design language, user authentication, rich article CRUD management, interactive comments, creator dashboard analytics, real-time search/filtering, and zero-config Demo Mode.

---

## ✨ Key Features

- **Apple-Inspired Design System**: Clean typography, rounded glassmorphism panels, soft borders, pill controls, generous whitespace, and responsive layouts.
- **Dual Backend Architecture (Demo & Firebase)**:
  - **Demo Mode**: Zero-config instant exploration using `localStorage` and pre-loaded editorial sample posts.
  - **Production Mode**: Full integration with **Firebase Authentication**, **Cloud Firestore**, and **Firestore Security Rules**.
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
- **Backend / Database**: Firebase (Firebase Authentication, Cloud Firestore, Security Rules).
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

## 🔑 Firebase Setup (Production Mode)

To connect your own Firebase project:

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password provider) and **Cloud Firestore**.
3. Deploy or paste the security rules from `firestore.rules` in your Firestore Rules tab.
4. Create `.env.local` in the project root:

```env
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
VITE_APP_MODE=production
```

5. Restart dev server (`npm run dev`).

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
│   ├── lib/               # Firebase app, auth, and Firestore initializer
│   ├── pages/             # HomePage, BlogListPage, PostDetailPage, DashboardPage, etc.
│   ├── services/          # authService, postService, commentService data layers
│   ├── types/             # TypeScript data models
│   ├── App.tsx            # Routes and layout wrap
│   ├── main.tsx           # Entry point
│   └── index.css          # Tailwind CSS v4 design tokens
├── firestore.rules        # Cloud Firestore security rules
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
3. Set environment variables (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_APP_MODE`).
4. Click **Deploy**.
