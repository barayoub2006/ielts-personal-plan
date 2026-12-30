import { clearCookie, appendSetCookie, ACCESS_COOKIE, ORDER_COOKIE } from './_auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  appendSetCookie(res, clearCookie(ACCESS_COOKIE));
  if (req.query?.all === '1') {
    appendSetCookie(res, clearCookie(ORDER_COOKIE));
  }
  return res.status(200).json({ ok: true });
}
