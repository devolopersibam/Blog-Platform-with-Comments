# Blog Platform with Comments --- Development Plan

## 1. Project Overview

Build a modern full-stack **Blog Platform with Comments** where users
can register, log in, create and manage blog posts, and interact through
comments.

The application will use:

-   **React + Vite** for the frontend
-   **Supabase** for authentication and database
-   **Vercel** for production hosting
-   `.env` / `.env.local` for environment configuration
-   `.gitignore` + Git/GitHub for version control
-   A **Demo Mode** that works with sample/mock data without requiring a
    real Supabase account
-   A clean **Apple-inspired UI** with minimal layouts, rounded
    surfaces, subtle shadows, excellent typography, smooth interactions,
    and responsive design

------------------------------------------------------------------------

# 2. Main Goals

The application should demonstrate:

-   Full-stack application structure
-   User authentication
-   RESTful-style data operations
-   Database integration
-   Blog content management
-   Comment-based user interaction
-   Protected user actions
-   Demo/mock-data architecture
-   Production deployment
-   Secure environment-variable handling
-   Responsive Apple-inspired UI/UX

------------------------------------------------------------------------

# 3. Recommended Tech Stack

## Frontend

-   React
-   Vite
-   TypeScript
-   Tailwind CSS
-   React Router
-   Supabase JavaScript SDK
-   Lucide React or another lightweight icon library

## Backend / Database

-   Supabase
    -   Supabase Auth
    -   PostgreSQL Database
    -   Row Level Security (RLS)

## Hosting

-   Vercel

## Development

-   Git
-   GitHub
-   VS Code
-   npm

------------------------------------------------------------------------

# 4. Core Features

## 4.1 User Authentication

Implement:

-   Register
-   Login
-   Logout
-   Persistent session
-   Auth state handling
-   Protected user actions
-   User profile/basic account information

Optional later:

-   Google OAuth
-   Email verification
-   Password reset

### Authentication Flow

``` text
User
 ↓
React Login/Register
 ↓
Supabase Auth
 ↓
Authenticated Session
 ↓
Protected Application
```

------------------------------------------------------------------------

# 5. Blog Post Management

Authenticated users can:

### Create Post

Fields:

-   Title
-   Slug
-   Cover image URL
-   Short excerpt
-   Content
-   Published/unpublished status
-   Created date
-   Updated date

### Read Posts

Users can:

-   View all published posts
-   Open individual post pages
-   Read post content
-   See author information
-   See comments

### Update Post

Authors can:

-   Edit their own posts
-   Update title/content
-   Change cover image
-   Update publication status

### Delete Post

Authors can:

-   Delete their own posts
-   Confirm before deletion

Users must not be able to edit or delete another user's posts.

------------------------------------------------------------------------

# 6. Comment System

Users can:

-   Read comments
-   Add comments
-   Delete their own comments
-   See comment author
-   See comment creation time

Recommended initial comment structure:

``` text
comment
├── id
├── post_id
├── user_id
├── content
└── created_at
```

Optional future features:

-   Comment editing
-   Comment replies
-   Like/upvote
-   Comment moderation
-   Report comment

------------------------------------------------------------------------

# 7. Supabase Database Design

Recommended tables:

``` text
profiles
posts
comments
```

## Profiles

``` text
profiles
├── id
├── display_name
├── avatar_url
└── created_at
```

The `id` should correspond to the authenticated Supabase user's ID.

## Posts

``` text
posts
├── id
├── author_id
├── title
├── slug
├── excerpt
├── content
├── cover_image
├── published
├── created_at
└── updated_at
```

## Comments

``` text
comments
├── id
├── post_id
├── user_id
├── content
└── created_at
```

------------------------------------------------------------------------

# 8. Database Relationships

Recommended relationship:

``` text
profiles
   │
   └──< posts
          │
          └──< comments
```

Meaning:

-   One user can create many posts.
-   One post can have many comments.
-   One user can create many comments.

------------------------------------------------------------------------

# 9. Supabase Row Level Security

Enable **RLS** on all application tables.

Recommended policies:

### Profiles

-   Users can read appropriate profile information.
-   Users can update their own profile.

### Posts

-   Anyone can read published posts.
-   Authenticated users can create posts.
-   Authors can update their own posts.
-   Authors can delete their own posts.

### Comments

-   Anyone can read comments on published posts.
-   Authenticated users can create comments.
-   Users can delete their own comments.
-   Users cannot modify another user's comments.

Conceptually:

