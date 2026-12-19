import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const rootDir = process.cwd();
loadEnvFile(path.join(rootDir, '.env.local'));
loadEnvFile(path.join(rootDir, '.env'));

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('Missing FIREBASE_* variables in .env.local or .env');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function ensureAuthUser({ email, password, displayName }) {
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, email, password);
  } catch (err) {
    if (err?.code === 'auth/email-already-in-use') {
      cred = await signInWithEmailAndPassword(auth, email, password);
    } else {
      throw err;
    }
  }

  const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`;
  await updateProfile(cred.user, { displayName, photoURL: avatarUrl });
  return { uid: cred.user.uid, avatarUrl };
}

function buildSeedData(alexUid, sophiaUid) {
  const now = new Date().toISOString();

  const profiles = [
    {
      id: alexUid,
      email: 'alex.rivera@example.com',
      display_name: 'Alex Rivera',
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent('Alex Rivera')}`,
      bio: 'Design Systems Lead & Technical Writer. Exploring the intersection of human-computer interaction, clean typography, and modern web software.',
      linkedin_url: 'https://www.linkedin.com/in/sibambijali/',
      role: 'author',
      created_at: now,
      updated_at: now,
    },
    {
      id: sophiaUid,
      email: 'sophia.chen@example.com',
      display_name: 'Sophia Chen',
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent('Sophia Chen')}`,
      bio: 'Frontend Architect & UI Enthusiast.',
      linkedin_url: 'https://www.linkedin.com/in/sophia-chen/',
      role: 'author',
      created_at: now,
      updated_at: now,
    },
  ];

  const posts = [
    {
      id: 'post-1',
      author_id: alexUid,
      title: 'Designing Interfaces People Love: The Art of Crafting Digital Systems',
      slug: 'designing-interfaces-people-love',
      excerpt:
        'Great software design is invisible. It guides users effortlessly, respects their focus, and turns complex workflows into intuitive digital experiences.',
      category: 'Design',
      cover_image: 'https://picsum.photos/seed/design-systems/1200/800',
      published: true,
      read_time_minutes: 4,
      created_at: '2026-08-20T14:30:00.000Z',
      updated_at: '2026-08-20T14:30:00.000Z',
      content: `# Designing Interfaces People Love\n\nSoftware is no longer just a utility—it is an environment we inhabit for hours every day. When we build interfaces, we are not merely arranging pixels on a grid; we are shaping how people think, communicate, and solve problems.\n\n## 1. Respect the User's Attention\n\nEvery button, border, and badge competes for visual hierarchy. The best interfaces exercise restraint. By prioritizing whitespace and subtle contrast, you allow key actions to shine without overwhelming the viewer.\n\n### Principles of Visual Calm:\n- **Generous Whitespace**: Give elements breathing room to create logical grouping.\n- **Harmonious Color Palette**: Use high-contrast accents sparingly for primary call-to-actions.\n- **Purposeful Micro-interactions**: Feedback should feel natural and instantaneous.`,
    },
    {
      id: 'post-2',
      author_id: sophiaUid,
      title: 'The Architecture of Modern Frontend: Speed Without Compromises',
      slug: 'architecture-of-modern-frontend',
      excerpt:
        'How fine-grained reactivity, edge caching, and strict type safety converge to create resilient web applications in 2026.',
      category: 'Engineering',
      cover_image: 'https://picsum.photos/seed/modern-frontend/1200/800',
      published: true,
      read_time_minutes: 3,
      created_at: '2026-08-28T09:15:00.000Z',
      updated_at: '2026-08-28T09:15:00.000Z',
      content: `# The Architecture of Modern Frontend\n\nWeb performance is no longer an afterthought—it is a core product feature.\n\n## Eliminating Waterfall Requests\nModern architectures fetch data at the route boundary and stream fragments as they resolve. Avoiding cascading client-side useEffects dramatically improves Time to Interactive.\n\n## Type Safety End-to-End\nSharing strict interfaces between database schemas and React components prevents entire classes of runtime regressions before code ever leaves your local environment.`,
    },
    {
      id: 'post-3',
      author_id: alexUid,
      title: 'Why Calm Engineering Cultures Outperform Chaotic Sprints',
      slug: 'calm-engineering-cultures-outperform',
      excerpt:
        'Shipping sustainable software requires deep focus, clear ownership, and asynchronous clarity rather than constant urgency and context switching.',
      category: 'Productivity',
      cover_image: 'https://picsum.photos/seed/calm-engineering/1200/800',
      published: true,
      read_time_minutes: 3,
      created_at: '2026-09-02T16:45:00.000Z',
      updated_at: '2026-09-02T16:45:00.000Z',
      content: `# Why Calm Engineering Cultures Outperform\n\nThere is a persistent myth in technology that speed equals chaos. In reality, the fastest teams are often the calmest.\n\n## The Cost of Constant Urgency\nEvery unplanned Slack ping or ad-hoc status meeting fragments a developer's mental model. Rebuilding context takes up to 25 minutes.\n\n## Building Asynchronous Leverage\n1. **Write things down**: Clear RFCs eliminate ambiguous meetings.\n2. **Protect Maker Schedules**: Group syncs into narrow windows.\n3. **Small, Incremental PRs**: Reviewable code ships faster and breaks less.`,
    },
    {
      id: 'post-4',
      author_id: alexUid,
      title: 'Draft: Deep Dive into Modern TypeScript Architecture',
      slug: 'deep-dive-modern-typescript-architecture',
      excerpt:
        'Unpublished draft exploring clean service layer abstractions, type-safe APIs, and domain-driven modular patterns in React.',
      category: 'Tutorials',
      cover_image: 'https://picsum.photos/seed/typescript-architecture/1200/800',
      published: false,
      read_time_minutes: 2,
      created_at: '2026-09-04T11:20:00.000Z',
      updated_at: '2026-09-04T11:20:00.000Z',
      content: `# Deep Dive into Modern TypeScript Architecture\n\n*Work in progress...*\n\nStructuring a scalable frontend requires decoupling data transport from UI representation. By establishing strict service boundaries, switching data backends becomes trivial.`,
    },
    {
      id: 'post-5',
      author_id: sophiaUid,
      title: 'Edge Computing & Serverless Databases: What Actually Matters',
      slug: 'edge-computing-serverless-databases',
      excerpt:
        'A practical look at latency, cold starts, and global data replication when building responsive web apps on modern cloud infrastructure.',
      category: 'Technology',
      cover_image: 'https://picsum.photos/seed/edge-cloud/1200/800',
      published: true,
      read_time_minutes: 4,
      created_at: '2026-09-10T12:00:00.000Z',
      updated_at: '2026-09-10T12:00:00.000Z',
      content: `# Edge Computing & Serverless Databases\n\nMoving compute closer to users only helps when your data isn't stuck in a single distant region.\n\n## Practical Takeaways\n- **Cache aggressively** at the CDN layer for public editorial content.\n- **Keep mutations simple** with clear security rules and predictable document structures.\n- **Measure real user latency** instead of synthetic benchmarks.`,
    },
    {
      id: 'post-6',
      author_id: alexUid,
      title: 'Starting a Technical Writing Habit That Sticks',
      slug: 'starting-a-technical-writing-habit',
      excerpt:
        'You do not need groundbreaking ideas to publish consistently—documenting what you learned this week is enough to help thousands of peers.',
      category: 'General',
      cover_image: 'https://picsum.photos/seed/writing-habit/1200/800',
      published: true,
      read_time_minutes: 3,
      created_at: '2026-09-15T08:30:00.000Z',
      updated_at: '2026-09-15T08:30:00.000Z',
      content: `# Starting a Technical Writing Habit That Sticks\n\nThe best technical blogs read like friendly field notes from someone who just solved a real problem.\n\n## Three Simple Rules\n1. **Write for yourself six months ago.**\n2. **Keep posts focused on one clear idea.**\n3. **Publish before it feels perfect.**`,
    },
    {
      id: 'post-7',
      author_id: alexUid,
      title: 'Journal Platform Showcase: Every Editor & Markdown Feature in Action',
      slug: 'journal-platform-showcase-all-features',
      excerpt:
        'A complete demonstration article showcasing cover images, categories, auto-drafting, reading time, rich Markdown formatting, and live reader comments.',
      category: 'Tutorials',
      cover_image: 'https://picsum.photos/seed/journal-showcase/1200/800',
      published: true,
      read_time_minutes: 5,
      created_at: '2026-09-20T10:00:00.000Z',
      updated_at: '2026-09-20T10:00:00.000Z',
      content: `# Journal Platform Showcase\n\nWelcome to a full demonstration of every publishing option available in **Journal**—from *cover imagery* and *category tagging* to structured **Markdown** and real-time comments.\n\n## 1. Typography & Hierarchy\n\nUse headings (\`#\`, \`##\`, \`###\`) to organize long-form essays into scannable sections.\n\n### Key Formatting Options\n- **Bold emphasis** for key takeaways\n- *Italicized terms* for nuance and titles\n- Inline \`code snippets\` for technical references\n\n> "Clarity is the counterbalance of profound thoughts." — Luc de Clapiers\n\n## 2. Structured Workflows\n\n1. **Auto-Draft Saving**: Every keystroke is backed up locally and synced to Cloud Firestore.\n2. **Unsplash Cover Picker**: Search and attach high-resolution photography without exposing raw API URLs.\n3. **Interactive Comments**: Readers can join the discussion below any published post.\n\n\`\`\`ts\n// Example: clean service boundary\nexport const publishStory = (title: string) => ({\n  title,\n  published: true,\n});\n\`\`\`\n\nFeel free to leave a comment below to test the discussion thread!`,
    },
  ];

  const comments = [
    {
      id: 'comment-1',
      post_id: 'post-1',
      user_id: sophiaUid,
      content:
        'This captures the philosophy of restraint so well. Whitespace truly is one of the hardest things to get right in enterprise software.',
      pinned: true,
      pinned_at: '2026-08-21T09:30:00.000Z',
      created_at: '2026-08-21T09:15:00.000Z',
    },
    {
      id: 'comment-2',
      post_id: 'post-1',
      user_id: alexUid,
      content:
        'Thanks Sophia! Consistency in elevation and typography scale really makes everything click.',
      created_at: '2026-08-21T10:05:00.000Z',
    },
    {
      id: 'comment-3',
      post_id: 'post-2',
      user_id: alexUid,
      content:
        'Eliminating request waterfalls made a huge difference in our dashboard load times too.',
      created_at: '2026-08-29T11:20:00.000Z',
    },
    {
      id: 'comment-4',
      post_id: 'post-7',
      user_id: sophiaUid,
      content:
        'Love how clean the Markdown headings, blockquotes, and code snippets look in this showcase post!',
      created_at: '2026-09-20T12:15:00.000Z',
    },
  ];

  return { profiles, posts, comments };
}

