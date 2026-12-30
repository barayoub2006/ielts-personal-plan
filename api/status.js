import crypto from 'node:crypto';
import { get, put } from '@vercel/blob';
import {
  getAccessSession, getOrderSession, signToken, makeCookie, appendSetCookie,
  clearCookie, readOrder, ACCESS_COOKIE, safeEqual,
} from './_auth.js';

function deviceHash(req, deviceId) {
  const ua = String(req.headers?.['user-agent'] || '').slice(0, 180);
  return crypto.createHash('sha256').update(`${deviceId}|${ua}`).digest('hex').slice(0, 32);
}

async function alertAdminSharing(order, req) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!botToken || !adminChatId) return;
  try {
    const ua = String(req.headers?.['user-agent'] || 'unknown').slice(0, 100);
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: adminChatId,
        parse_mode: 'HTML',
        text: `🚨 <b>ANTI-SHARING BLOCK!</b>\nOrder: <code>${order.orderId}</code> (${order.name})\nSomeone tried opening this license on a <b>different device</b>!\nBlocked device: <code>${ua}</code>`,
      }),
    });
  } catch {}
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const reqDeviceId = String(req.headers?.['x-device-id'] || req.query?.deviceId || '').trim();

  try {
    // 1. Admin bypass (allowed on Ayoub's PC & Phone!)
    const access = getAccessSession(req);
    if (access && access.role === 'admin') {
      return res.status(200).json({
        unlocked: true,
        status: 'admin',
        role: 'admin',
        installAllowed: true,
        priceDa: Number(process.env.APP_PRICE_DA || 1800),
      });
    }

    // 2. Paid user session — STRICT single-device binding check!
    if (access && access.role === 'paid' && access.orderId) {
      const order = await readOrder(get, access.orderId);
      if (!order || order.status === 'rejected') {
        appendSetCookie(res, clearCookie(ACCESS_COOKIE));
        return res.status(200).json({
          unlocked: false,
          status: order?.status || 'revoked',
          role: 'guest',
          installAllowed: false,
          orderId: access.orderId,
        });
      }

      // If admin pressed "Reset Device", allow current device to re-bind once
      if (!order.boundDeviceId && reqDeviceId.length >= 8) {
        order.boundDeviceId = reqDeviceId;
        order.boundHash = deviceHash(req, reqDeviceId);
        await put(`orders/${order.orderId}.json`, JSON.stringify(order), {
          access: 'private',
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: 'application/json',
        });
      } else if (
        order.boundDeviceId &&
        (!reqDeviceId || !safeEqual(reqDeviceId, order.boundDeviceId))
      ) {
        appendSetCookie(res, clearCookie(ACCESS_COOKIE));
        await alertAdminSharing(order, req);
        return res.status(200).json({
          unlocked: false,
          status: 'shared_blocked',
          role: 'guest',
          installAllowed: false,
          message: 'This license is locked to another device. Sharing is disabled — please unlock your own copy.',
        });
      }

      return res.status(200).json({
        unlocked: true,
        status: 'approved',
        role: 'paid',
        installAllowed: true,
        orderId: access.orderId,
        name: order.name,
      });
    }

    // 3. Pending / newly approved order cookie
    const orderSess = getOrderSession(req);
    if (orderSess && orderSess.orderId) {
      const order = await readOrder(get, orderSess.orderId);
      if (!order) {
        return res.status(200).json({ unlocked: false, status: 'none', role: 'guest', installAllowed: false });
      }
      if (order.status === 'approved') {
        // Check single-device lock before granting access!
        if (order.boundDeviceId && (!reqDeviceId || !safeEqual(reqDeviceId, order.boundDeviceId))) {
          await alertAdminSharing(order, req);
          return res.status(200).json({
            unlocked: false,
            status: 'shared_blocked',
            role: 'guest',
            installAllowed: false,
            message: 'This paid license is bound to the original device only.',
          });
        }
        if (!order.boundDeviceId && reqDeviceId.length >= 8) {
          order.boundDeviceId = reqDeviceId;
          order.boundHash = deviceHash(req, reqDeviceId);
          await put(`orders/${order.orderId}.json`, JSON.stringify(order), {
            access: 'private',
            addRandomSuffix: false,
            allowOverwrite: true,
            contentType: 'application/json',
          });
        }

        const token = signToken({
          role: 'paid',
          orderId: order.orderId,
          deviceId: order.boundDeviceId || reqDeviceId,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 365,
        });
        appendSetCookie(res, makeCookie(ACCESS_COOKIE, token, 60 * 60 * 24 * 365));
        return res.status(200).json({
          unlocked: true,
          status: 'approved',
          role: 'paid',
          installAllowed: true,
          orderId: order.orderId,
          name: order.name,
        });
      }
      return res.status(200).json({
        unlocked: false,
        status: order.status,
        role: 'guest',
        installAllowed: false,
        orderId: order.orderId,
        name: order.name,
      });
    }

    return res.status(200).json({
      unlocked: false,
      status: 'none',
      role: 'guest',
      installAllowed: false,
    });
  } catch (err) {
    console.error('status error:', err);
    return res.status(200).json({
      unlocked: false,
      status: 'none',
      role: 'guest',
      installAllowed: false,
    });
  }
}