``` text
User A
  ↓
Own Post → READ / UPDATE / DELETE

User A
  ↓
User B's Post → READ only if published

User A
  ↓
User B's Comment → READ
                 → NO DELETE
```

RLS must be the actual security layer. Do not rely only on React UI
restrictions.

------------------------------------------------------------------------

# 10. Demo Mode

The project must support a **Demo Mode** so the application can be
explored without creating an account or connecting to production
Supabase data.

## Demo Mode Goals

A visitor should be able to:

-   Open the application
-   See realistic sample blog posts
-   Open post details
-   View sample comments
-   Search/filter sample content
-   Experience the UI without authentication

For actions that require a backend, provide controlled demo behavior.

Examples:

``` text
Create Post
     ↓
Demo Mode
     ↓
Create temporary local/mock post
```

``` text
Add Comment
     ↓
Demo Mode
     ↓
Add temporary local comment
```

The demo data should not modify the real Supabase database.

------------------------------------------------------------------------

# 11. Demo Mode Architecture

Create a data abstraction layer so the UI does not directly depend on
Supabase.

Recommended structure:

``` text
services/
├── authService.ts
├── postService.ts
├── commentService.ts
└── demoService.ts
```

Or:

``` text
repositories/
├── postRepository.ts
├── commentRepository.ts
└── authRepository.ts
```

The application can select its data source:

``` text
APP_MODE=demo
        ↓
Mock / Local Data

APP_MODE=production
        ↓
Supabase
```

This makes the project easier to maintain and test.

------------------------------------------------------------------------

# 12. Demo Data

Create realistic sample content.

Example:

``` text
posts:
- Building Better Digital Experiences
- The Future of Creative Technology
- A Simple Guide to Modern Web Design
- How AI Is Changing Content Creation
- Designing Interfaces People Love
```

Sample comments should look realistic but must be clearly demo/mock
content.

Store initial demo data separately:

``` text
src/
└── data/
    ├── demoPosts.ts
    ├── demoComments.ts
    └── demoUsers.ts
```

For demo mutations, use local state or localStorage.

------------------------------------------------------------------------

# 13. Application Pages

## Public Pages

``` text
/
├── Home
├── Explore / Blog
├── Post Details
├── Login
└── Register
```

## Protected Pages

``` text
/dashboard
/my-posts
/create-post
/edit-post/:id
/profile
```

------------------------------------------------------------------------

# 14. Home Page

The home page should feel like a polished modern editorial product.

Recommended sections:

``` text
Navigation
      ↓
Hero Section
      ↓
Featured Post
      ↓
Latest Posts
      ↓
Popular / Trending
      ↓
CTA
      ↓
Footer
```

Keep the page clean and avoid unnecessary visual clutter.

------------------------------------------------------------------------

# 15. Blog Listing Page

Features:

-   Search
-   Category/filter support if implemented
-   Latest posts
-   Featured posts
-   Pagination or load-more
-   Responsive post cards

Post card:

``` text
┌──────────────────────────┐
│      Cover Image         │
├──────────────────────────┤
│ Category / Date          │
│ Blog Post Title          │
│ Short excerpt...         │
│ Author        Read More →│
└──────────────────────────┘
```

------------------------------------------------------------------------

# 16. Post Details Page

Structure:

``` text
Back to Blog
       ↓
Category / Date
       ↓
Large Post Title
       ↓
Author Information
       ↓
Hero Image
       ↓
Article Content
       ↓
Share Actions
       ↓
Comments
       ↓
Related Posts
```

The article should be easy to read with a comfortable content width and
typography.

------------------------------------------------------------------------

# 17. Dashboard

Authenticated users should have a simple dashboard.

Show:

-   Total posts
-   Published posts
-   Draft posts
-   Total comments
-   Recent posts
-   Quick create-post button

Example:

``` text
Welcome back

[ 12 Posts ] [ 8 Published ] [ 4 Drafts ]

Recent Posts
────────────────────────
Post 1       Published
Post 2       Draft
Post 3       Published
```

------------------------------------------------------------------------

# 18. Apple-Inspired UI Direction

The visual language should be inspired by Apple's design philosophy, but
should **not copy Apple's proprietary layouts, assets, or branding**.

## Design Principles

-   Minimal
-   Clean
-   Premium
-   Spacious
-   Content-focused
-   Strong typography
-   Subtle borders
-   Soft shadows
-   Rounded corners
-   Smooth transitions
-   Clear hierarchy

## Suggested Visual Style

