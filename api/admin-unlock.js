import {
  readJsonBody, safeEqual, signToken, makeCookie, appendSetCookie, ACCESS_COOKIE,
} from './_auth.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secretSlug = process.env.ADMIN_UNLOCK_SLUG;
  if (!secretSlug) {
    return res.status(500).json({ error: 'Admin slug not configured.' });
  }

  let candidate = '';
  if (req.method === 'GET') {
    candidate = String(req.query?.slug || '').trim().replace(/^\/+|\/+$/g, '');
  } else {
    const body = await readJsonBody(req).catch(() => ({}));
    candidate = String(body.slug || '').trim().replace(/^\/+|\/+$/g, '');
  }

  if (!candidate || !safeEqual(candidate.toLowerCase(), secretSlug.toLowerCase())) {
    return res.status(403).json({ unlocked: false, error: 'Forbidden' });
  }

  const token = signToken({
    role: 'admin',
    exp: Date.now() + 1000 * 60 * 60 * 24 * 365,
  });
  appendSetCookie(res, makeCookie(ACCESS_COOKIE, token, 60 * 60 * 24 * 365));

  return res.status(200).json({
    unlocked: true,
    status: 'admin',
    role: 'admin',
    installAllowed: true,
  });
}
