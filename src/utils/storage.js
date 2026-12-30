// Multi-Profile Local Storage Manager for IELTS Personal AI
// Each user profile has its OWN onboarding data, custom generated plan, scores, essays, and error log!

const STORE_KEY = 'ielts_personal_ai_store_v1';

export function createEmptyProfileState(overrides = {}) {
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 45);
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    profile: {
      id: `u-${Date.now()}`,
      name: '',
      onboardingComplete: false,
      goalReason: 'University', // University | Immigration | Work | Self
      module: 'Academic', // Academic | General
      targetBand: 6.5,
      currentBand: 4.5,
      targetDate: defaultDate.toISOString().slice(0, 10),
      dailyMinutes: 120,
      restDay: 'fri', // sun|mon|tue|wed|thu|fri|sat|none
      weakSkills: ['Writing', 'Reading'],
      weakAreas: ['grammar', 'vocab', 'r-tfng', 'w-task2'],
      resources: 'cambridge', // cambridge | videos | builtin
      skillBands: { Listening: 4.5, Reading: 4.5, Writing: 4.0, Speaking: 4.5 },
      mode: 'normal', // normal | maintenance
      currentDay: 1,
      theme: 'dark',
      bilingual: true,
      dailyMinutesLogged: {},
      ...overrides,
    },
    generatedPlan: null,
    completedDays: {},
    dayTasksDone: {},
    masteredStrategies: {},
    grammarScores: {},
    vocabLearned: {},
    spellingMastered: {},
    listeningAttempts: [],
    readingAttempts: [],
    writingSubmissions: [],
    speakingSessions: [],
    cambridgeTracker: {},
    errorLog: [],
    streak: { count: 0, lastDate: null },
  };
}

export const DEFAULT_STATE = createEmptyProfileState();

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = createEmptyProfileState();
      return { activeId: initial.profile.id, profiles: { [initial.profile.id]: initial } };
    }
    const parsed = JSON.parse(raw);
    if (!parsed.profiles || !Object.keys(parsed.profiles).length) {
      const initial = createEmptyProfileState();
      return { activeId: initial.profile.id, profiles: { [initial.profile.id]: initial } };
    }
    return parsed;
  } catch {
    const initial = createEmptyProfileState();
    return { activeId: initial.profile.id, profiles: { [initial.profile.id]: initial } };
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {}
  return store;
}

export function loadState() {
  const store = loadStore();
  return store.profiles[store.activeId] || Object.values(store.profiles)[0];
}

export function saveState(state) {
  const store = loadStore();
  const toSave = { ...state, updatedAt: new Date().toISOString() };
  const id = toSave.profile?.id || store.activeId;
  store.activeId = id;
  store.profiles[id] = toSave;
  saveStore(store);
  return toSave;
}

export function listProfiles() {
  const store = loadStore();
  return Object.values(store.profiles).map((p) => ({
    id: p.profile.id,
    name: p.profile.name || 'Unnamed Learner',
    module: p.profile.module,
    currentBand: p.profile.currentBand,
    targetBand: p.profile.targetBand,
    targetDate: p.profile.targetDate,
    onboardingComplete: p.profile.onboardingComplete,
    active: p.profile.id === store.activeId,
  }));
}

export function switchProfile(profileId) {
  const store = loadStore();
  if (store.profiles[profileId]) {
    store.activeId = profileId;
    saveStore(store);
    return store.profiles[profileId];
  }
  return loadState();
}

export function createNewProfileSlot() {
  const store = loadStore();
  const fresh = createEmptyProfileState();
  store.activeId = fresh.profile.id;
  store.profiles[fresh.profile.id] = fresh;
  saveStore(store);
  return fresh;
}

export function deleteProfileSlot(profileId) {
  const store = loadStore();
  const keys = Object.keys(store.profiles);
  if (keys.length <= 1) {
    const fresh = createEmptyProfileState();
    saveStore({ activeId: fresh.profile.id, profiles: { [fresh.profile.id]: fresh } });
    return fresh;
  }
  delete store.profiles[profileId];
  const nextId = Object.keys(store.profiles)[0];
  store.activeId = nextId;
  saveStore(store);
  return store.profiles[nextId];
}

export function resetAllState() {
  const fresh = createEmptyProfileState();
  saveStore({ activeId: fresh.profile.id, profiles: { [fresh.profile.id]: fresh } });
  return fresh;
}

export function mergeStates(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const localTime = new Date(local.updatedAt || 0).getTime();
  const remoteTime = new Date(remote.updatedAt || 0).getTime();
  const newer = remoteTime >= localTime ? remote : local;
  const older = remoteTime >= localTime ? local : remote;

  const mergeArrById = (a = [], b = []) => {
    const map = new Map();
    [...a, ...b].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values()).sort((x, y) => new Date(y.date || 0) - new Date(x.date || 0));
  };

  return {
    ...older,
    ...newer,
    updatedAt: new Date(Math.max(localTime, remoteTime)).toISOString(),
    profile: { ...older.profile, ...newer.profile },
    completedDays: { ...older.completedDays, ...newer.completedDays },
    dayTasksDone: { ...older.dayTasksDone, ...newer.dayTasksDone },
    masteredStrategies: { ...older.masteredStrategies, ...newer.masteredStrategies },
    vocabLearned: { ...older.vocabLearned, ...newer.vocabLearned },
    spellingMastered: { ...older.spellingMastered, ...newer.spellingMastered },
    grammarScores: { ...older.grammarScores, ...newer.grammarScores },
    cambridgeTracker: { ...older.cambridgeTracker, ...newer.cambridgeTracker },
    listeningAttempts: mergeArrById(older.listeningAttempts, newer.listeningAttempts),
    readingAttempts: mergeArrById(older.readingAttempts, newer.readingAttempts),
    writingSubmissions: mergeArrById(older.writingSubmissions, newer.writingSubmissions),
    speakingSessions: mergeArrById(older.speakingSessions, newer.speakingSessions),
    errorLog: mergeArrById(older.errorLog, newer.errorLog),
  };
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function daysUntil(dateStr) {
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
}
