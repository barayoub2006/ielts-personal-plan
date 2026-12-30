import { put, get } from '@vercel/blob';
import { readJsonBody, safeEqual, readOrder } from './_auth.js';

async function tgCall(method, body) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => ({}));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method not allowed');
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const gotSecret = req.headers['x-telegram-bot-api-secret-token'];
  if (!expectedSecret || !safeEqual(gotSecret, expectedSecret)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized webhook' });
  }

  try {
    const update = await readJsonBody(req);
    const adminId = Number(process.env.TELEGRAM_ADMIN_CHAT_ID);

    if (update.callback_query) {
      const cq = update.callback_query;
      if (Number(cq.from?.id) !== adminId) {
        await tgCall('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: '⛔ Unauthorized admin action.',
          show_alert: true,
        });
        return res.status(200).json({ ok: true });
      }

      const [action, orderId] = String(cq.data || '').split(':');
      if (!orderId || !['approve', 'reject', 'resetdev'].includes(action)) {
        await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Unknown action.' });
        return res.status(200).json({ ok: true });
      }

      const existing = await readOrder(get, orderId);
      if (!existing) {
        await tgCall('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: `Order ${orderId} not found.`,
          show_alert: true,
        });
        return res.status(200).json({ ok: true });
      }

      if (action === 'resetdev') {
        const updated = { ...existing, boundDeviceId: null, boundHash: null, updatedAt: new Date().toISOString() };
        await put(`orders/${orderId}.json`, JSON.stringify(updated), {
          access: 'private',
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: 'application/json',
        });
        await tgCall('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: `🔄 Device reset for ${orderId}. Next device to open binds it.`,
          show_alert: true,
        });
        return res.status(200).json({ ok: true });
      }

      const newStatus = action === 'approve' ? 'approved' : 'rejected';
      const updated = {
        ...existing,
        status: newStatus,
        decidedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await put(`orders/${orderId}.json`, JSON.stringify(updated), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });

      const statusBanner =
        newStatus === 'approved'
          ? `\n\n✅ <b>CONFIRMED & LOCKED TO 1 DEVICE</b>\nUser notified & can now install the app.`
          : `\n\n❌ <b>REJECTED</b>\nUser notified to retry with a valid receipt.`;

      const baseCaption = (cq.message?.caption || `Order ${orderId}`).split('\n\n✅')[0].split('\n\n❌')[0];

      await tgCall('editMessageCaption', {
        chat_id: cq.message.chat.id,
        message_id: cq.message.message_id,
        caption: `${baseCaption}${statusBanner}`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              newStatus === 'approved'
                ? { text: '↩️ Revoke / Reject', callback_data: `reject:${orderId}` }
                : { text: '✅ Confirm & Unlock', callback_data: `approve:${orderId}` },
              { text: '🔄 Reset Device', callback_data: `resetdev:${orderId}` },
            ],
          ],
        },
      });

      await tgCall('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: newStatus === 'approved' ? `✅ Confirmed ${orderId}!` : `❌ Rejected ${orderId}!`,
      });
      return res.status(200).json({ ok: true });
    }

    if (update.message && Number(update.message.from?.id) === adminId) {
      const txt = String(update.message.text || '').trim();
      if (txt === '/start') {
        await tgCall('sendMessage', {
          chat_id: adminId,
          text: '✅ IELTS Personal AI Payment Bot is active!\n\nEvery BaridiMob receipt (1800 DA) arrives here with:\n• Confirm (single-device locked!)\n• Reject\n• Reset Device (if a buyer changes phones).',
        });
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('telegram-webhook error:', err);
    return res.status(200).json({ ok: true });
  }
}
