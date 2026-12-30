// Optional Phone <-> PC Cloud Sync via private GitHub Gist (zero backend server!)
// Credentials are stored ONLY in the user's browser localStorage — NEVER in source code.

const SYNC_CFG_KEY = 'ielts_coach_40_sync_cfg_v1';
const GIST_FILENAME = 'ielts-coach-40-progress.json';

export function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CFG_KEY);
    return raw ? JSON.parse(raw) : { token: '', gistId: '', lastSyncAt: null, autoSync: false };
  } catch {
    return { token: '', gistId: '', lastSyncAt: null, autoSync: false };
  }
}

export function saveSyncConfig(cfg) {
  localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(cfg));
  return cfg;
}

export function clearSyncConfig() {
  localStorage.removeItem(SYNC_CFG_KEY);
}

export async function createSyncGist(token, state) {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: 'IELTS Coach 40 — Personal Study Progress Sync',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API error (${res.status}). Check token "gist" scope.`);
  }
  const data = await res.json();
  return data.id;
}

export async function pushSyncGist(token, gistId, state) {
  const res = await fetch(`https://api.github.com/gists/${gistId.trim()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Push failed (${res.status}).`);
  }
  return new Date().toISOString();
}

export async function pullSyncGist(token, gistId) {
  const res = await fetch(`https://api.github.com/gists/${gistId.trim()}`, {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Pull failed (${res.status}).`);
  }
  const data = await res.json();
  const file = data.files?.[GIST_FILENAME];
  if (!file || !file.content) {
    throw new Error(`File "${GIST_FILENAME}" not found in that Gist.`);
  }
  return JSON.parse(file.content);
}
