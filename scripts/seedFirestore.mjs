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
import { getFirestore, doc, setDoc } from 'firebase/firestore';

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
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('Missing VITE_FIREBASE_* variables in .env.local or .env');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function ensureUser({ email, password, displayName, bio }) {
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

  const now = new Date().toISOString();
  await setDoc(
    doc(db, 'profiles', cred.user.uid),
    {
      id: cred.user.uid,
      display_name: displayName,
      avatar_url: avatarUrl,
      bio,
      created_at: now,
      updated_at: now,
    },
    { merge: true }
  );

  return cred.user.uid;
}

async function seed() {
  console.log(`Seeding Firestore project: ${firebaseConfig.projectId}...`);

  // 1. Seed Alex Rivera + Alex's posts & comment
  const alexUid = await ensureUser({
    email: 'alex.rivera@example.com',
    password: 'password123',
    displayName: 'Alex Rivera',
    bio: 'Design Systems Lead & Technical Writer. Exploring the intersection of human-computer interaction, clean typography, and modern web software.',
  });

  const alexPosts = [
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
      content: `# Deep Dive into Modern TypeScript Architecture\n\n*Work in progress...*\n\nStructuring a scalable frontend requires decoupling data transport from UI representation. By establishing strict service boundaries, switching between mock mode and production Firebase becomes trivial.`,
    },
  ];

  for (const post of alexPosts) {
    await setDoc(doc(db, 'posts', post.id), post, { merge: true });
  }

  await setDoc(
    doc(db, 'comments', 'comment-2'),
    {
      id: 'comment-2',
      post_id: 'post-1',
      user_id: alexUid,
      content:
        'Thanks Sophia! Consistency in elevation and typography scale really makes everything click.',
      created_at: '2026-08-21T10:05:00.000Z',
    },
    { merge: true }
  );

  await signOut(auth);

  // 2. Seed Sophia Chen + Sophia's post & comment
  const sophiaUid = await ensureUser({
    email: 'sophia.chen@example.com',
    password: 'password123',
    displayName: 'Sophia Chen',
    bio: 'Frontend Architect & UI Enthusiast.',
  });

  await setDoc(
    doc(db, 'posts', 'post-2'),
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
    { merge: true }
  );

  await setDoc(
    doc(db, 'comments', 'comment-1'),
    {
      id: 'comment-1',
      post_id: 'post-1',
      user_id: sophiaUid,
      content:
        'This captures the philosophy of restraint so well. Whitespace truly is one of the hardest things to get right in enterprise software.',
      created_at: '2026-08-21T09:15:00.000Z',
    },
    { merge: true }
  );

  await signOut(auth);
  console.log('Seeded profiles (2), posts (4), and comments (2) successfully!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Firestore seed failed:', err?.code || err?.message || err);
  process.exit(1);
});
