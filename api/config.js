export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    priceDa: Number(process.env.APP_PRICE_DA || 1800),
    rip: process.env.BARIDIMOB_RIP || '',
    holder: process.env.BARIDIMOB_HOLDER || 'M. BAROUR AYOUB',
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_ADMIN_CHAT_ID),
  });
}