async function writeAuthorData(uid, data) {
  const profile = data.profiles.find((p) => p.id === uid);
  if (profile) {
    await setDoc(doc(db, 'profiles', profile.id), profile, { merge: true });
  }
  for (const post of data.posts.filter((p) => p.author_id === uid)) {
    await setDoc(doc(db, 'posts', post.id), post, { merge: true });
  }
  for (const comment of data.comments.filter((c) => c.user_id === uid)) {
    const commentRef = doc(db, 'comments', comment.id);
    const existing = await getDoc(commentRef);
    if (!existing.exists()) {
      await setDoc(commentRef, comment);
    }
  }
}

async function seed() {
  console.log(`Seeding Firestore project: ${firebaseConfig.projectId}...`);

  try {
    const alex = await ensureAuthUser({
      email: 'alex.rivera@example.com',
      password: 'password123',
      displayName: 'Alex Rivera',
    });
    const alexData = buildSeedData(alex.uid, 'pending-sophia');
    await writeAuthorData(alex.uid, alexData);
    await signOut(auth);

    const sophia = await ensureAuthUser({
      email: 'sophia.chen@example.com',
      password: 'password123',
      displayName: 'Sophia Chen',
    });
    const sophiaData = buildSeedData(alex.uid, sophia.uid);
    await writeAuthorData(sophia.uid, sophiaData);
    await signOut(auth);

    console.log('Seeded Auth users + Firestore profiles (2), posts (7), and comments (4)!');
    process.exit(0);
  } catch (err) {
    if (err?.code === 'auth/configuration-not-found') {
      console.warn(
        'Firebase Auth Email/Password is not enabled yet; attempting direct Firestore seed...'
      );
      const fallbackData = buildSeedData('seed-alex-rivera', 'seed-sophia-chen');
      for (const profile of fallbackData.profiles) {
        await setDoc(doc(db, 'profiles', profile.id), profile, { merge: true });
      }
      for (const post of fallbackData.posts) {
        await setDoc(doc(db, 'posts', post.id), post, { merge: true });
      }
      for (const comment of fallbackData.comments) {
        await setDoc(doc(db, 'comments', comment.id), comment, { merge: true });
      }
      console.log('Seeded Firestore profiles (2), posts (6), and comments (3) directly!');
      process.exit(0);
    }
    throw err;
  }
}

seed().catch((err) => {
  console.error('Firestore seed failed:', err?.code || err?.message || err);
  process.exit(1);
});
