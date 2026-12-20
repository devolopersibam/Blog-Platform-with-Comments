import crypto from 'node:crypto';

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { uid?: unknown };
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => unknown };
}

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

const ADMIN_EMAIL = 'sibambijali@gmail.com';

const base64Url = (input: Buffer | string): string =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const parseServiceAccount = (raw: string): ServiceAccount => {
  const trimmed = raw.trim();
  const jsonStr = trimmed.startsWith('{')
    ? trimmed
    : Buffer.from(trimmed, 'base64').toString('utf8');
  const parsed = JSON.parse(jsonStr) as Partial<ServiceAccount>;
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON');
  }
  return {
    project_id: parsed.project_id,
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, '\n'),
  };
};

const getGoogleAccessToken = async (sa: ServiceAccount): Promise<string> => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope:
        'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64Url(signer.sign(sa.private_key));
  const assertion = `${unsigned}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    const errBody = await tokenRes.text();
    throw new Error(`Google OAuth token error: ${errBody}`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Missing access_token from Google OAuth');
  }
  return tokenJson.access_token;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawSa) {
    return res.status(200).json({
      authDeleted: false,
      configured: false,
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON is not set in Vercel Environment Variables.',
    });
  }

  const rawAuth = req.headers.authorization;
  const authHeader = typeof rawAuth === 'string' ? rawAuth : '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    return res.status(401).json({ authDeleted: false, error: 'Missing Authorization bearer token' });
  }

  const uid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
  if (!uid || uid.length > 128) {
    return res.status(400).json({ authDeleted: false, error: 'Invalid target uid' });
  }

  try {
    const sa = parseServiceAccount(rawSa);
    const accessToken = await getGoogleAccessToken(sa);

    // 1. Verify caller ID token using Identity Toolkit project endpoint + service account token
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:lookup`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return res.status(401).json({ authDeleted: false, error: 'Invalid or expired ID token' });
    }
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const caller = lookupData.users?.[0];
    if (!caller?.localId || !caller.emailVerified) {
      return res.status(403).json({ authDeleted: false, error: 'Verified admin account required' });
    }

    // 2. Verify caller is admin (primary admin email or Firestore profiles/{uid}.role == 'admin')
    let isCallerAdmin = caller.email?.toLowerCase() === ADMIN_EMAIL;
    if (!isCallerAdmin) {
      const profileRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/databases/(default)/documents/profiles/${encodeURIComponent(caller.localId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (profileRes.ok) {
        const profileDoc = (await profileRes.json()) as {
          fields?: { role?: { stringValue?: string } };
        };
        isCallerAdmin = profileDoc.fields?.role?.stringValue === 'admin';
      }
    }

    if (!isCallerAdmin) {
      return res.status(403).json({ authDeleted: false, error: 'Admin privileges required' });
    }

    if (uid === caller.localId) {
      return res.status(400).json({ authDeleted: false, error: 'Cannot delete your own admin account' });
    }

    // 3. Delete target user from Firebase Authentication
    const deleteRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:delete`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          localId: uid,
          targetProjectId: sa.project_id,
        }),
      }
    );

    if (!deleteRes.ok) {
      const errText = await deleteRes.text();
      return res.status(502).json({ authDeleted: false, error: errText });
    }

    return res.status(200).json({ authDeleted: true });
  } catch (err) {
    return res.status(500).json({
      authDeleted: false,
      error: err instanceof Error ? err.message : 'Server error',
    });
  }
}
