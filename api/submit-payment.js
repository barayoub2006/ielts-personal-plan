import crypto from 'node:crypto';
import { put } from '@vercel/blob';
import {
  readJsonBody, signToken, makeCookie, appendSetCookie, ORDER_COOKIE,
} from './_auth.js';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);
const MAX_BYTES = 4 * 1024 * 1024;

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function deviceHash(req, deviceId) {
  const ua = String(req.headers?.['user-agent'] || '').slice(0, 180);
  return crypto.createHash('sha256').update(`${deviceId}|${ua}`).digest('hex').slice(0, 32);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
    if (!botToken || !adminChatId) {
      return res.status(500).json({ error: 'Payment bot is not configured on server.' });
    }

    const body = await readJsonBody(req);
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const contact = String(body.contact || '').trim().slice(0, 80);
    const note = String(body.note || '').trim().slice(0, 300);
    const deviceId = String(body.deviceId || '').trim().slice(0, 100);
    const receiptBase64 = String(body.receiptBase64 || '');
    const receiptMime = String(body.receiptMime || 'image/jpeg').toLowerCase();
    const receiptName = String(body.receiptName || 'receipt.jpg').slice(0, 80);

    if (!name || !phone || !receiptBase64) {
      return res.status(400).json({ error: 'Please provide your name, phone number, and payment receipt image/PDF.' });
    }
    if (!deviceId || deviceId.length < 8) {
      return res.status(400).json({ error: 'Device fingerprint missing. Reload the page and try again.' });
    }
    if (!ALLOWED_MIMES.has(receiptMime)) {
      return res.status(400).json({ error: 'Unsupported file type. Upload JPG, PNG, WebP, or PDF.' });
    }

    const cleanB64 = receiptBase64.replace(/^data:[^;]+;base64,/, '');
    const fileBuffer = Buffer.from(cleanB64, 'base64');
    if (fileBuffer.length === 0 || fileBuffer.length > MAX_BYTES) {
      return res.status(400).json({ error: 'Receipt file must be under 4 MB.' });
    }

    const orderId = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const priceDa = Number(process.env.APP_PRICE_DA || 1800);
    const now = new Date().toISOString();
    const boundHash = deviceHash(req, deviceId);

    const orderRecord = {
      orderId,
      status: 'pending',
      amountDa: priceDa,
      name,
      phone,
      contact,
      note,
      receiptName,
      receiptMime,
      boundDeviceId: deviceId,
      boundHash,
      boundUserAgent: String(req.headers?.['user-agent'] || '').slice(0, 140),
      sharingAlerts: 0,
      createdAt: now,
      updatedAt: now,
    };

    await put(`orders/${orderId}.json`, JSON.stringify(orderRecord), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    const caption = [
      `💰 <b>NEW BARIDIMOB PAYMENT (${priceDa} DA)</b>`,
      `🆔 Order: <code>${orderId}</code>`,
      `👤 Name: <b>${escapeHtml(name)}</b>`,
      `📞 Phone: <code>${escapeHtml(phone)}</code>`,
      contact ? `💬 Contact: ${escapeHtml(contact)}` : null,
      note ? `📝 Note: ${escapeHtml(note)}` : null,
      `📱 Device Locked: <code>${deviceId.slice(0, 12)}…</code>`,
      `🕒 Time: ${now.replace('T', ' ').slice(0, 19)} UTC`,
    ]
      .filter(Boolean)
      .join('\n');

    const replyMarkup = JSON.stringify({
      inline_keyboard: [
        [
          { text: `✅ Confirm (${priceDa} DA)`, callback_data: `approve:${orderId}` },
          { text: '❌ Reject', callback_data: `reject:${orderId}` },
        ],
      ],
    });

    const form = new FormData();
    form.append('chat_id', adminChatId);
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
    form.append('reply_markup', replyMarkup);

    const isPdf = receiptMime === 'application/pdf';
    const endpoint = isPdf ? 'sendDocument' : 'sendPhoto';
    const fieldName = isPdf ? 'document' : 'photo';
    const safeExt = isPdf ? 'pdf' : receiptMime.includes('png') ? 'png' : receiptMime.includes('webp') ? 'webp' : 'jpg';
    form.append(fieldName, new Blob([fileBuffer], { type: receiptMime }), `${orderId}.${safeExt}`);

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/${endpoint}`, {
      method: 'POST',
      body: form,
    });
    const tgData = await tgRes.json();
    if (!tgRes.ok || !tgData.ok) {
      console.error('Telegram send failed:', tgData);
      return res.status(502).json({ error: 'Could not send receipt to Telegram admin. Try a smaller image.' });
    }

    const orderToken = signToken({ orderId, deviceId, exp: Date.now() + 1000 * 60 * 60 * 24 * 365 });
    appendSetCookie(res, makeCookie(ORDER_COOKIE, orderToken, 60 * 60 * 24 * 365));

    return res.status(200).json({ ok: true, orderId, status: 'pending' });
  } catch (err) {
    console.error('submit-payment error:', err);
    return res.status(500).json({ error: 'Server error while submitting payment.' });
  }
}
