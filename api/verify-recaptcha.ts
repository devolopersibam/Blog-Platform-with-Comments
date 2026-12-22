interface ApiRequest {
  method?: string;
  body?: { token?: unknown; action?: unknown };
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => unknown };
}

const MIN_SCORE = 0.5;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ verified: false, error: 'Method not allowed' });
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    return res.status(200).json({ verified: true, configured: false });
  }

  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const expectedAction = typeof req.body?.action === 'string' ? req.body.action.trim() : '';

  if (!token || token.length > 4096) {
    return res.status(400).json({ verified: false, error: 'Invalid reCAPTCHA token' });
  }
  if (expectedAction && (expectedAction.length > 64 || !/^[a-zA-Z0-9_/-]+$/.test(expectedAction))) {
    return res.status(400).json({ verified: false, error: 'Invalid reCAPTCHA action' });
  }

  try {
    const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: token,
      }),
    });

    if (!verifyRes.ok) {
      return res.status(502).json({ verified: false, error: 'reCAPTCHA verification unavailable' });
    }

    const result = (await verifyRes.json()) as {
      success?: boolean;
      score?: number;
      action?: string;
      'error-codes'?: string[];
    };

    if (!result.success) {
      return res.status(403).json({
        verified: false,
        error: 'reCAPTCHA verification failed. Please refresh and try again.',
      });
    }

    if (expectedAction && result.action && result.action !== expectedAction) {
      return res.status(403).json({
        verified: false,
        error: 'reCAPTCHA action mismatch.',
      });
    }

    if (typeof result.score === 'number' && result.score < MIN_SCORE) {
      return res.status(403).json({
        verified: false,
        error: 'Automated activity detected. Please try again.',
      });
    }

    return res.status(200).json({
      verified: true,
      configured: true,
      score: result.score,
    });
  } catch (err) {
    return res.status(500).json({
      verified: false,
      error: err instanceof Error ? err.message : 'reCAPTCHA verification error',
    });
  }
}
