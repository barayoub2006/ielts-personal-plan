const DEVICE_KEY = 'ielts_personal_device_id_v1';

export function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id || id.length < 12) {
      const arr = new Uint8Array(16);
      crypto.getRandomValues(arr);
      id = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `fallback-${Math.random().toString(36).slice(2, 14)}`;
  }
}

export async function fetchPaymentConfig() {
  const res = await fetch('/api/config', { cache: 'no-store' });
  if (!res.ok) return { priceDa: 1800, rip: '00799999004261541849', holder: 'M. BAROUR AYOUB' };
  return res.json();
}

export async function checkLicenseStatus() {
  const deviceId = getOrCreateDeviceId();
  const res = await fetch(`/api/status?deviceId=${encodeURIComponent(deviceId)}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'X-Device-Id': deviceId },
  });
  if (!res.ok) return { unlocked: false, status: 'none', installAllowed: false };
  return res.json();
}

export async function tryAdminUnlock(slug) {
  const res = await fetch('/api/admin-unlock', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug }),
  });
  if (!res.ok) return { unlocked: false };
  return res.json();
}

export async function submitBaridiMobPayment(payload) {
  const deviceId = getOrCreateDeviceId();
  const res = await fetch('/api/submit-payment', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, deviceId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not submit receipt.');
  }
  return data;
}

export async function logoutAccess(clearOrder = false) {
  await fetch(`/api/logout${clearOrder ? '?all=1' : ''}`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});
}

// Dynamically inject PWA manifest & register SW ONLY after server confirms paid/admin unlock!
export function enableProtectedPwa() {
  if (!document.querySelector('link[rel="manifest"]')) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/api/manifest';
    document.head.appendChild(link);
  }
  if (!document.querySelector('link[rel="apple-touch-icon"]')) {
    const apple = document.createElement('link');
    apple.rel = 'apple-touch-icon';
    apple.href = '/icon.svg';
    document.head.appendChild(apple);
  }
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

export function disableProtectedPwa() {
  const link = document.querySelector('link[rel="manifest"]');
  if (link) link.remove();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister().catch(() => {}));
    }).catch(() => {});
  }
}
