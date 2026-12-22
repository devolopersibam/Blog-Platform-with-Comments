const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'my-blogs-d1903';
const SITE_URL = 'https://bj0urnal.vercel.app';
const FALLBACK_IMAGE = `${SITE_URL}/og-cover.png`;

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const resolveOgImage = (rawUrl?: string): string => {
  if (!rawUrl) return FALLBACK_IMAGE;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('data:')) return FALLBACK_IMAGE;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('/')) return `${SITE_URL}${trimmed}`;
  return FALLBACK_IMAGE;
};

interface FirestoreStringField {
  stringValue?: string;
}

interface FirestoreBoolField {
  booleanValue?: boolean;
}

interface FirestorePostFields {
  title?: FirestoreStringField;
  excerpt?: FirestoreStringField;
  cover_image?: FirestoreStringField;
  slug?: FirestoreStringField;
  published?: FirestoreBoolField;
  visibility?: FirestoreStringField;
}

async function fetchPublishedPost(slugOrId: string): Promise<{
  title: string;
  excerpt: string;
  coverImage: string;
  slug: string;
} | null> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    PROJECT_ID
  )}/databases/(default)/documents`;

  // 1. Query by slug where published == true
  try {
    const queryRes = await fetch(`${baseUrl}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'posts' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slugOrId },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'published' },
                    op: 'EQUAL',
                    value: { booleanValue: true },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
    });

    if (queryRes.ok) {
      const rows = (await queryRes.json()) as Array<{ document?: { fields?: FirestorePostFields } }>;
      const fields = rows.find((r) => r.document?.fields)?.document?.fields;
      if (fields && fields.published?.booleanValue === true && fields.visibility?.stringValue !== 'private') {
        return {
          title: fields.title?.stringValue || 'Journal Article',
          excerpt:
            fields.excerpt?.stringValue ||
            'Read this essay on Journal — independent writing & engineering discussions.',
          coverImage: resolveOgImage(fields.cover_image?.stringValue),
          slug: fields.slug?.stringValue || slugOrId,
        };
      }
    }
  } catch {
    // Fall through to direct ID lookup
  }

  // 2. Fallback: lookup by document ID (only return if published == true)
  try {
    const docRes = await fetch(`${baseUrl}/posts/${encodeURIComponent(slugOrId)}`);
    if (docRes.ok) {
      const docJson = (await docRes.json()) as { fields?: FirestorePostFields };
      const fields = docJson.fields;
      if (fields && fields.published?.booleanValue === true && fields.visibility?.stringValue !== 'private') {
        return {
          title: fields.title?.stringValue || 'Journal Article',
          excerpt:
            fields.excerpt?.stringValue ||
            'Read this essay on Journal — independent writing & engineering discussions.',
          coverImage: resolveOgImage(fields.cover_image?.stringValue),
          slug: fields.slug?.stringValue || slugOrId,
        };
      }
    }
  } catch {
    // Ignore and return fallback
  }

  return null;
}

export default async function handler(req: any, res: any) {
  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof rawSlug === 'string' ? rawSlug.trim() : '';

  const post = slug ? await fetchPublishedPost(slug) : null;

  const title = post ? `${post.title} — Journal` : 'Journal — Modern Blog Platform with Comments';
  const description = post
    ? post.excerpt
    : 'Thoughtful perspectives on design, technology & software.';
  const image = post ? post.coverImage : FALLBACK_IMAGE;
  const pageUrl = slug ? `${SITE_URL}/post/${encodeURIComponent(post?.slug || slug)}` : SITE_URL;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="${post ? 'article' : 'website'}" />
    <meta property="og:site_name" content="Journal" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
    <meta http-equiv="refresh" content="0;url=${escapeHtml(pageUrl)}" />
  </head>
  <body>
    <p>Opening <a href="${escapeHtml(pageUrl)}">${escapeHtml(title)}</a>...</p>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
}