``` text
Background:
Very light neutral / system-like background

Cards:
Rounded corners
Subtle border
Very soft shadow

Buttons:
Compact
Rounded / pill style
Clear hierarchy

Typography:
Large editorial headings
Clean sans-serif body text

Spacing:
Generous whitespace

Animation:
Fast
Subtle
Purposeful
```

Avoid:

-   Excessive gradients
-   Too many colors
-   Huge shadows
-   Overloaded dashboards
-   Excessive animations
-   Unnecessary glass effects everywhere

------------------------------------------------------------------------

# 19. UI Components

Create reusable components:

``` text
components/
├── Navbar
├── Footer
├── Button
├── Input
├── Textarea
├── Modal
├── PostCard
├── PostGrid
├── PostEditor
├── CommentList
├── CommentItem
├── CommentForm
├── UserAvatar
├── SearchBar
├── FilterBar
├── Loading
├── Skeleton
├── EmptyState
├── ErrorState
└── ProtectedRoute
```

------------------------------------------------------------------------

# 20. Suggested Project Structure

``` text
blog-platform/
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │
│   ├── pages/
│   │   ├── Home/
│   │   ├── Blog/
│   │   ├── Post/
│   │   ├── Login/
│   │   ├── Register/
│   │   ├── Dashboard/
│   │   ├── CreatePost/
│   │   ├── EditPost/
│   │   └── Profile/
│   │
│   ├── layouts/
│   │
│   ├── services/
│   │   ├── authService.ts
│   │   ├── postService.ts
│   │   ├── commentService.ts
│   │   └── demoService.ts
│   │
│   ├── lib/
│   │   └── supabase.ts
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── usePosts.ts
│   │
│   ├── data/
│   │   ├── demoPosts.ts
│   │   ├── demoComments.ts
│   │   └── demoUsers.ts
│   │
│   ├── types/
│   │   ├── post.ts
│   │   ├── comment.ts
│   │   └── user.ts
│   │
│   ├── router/
│   │
│   ├── App.tsx
│   └── main.tsx
│
├── public/
│
├── .env.local
├── .env.example
├── .gitignore
├── package.json
├── vite.config.ts
├── README.md
└── supabase/
    └── migrations/
```

------------------------------------------------------------------------

# 21. Environment Variables

Use Vite environment variables.

Example `.env.local`:

``` env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_APP_MODE=production
```

Demo mode:

``` env
VITE_APP_MODE=demo
```

Create `.env.example`:

``` env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_APP_MODE=production
```

## Important

Never commit:

``` text
.env
.env.local
.env.production
```

Keep:

``` text
.env.example
```

inside Git.

For Vite, only variables prefixed with `VITE_` are exposed to browser
code. Therefore **never put Supabase service-role/private secrets in
`VITE_` variables**.

------------------------------------------------------------------------

# 22. `.gitignore`

Recommended:

``` gitignore
node_modules/

dist/
build/

.env
.env.local
.env.development
.env.development.local
.env.test
.env.test.local
.env.production
.env.production.local

*.log

.DS_Store
Thumbs.db

.vscode/*
!.vscode/extensions.json
```

------------------------------------------------------------------------

# 23. Git Workflow

Initialize:

``` bash
git init
git add .
git commit -m "chore: initial project setup"
```

Recommended branches:

``` text
main
└── develop
    ├── feature/auth
    ├── feature/blog-posts
    ├── feature/comments
    ├── feature/demo-mode
    └── feature/ui
```

Suggested commit style:

``` text
feat: add Supabase authentication
feat: add blog post CRUD
feat: add comments
feat: add demo mode
feat: add responsive Apple-inspired UI
fix: protect post editing
fix: improve comment validation
style: refine blog layout
chore: configure Vercel deployment
```

------------------------------------------------------------------------

# 24. Development Phases

## Phase 1 --- Project Setup

-   Create React + Vite project
-   Add TypeScript
-   Configure Tailwind CSS
-   Configure React Router
-   Install Supabase client
-   Create folder architecture
-   Initialize Git
-   Create `.gitignore`
-   Create `.env.example`

**Deliverable:** Clean frontend project foundation.

------------------------------------------------------------------------

## Phase 2 --- UI Foundation

Build:

-   Global layout
-   Navbar
-   Footer
-   Buttons
-   Inputs
-   Cards
-   Typography system
-   Responsive breakpoints
-   Light/dark theme if desired

Focus on the Apple-inspired visual system before implementing every
feature.

**Deliverable:** High-quality responsive design system.

------------------------------------------------------------------------

