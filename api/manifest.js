import { get } from '@vercel/blob';
import { getAccessSession, readOrder } from './_auth.js';

// REAL PWA Install Gate!
// Unpaid / unauthorized / revoked visitors receive 403 -> Chrome 3-dots "Install app" stays disabled!
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const session = getAccessSession(req);
  if (!session || (session.role !== 'admin' && session.role !== 'paid')) {
    return res.status(403).json({ error: 'Install locked — verified access required.' });
  }

  if (session.role === 'paid' && session.orderId) {
    const order = await readOrder(get, session.orderId);
    if (!order || order.status !== 'approved') {
      return res.status(403).json({ error: 'License inactive or revoked.' });
    }
  }

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  return res.status(200).json({
    name: 'IELTS Personal AI — Custom Study Plan',
    short_name: 'IELTS AI',
    description: 'Your unlocked single-device IELTS Coach & Strict Examiner app.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0f172a',
    theme_color: '#0ea5e9',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  });
}
