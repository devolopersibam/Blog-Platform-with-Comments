interface ApiRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { send: (body: string) => unknown };
}

interface FirestoreStringField {
  stringValue?: string;
}

interface FirestoreBoolField {
  booleanValue?: boolean;
}

interface FirestorePostFields {
  slug?: FirestoreStringField;
  author_id?: FirestoreStringField;
  published?: FirestoreBoolField;
  visibility?: FirestoreStringField;
  updated_at?: FirestoreStringField;
  created_at?: FirestoreStringField;
}

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'my-blogs-d1903';
const DEFAULT_SITE_URL = 'https://bjournal.us.ci';
const ALLOWED_HOSTS = new Set([
  'bjournal.us.ci',
  'www.bjournal.us.ci',
  'bj0urnal.vercel.app',
]);

const STATIC_ROUTES: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/blog', changefreq: 'daily', priority: '0.9' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/help', changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms-of-service', changefreq: 'yearly', priority: '0.4' },
  { path: '/community-guidelines', changefreq: 'yearly', priority: '0.4' },
  { path: '/copyright-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/moderation-policy', changefreq: 'yearly', priority: '0.4' },
];

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function resolveSiteUrl(req: ApiRequest): string {
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (ALLOWED_HOSTS.has(host)) {
    return `https://${host}`;
  }
  return DEFAULT_SITE_URL;
}

function toIsoDate(raw?: string): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
}

async function fetchPublishedPosts(): Promise<
  Array<{ slug: string; authorId?: string; lastmod?: string | null }>
> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    PROJECT_ID
  )}/databases/(default)/documents`;

  try {
    const res = await fetch(`${baseUrl}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'posts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'published' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit: 500,
        },
      }),
    });

    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: FirestorePostFields };
    }>;

    const results: Array<{ slug: string; authorId?: string; lastmod?: string | null }> = [];
    for (const row of rows) {
      const fields = row.document?.fields;
      if (!fields || fields.published?.booleanValue !== true) continue;
      const visibility = fields.visibility?.stringValue || 'public';
      if (visibility === 'unlisted' || visibility === 'private') continue;

      const docId = row.document?.name?.split('/').pop();
      const slug = fields.slug?.stringValue || docId;
      if (!slug) continue;

      results.push({
        slug,
        authorId: fields.author_id?.stringValue,
        lastmod: toIsoDate(fields.updated_at?.stringValue || fields.created_at?.stringValue),
      });
    }
    return results;
  } catch {
    return [];
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const siteUrl = resolveSiteUrl(req);
  const posts = await fetchPublishedPosts();
  const today = new Date().toISOString().split('T')[0];

  const urls: string[] = [];

  for (const route of STATIC_ROUTES) {
    urls.push(
      `  <url>\n` +
        `    <loc>${escapeXml(`${siteUrl}${route.path}`)}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>${route.changefreq}</changefreq>\n` +
        `    <priority>${route.priority}</priority>\n` +
        `  </url>`
    );
  }

  const seenAuthors = new Set<string>();

  for (const post of posts) {
    const loc = `${siteUrl}/post/${encodeURIComponent(post.slug)}`;
    urls.push(
      `  <url>\n` +
        `    <loc>${escapeXml(loc)}</loc>\n` +
        (post.lastmod ? `    <lastmod>${post.lastmod}</lastmod>\n` : '') +
        `    <changefreq>weekly</changefreq>\n` +
        `    <priority>0.8</priority>\n` +
        `  </url>`
    );

    if (post.authorId && !seenAuthors.has(post.authorId)) {
      seenAuthors.add(post.authorId);
      const authorLoc = `${siteUrl}/author/${encodeURIComponent(post.authorId)}`;
      urls.push(
        `  <url>\n` +
          `    <loc>${escapeXml(authorLoc)}</loc>\n` +
          `    <changefreq>weekly</changefreq>\n` +
          `    <priority>0.5</priority>\n` +
          `  </url>`
      );
    }
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urls.join('\n')}\n` +
    `</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}