## Phase 3 --- Demo Mode First

Implement:

-   Demo posts
-   Demo users
-   Demo comments
-   Local demo authentication state
-   Local post creation
-   Local editing
-   Local deletion
-   Local comments

This allows the complete UI to be tested without Supabase.

**Deliverable:** Fully explorable demo application.

------------------------------------------------------------------------

## Phase 4 --- Supabase Setup

Create:

-   Supabase project
-   Database tables
-   Relationships
-   Authentication
-   RLS policies
-   Database indexes where appropriate

Create migration files for reproducible database setup.

**Deliverable:** Production-ready database foundation.

------------------------------------------------------------------------

## Phase 5 --- Authentication

Implement:

-   Register
-   Login
-   Logout
-   Session persistence
-   Auth listener
-   Protected routes
-   User profile creation

**Deliverable:** Working Supabase authentication.

------------------------------------------------------------------------

## Phase 6 --- Blog CRUD

Implement:

-   Create post
-   Read post
-   Edit post
-   Delete post
-   Draft/published state
-   Author permissions
-   Post search

**Deliverable:** Complete blog content management.

------------------------------------------------------------------------

## Phase 7 --- Comments

Implement:

-   Display comments
-   Add comment
-   Delete own comment
-   Authentication requirement
-   Validation
-   Loading states
-   Empty states

**Deliverable:** Working user interaction system.

------------------------------------------------------------------------

## Phase 8 --- Dashboard

Implement:

-   Post statistics
-   My posts
-   Drafts
-   Published posts
-   Recent comments
-   Create-post shortcut

**Deliverable:** Personal content management dashboard.

------------------------------------------------------------------------

## Phase 9 --- UX Polish

Add:

-   Loading skeletons
-   Toast notifications
-   Delete confirmations
-   Form validation
-   Error states
-   Empty states
-   Smooth page transitions
-   Responsive improvements

**Deliverable:** Production-quality UX.

------------------------------------------------------------------------

# 25. Validation

Validate:

### Authentication

-   Valid email
-   Password requirements
-   Duplicate account handling
-   Login errors

### Posts

-   Required title
-   Required content
-   Maximum title length
-   Slug generation
-   Valid cover image URL where required

### Comments

-   Required content
-   Maximum comment length
-   Prevent empty comments
-   Trim unnecessary whitespace

------------------------------------------------------------------------

# 26. Error Handling

Use clear user-friendly messages:

``` text
Unable to sign in. Please check your credentials.

Unable to publish this post.

You can only edit your own posts.

Unable to load comments.

Something went wrong. Please try again.
```

Do not expose database/internal error details directly to users.

------------------------------------------------------------------------

# 27. Loading States

Every async operation should have a visual state:

``` text
Loading
   ↓
Success

Loading
   ↓
Error

Loading
   ↓
Empty
```

Examples:

-   Post skeleton
-   Comment skeleton
-   Button loading state
-   Dashboard loading state
-   Full-page auth loading state

------------------------------------------------------------------------

# 28. Search & Discovery

Initial search can support:

-   Post title
-   Excerpt
-   Author name

Later enhancements:

-   Categories
-   Tags
-   Trending posts
-   Popular posts
-   Pagination
-   Full-text PostgreSQL search

------------------------------------------------------------------------

# 29. Performance

Keep the application fast by:

-   Lazy-loading pages
-   Optimizing images
-   Avoiding unnecessary re-renders
-   Keeping Supabase queries focused
-   Using pagination/load-more for large post lists
-   Debouncing search
-   Avoiding unnecessary real-time subscriptions

------------------------------------------------------------------------

# 30. Security Checklist

Before production:

-   [ ] RLS enabled
-   [ ] Users can only modify their own posts
-   [ ] Users can only delete their own comments
-   [ ] Draft posts are not publicly readable
-   [ ] Supabase service-role key is never exposed
-   [ ] `.env.local` is ignored
-   [ ] No secrets committed to GitHub
-   [ ] Form input validated
-   [ ] Auth state handled securely
-   [ ] Production environment variables configured in Vercel

------------------------------------------------------------------------

# 31. Vercel Deployment

Production hosting will use **Vercel**.

## Deployment Flow

``` text
Local Development
       ↓
Git
       ↓
GitHub
       ↓
Vercel
       ↓
Production
```

Steps:

1.  Push project to GitHub.
2.  Create a Vercel project.
3.  Import the GitHub repository.
4.  Confirm Vite build configuration.
5.  Add production environment variables.
6.  Deploy.
7.  Test production application.
8.  Configure custom domain if required.

