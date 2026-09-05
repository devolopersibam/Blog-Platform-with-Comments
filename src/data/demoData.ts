import { BlogPost, Comment, Profile } from '../types';

export const DEMO_USER: Profile = {
  id: 'demo-user-123',
  display_name: 'Alex Rivera',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
  bio: 'Design Systems Lead & Technical Writer. Exploring the intersection of human-computer interaction, clean typography, and modern web software.',
  created_at: '2026-01-15T08:00:00.000Z',
};

export const SECONDARY_USER: Profile = {
  id: 'demo-user-456',
  display_name: 'Sophia Chen',
  avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
  bio: 'Frontend Architect & UI Enthusiast.',
  created_at: '2026-02-01T10:00:00.000Z',
};

export const INITIAL_POSTS: BlogPost[] = [
  {
    id: 'post-1',
    author_id: 'demo-user-123',
    author: DEMO_USER,
    title: 'Designing Interfaces People Love: The Art of Crafting Digital Systems',
    slug: 'designing-interfaces-people-love',
    excerpt: 'Great software design is invisible. It guides users effortlessly, respects their focus, and turns complex workflows into intuitive digital experiences.',
    category: 'Design',
    cover_image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=1200',
    content: `
# Designing Interfaces People Love

Software is no longer just a utility—it is an environment we inhabit for hours every day. When we build interfaces, we are not merely arranging pixels on a grid; we are shaping how people think, communicate, and solve problems.

## 1. Respect the User's Attention

Every button, border, and badge competes for visual hierarchy. The best interfaces exercise restraint. By prioritizing whitespace and subtle contrast, you allow key actions to shine without overwhelming the viewer.

> "Simplicity is not the lack of clutter, that's a consequence of simplicity. Simplicity is somehow essentially describing the purpose and place of an object and product."

### Principles of Visual Calm:
- **Generous Whitespace**: Give elements breathing room to create logical grouping.
- **Harmonious Color Palette**: Use high-contrast accents sparingly for primary call-to-actions.
- **Purposeful Micro-interactions**: Feedback should feel natural and instantaneous.

## 2. Dynamic Typography

Typography carries the weight of your product's voice. Establishing clear scale ratios—from grand editorial headlines to refined caption text—makes content effortlessly scannable across screens of any form factor.

\`\`\`css
/* Clean editorial typography stack */
font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif;
line-height: 1.6;
letter-spacing: -0.011em;
\`\`\`

## 3. Designing for Performance and Motion

Fluid motion transforms static screens into living surfaces. Spring physics and subtle opacity shifts provide tactility that connects user input with system state changes. When combined with fast load times and instant optimistic updates, the web application feels as responsive as native desktop software.
    `.trim(),
    published: true,
    read_time_minutes: 5,
    created_at: '2026-09-01T10:00:00.000Z',
    updated_at: '2026-09-01T10:00:00.000Z',
    comments_count: 3,
  },
  {
    id: 'post-2',
    author_id: 'demo-user-456',
    author: SECONDARY_USER,
    title: 'The Future of Creative Technology & Web Frameworks in 2026',
    slug: 'future-of-creative-technology-2026',
    excerpt: 'A deep dive into how web standards, reactive engines, and modern browser APIs are converging to create unprecedented web experiences.',
    category: 'Technology',
    cover_image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1200',
    content: `
# The Future of Creative Technology & Web Frameworks

The modern web is evolving faster than ever. As browser runtime capabilities continue to accelerate, the line between web applications and native desktop desktop tools is disappearing.

## Reactive Architectures

With modern compiler-driven UI frameworks and serverless backends like Supabase, developer velocity has reached unimaginable heights. Developers can deploy full-stack applications with real-time sync, automated authentication, and global CDN delivery in minutes.

### Key Milestones:
1. **Zero-Latency State Sync**: Local-first sync models keeping client and server seamlessly linked.
2. **Standardized Edge Functions**: Lightweight serverless code running at network edge locations.
3. **AI-Assisted Workflows**: Intelligent dynamic content generation and automated accessibility audits.

Building for the modern web means embracing simplicity at the core while leveraging powerful cloud primitives.
    `.trim(),
    published: true,
    read_time_minutes: 4,
    created_at: '2026-09-02T14:30:00.000Z',
    updated_at: '2026-09-02T14:30:00.000Z',
    comments_count: 1,
  },
  {
    id: 'post-3',
    author_id: 'demo-user-123',
    author: DEMO_USER,
    title: 'Building Better Digital Experiences: Lessons Learned in Full-Stack Dev',
    slug: 'building-better-digital-experiences',
    excerpt: 'Key strategies for architecting resilient React applications, managing data stores, and maintaining consistent design tokens across components.',
    category: 'Engineering',
    cover_image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=80&w=1200',
    content: `
# Building Better Digital Experiences

Architecting software requires balance. Between feature velocity and technical debt, between visual flair and accessibility, every decision matters.

## Key Engineering Takeaways:

1. **Strive for Single Source of Truth**: Keep your backend models and frontend type declarations synchronized.
2. **Decouple Data Services**: Abstract database logic behind clean repository interfaces so you can mock data seamlessly during local development or testing.
3. **Prioritize Accessibility**: Semantic HTML and keyboard navigation should never be an afterthought.

By grounding our software in strong architectural foundations, we build applications that scale gracefully as user volume grows.
    `.trim(),
    published: true,
    read_time_minutes: 6,
    created_at: '2026-09-03T09:15:00.000Z',
    updated_at: '2026-09-03T09:15:00.000Z',
    comments_count: 2,
  },
  {
    id: 'post-4',
    author_id: 'demo-user-123',
    author: DEMO_USER,
    title: 'Mastering Personal Productivity: Systems for Focus in a Distracted World',
    slug: 'mastering-personal-productivity-focus-systems',
    excerpt: 'How to structure deep work blocks, eliminate digital friction, and build sustainable creative output habits.',
    category: 'Productivity',
    cover_image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200',
    content: `
# Mastering Personal Productivity

In an age of constant push notifications and context switching, focus is a competitive superpower.

## The 3-Step Deep Work Blueprint

1. **Time-Blocking**: Allocate 90-minute uninterrupted focus blocks for complex problem solving.
2. **Zero In-box Friction**: Batch communications to dedicated check-in windows during the day.
3. **Environment Design**: Keep your workspace clean and minimal to reduce subconscious mental noise.
    `.trim(),
    published: false, // Draft post example!
    read_time_minutes: 3,
    created_at: '2026-09-04T16:00:00.000Z',
    updated_at: '2026-09-04T16:00:00.000Z',
    comments_count: 0,
  }
];