------------------------------------------------------------------------

# 32. Vercel Environment Variables

Add:

``` text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_APP_MODE
```

For production:

``` text
VITE_APP_MODE=production
```

For a demo deployment:

``` text
VITE_APP_MODE=demo
```

Do not upload `.env.local` to Vercel manually. Configure environment
values through Vercel's project settings.

------------------------------------------------------------------------

# 33. Production Supabase Configuration

After Vercel deployment:

-   Add the production site URL to Supabase Auth URL configuration.
-   Configure redirect URLs correctly.
-   Test login/logout.
-   Test registration.
-   Test post CRUD.
-   Test comments.
-   Test RLS.
-   Verify published/draft visibility.

------------------------------------------------------------------------

# 34. Demo vs Production Flow

``` text
                 ┌───────────────┐
                 │   React App   │
                 └───────┬───────┘
                         │
                 Check APP_MODE
                    /          \
                   /            \
                demo          production
                 ↓                ↓
          Demo Services       Supabase
                 ↓                ↓
        Mock / local data    PostgreSQL
```

The UI should remain the same in both modes.

Only the data/auth layer changes.

------------------------------------------------------------------------

# 35. Testing Checklist

## Authentication

-   [ ] Register
-   [ ] Login
-   [ ] Logout
-   [ ] Session persistence
-   [ ] Invalid login
-   [ ] Protected pages
-   [ ] Redirect after login

## Blog

-   [ ] View posts
-   [ ] View single post
-   [ ] Create post
-   [ ] Edit own post
-   [ ] Delete own post
-   [ ] Draft mode
-   [ ] Publish post
-   [ ] Search posts

## Comments

-   [ ] View comments
-   [ ] Add comment
-   [ ] Delete own comment
-   [ ] Prevent unauthenticated comments
-   [ ] Validate comment

## Demo Mode

-   [ ] App opens without Supabase
-   [ ] Demo posts load
-   [ ] Demo comments load
-   [ ] Demo create works
-   [ ] Demo edit works
-   [ ] Demo delete works
-   [ ] Demo changes do not affect Supabase

## Responsive

-   [ ] Mobile
-   [ ] Tablet
-   [ ] Desktop
-   [ ] Large desktop

------------------------------------------------------------------------

# 36. Final Deliverables

The completed project should contain:

-   [ ] React + Vite application
-   [ ] TypeScript
-   [ ] Supabase Authentication
-   [ ] Supabase PostgreSQL database
-   [ ] RLS security
-   [ ] Blog post CRUD
-   [ ] Comment system
-   [ ] User profile
-   [ ] Dashboard
-   [ ] Search
-   [ ] Demo Mode
-   [ ] Responsive Apple-inspired UI
-   [ ] Loading/error/empty states
-   [ ] `.env.local`
-   [ ] `.env.example`
-   [ ] `.gitignore`
-   [ ] Git/GitHub repository
-   [ ] Vercel deployment
-   [ ] Production environment variables
-   [ ] Supabase production configuration
-   [ ] README with setup instructions

------------------------------------------------------------------------

# 37. Recommended Build Order

Follow this order:

``` text
1. React + Vite Setup
        ↓
2. TypeScript + Tailwind
        ↓
3. Git + .gitignore
        ↓
4. Environment Setup
        ↓
5. Apple-Inspired Design System
        ↓
6. Layout + Navigation
        ↓
7. Demo Mode
        ↓
8. Demo Blog CRUD
        ↓
9. Demo Comments
        ↓
10. Supabase Setup
        ↓
11. Database + RLS
        ↓
12. Authentication
        ↓
13. Real Blog CRUD
        ↓
14. Real Comments
        ↓
15. Dashboard
        ↓
16. Search + UX
        ↓
17. Security Testing
        ↓
18. Responsive Testing
        ↓
19. GitHub
        ↓
20. Vercel Deployment
        ↓
21. Production Testing
```

------------------------------------------------------------------------

# 38. Success Criteria

The project is complete when a visitor can open the application and
immediately explore a polished blog experience through **Demo Mode**,
while registered users can securely create accounts, publish and manage
their own posts, comment on posts, and manage their content.

The same React UI must work with both:

``` text
Demo Mode → Mock/local data
Production → Supabase
```

The final application should feel **clean, premium, fast, minimal, and
content-focused**, with an Apple-inspired design language and a
production-ready deployment workflow using **GitHub + Vercel +
Supabase**.