export const INITIAL_COMMENTS: Comment[] = [
  {
    id: 'comment-1',
    post_id: 'post-1',
    user_id: 'demo-user-456',
    user: SECONDARY_USER,
    content: 'This is such an insightful piece! The point about generous whitespace really hit home—so many modern apps feel far too dense.',
    created_at: '2026-09-01T12:00:00.000Z',
  },
  {
    id: 'comment-2',
    post_id: 'post-1',
    user_id: 'demo-user-123',
    user: DEMO_USER,
    content: 'Thank you Sophia! Appreciate the feedback. Striking that balance is always a fun challenge.',
    created_at: '2026-09-01T12:30:00.000Z',
  },
  {
    id: 'comment-3',
    post_id: 'post-1',
    user_id: 'demo-user-456',
    user: SECONDARY_USER,
    content: 'Looking forward to implementing these typography principles in our upcoming design system refactor.',
    created_at: '2026-09-02T08:15:00.000Z',
  },
  {
    id: 'comment-4',
    post_id: 'post-2',
    user_id: 'demo-user-123',
    user: DEMO_USER,
    content: 'Great overview of 2026 web trends. Zero-latency state sync is definitely where the industry is heading.',
    created_at: '2026-09-02T15:00:00.000Z',
  },
  {
    id: 'comment-5',
    post_id: 'post-3',
    user_id: 'demo-user-456',
    user: SECONDARY_USER,
    content: 'Decoupling data services makes testing so much easier. Fantastic advice!',
    created_at: '2026-09-03T11:20:00.000Z',
  },
];
