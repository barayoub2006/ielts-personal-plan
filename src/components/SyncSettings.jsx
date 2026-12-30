import React, { useState } from 'react';
import {
  Cloud, Download, Upload, RefreshCw, Smartphone, Trash2, CheckCircle2,
  AlertTriangle, Moon, Sun, Users, UserPlus, SlidersHorizontal
} from 'lucide-react';
import {
  loadSyncConfig, saveSyncConfig, clearSyncConfig, createSyncGist, pushSyncGist, pullSyncGist
} from '../utils/sync.js';
import {
  mergeStates, resetAllState, listProfiles, switchProfile, createNewProfileSlot, deleteProfileSlot
} from '../utils/storage.js';

export default function SyncSettings({ state, setStateDirect, updateState, onEditPlan, onSyncStatus }) {
  const [cfg, setCfg] = useState(() => loadSyncConfig());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [profiles, setProfiles] = useState(() => listProfiles());

  const refreshProfiles = () => setProfiles(listProfiles());

  const saveCfgLocal = (next) => {
    setCfg(next);
    saveSyncConfig(next);
  };

  const handleSwitch = (id) => {
    const loaded = switchProfile(id);
    setStateDirect(loaded);
    refreshProfiles();
    setMsg({ ok: true, text: `Switched profile to "${loaded.profile.name || 'Unnamed Learner'}".` });
  };

  const handleAddUser = () => {
    const fresh = createNewProfileSlot();
    setStateDirect(fresh);
    refreshProfiles();
  };

  const handleDeleteUser = (id) => {
    if (!confirm('Delete this user profile and its local progress?')) return;
    const next = deleteProfileSlot(id);
    setStateDirect(next);
    refreshProfiles();
  };

  const handleCreateGist = async () => {
    if (!cfg.token.trim()) return setMsg({ ok: false, text: 'Enter your GitHub Personal Access Token (gist scope) first.' });
    setBusy(true);
    setMsg(null);
    try {
      const id = await createSyncGist(cfg.token, state);
      saveCfgLocal({ ...cfg, gistId: id, lastSyncAt: new Date().toISOString(), autoSync: true });
      onSyncStatus?.('Cloud Synced ✓');
      setMsg({ ok: true, text: `Created private sync Gist! Copy this Gist ID to your phone: ${id}` });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (!cfg.token.trim() || !cfg.gistId.trim()) return setMsg({ ok: false, text: 'Token and Gist ID are both required.' });
    setBusy(true);
    setMsg(null);
    try {
      const remote = await pullSyncGist(cfg.token, cfg.gistId);
      const merged = mergeStates(state, remote);
      setStateDirect(merged);
      const ts = await pushSyncGist(cfg.token, cfg.gistId, merged);
      saveCfgLocal({ ...cfg, lastSyncAt: ts });
      onSyncStatus?.('Cloud Synced ✓');
      setMsg({ ok: true, text: `Synced successfully (${new Date(ts).toLocaleTimeString()}).` });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ielts-personal-${(state.profile.name || 'user').toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const merged = mergeStates(state, parsed);
        setStateDirect(merged);
        refreshProfiles();
        setMsg({ ok: true, text: 'Backup imported and merged!' });
      } catch {
        setMsg({ ok: false, text: 'Invalid JSON backup file.' });
      }
    };
    reader.readAsText(file);
  };

  const disconnect = () => {
    clearSyncConfig();
    setCfg({ token: '', gistId: '', lastSyncAt: null, autoSync: false });
    onSyncStatus?.('Local Save Active');
  };

  const hardReset = () => {
    if (!confirm('Reset ALL local profiles and restart onboarding?')) return;
    const fresh = resetAllState();
    setStateDirect(fresh);
    refreshProfiles();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Profiles, Plan Setup & Sync</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every person gets their own custom plan, exam date, target band, and progress!
        </p>
      </div>

      {/* Multi-User Profiles */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-extrabold">
            <Users className="h-5 w-5 text-sky-500" /> User Profiles ({profiles.length})
          </div>
          <div className="flex gap-2">
            <button onClick={onEditPlan} className="btn-secondary text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Edit Current Plan
            </button>
            <button onClick={handleAddUser} className="btn-primary bg-sky-600 text-xs hover:bg-sky-700">
              <UserPlus className="h-3.5 w-3.5" /> New User / Plan
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {profiles.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-2xl border p-3.5 ${
                p.active
                  ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <button onClick={() => handleSwitch(p.id)} className="flex-1 text-left">
                <div className="text-sm font-extrabold">
                  {p.name} {p.active && <span className="badge ml-1 bg-sky-600 text-white">Active</span>}
                </div>
                <div className="text-xs text-slate-500">
                  {p.module} · {p.currentBand} → {p.targetBand} · Exam: {p.targetDate}
                </div>
              </button>
              {profiles.length > 1 && (
                <button onClick={() => handleDeleteUser(p.id)} className="ml-2 text-slate-400 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Cloud Sync */}
      <div className="card space-y-4 p-5">
        <div className="flex items-center gap-2 text-base font-extrabold">
          <Cloud className="h-5 w-5 text-sky-500" /> GitHub Gist Cloud Sync (Phone ↔ PC)
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold">GitHub Token (gist scope)</label>
            <input
              type="password"
              value={cfg.token}
              onChange={(e) => saveCfgLocal({ ...cfg, token: e.target.value })}
              placeholder="ghp_xxxxxxxxxxxx"
              className="input-field font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Sync Gist ID (same on Phone & PC)</label>
            <input
              type="text"
              value={cfg.gistId}
              onChange={(e) => saveCfgLocal({ ...cfg, gistId: e.target.value })}
              placeholder="Leave empty to create new"
              className="input-field font-mono"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={!!cfg.autoSync}
            onChange={(e) => saveCfgLocal({ ...cfg, autoSync: e.target.checked })}
          />
          Auto-sync when opening the app
        </label>

        <div className="flex flex-wrap gap-2">
          {!cfg.gistId && (
            <button onClick={handleCreateGist} disabled={busy} className="btn-primary text-xs">
              <Cloud className="h-4 w-4" /> Create New Sync Gist
            </button>
          )}
          <button onClick={handleSyncNow} disabled={busy || !cfg.gistId} className="btn-primary text-xs">
            <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} /> Sync Now
          </button>
          {cfg.token && <button onClick={disconnect} className="btn-secondary text-xs">Disconnect</button>}
        </div>

        {msg && (
          <div className={`flex items-start gap-2 rounded-xl p-3 text-xs ${msg.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200' : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200'}`}>
            {msg.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="break-all">{msg.text}</span>
          </div>
        )}
      </div>

      {/* Backup & Preferences */}
      <div className="card space-y-4 p-5">
        <div className="text-base font-bold">Backup & Preferences</div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportJson} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Export (.json)
          </button>
          <label className="btn-secondary cursor-pointer text-xs">
            <Upload className="h-4 w-4" /> Import (.json)
            <input type="file" accept="application/json" onChange={importJson} className="hidden" />
          </label>
          <button
            onClick={() => updateState((s) => ({ ...s, profile: { ...s.profile, theme: s.profile.theme === 'dark' ? 'light' : 'dark' } }))}
            className="btn-secondary text-xs"
          >
            {state.profile.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {state.profile.theme === 'dark' ? 'Dark' : 'Light'}
          </button>
          <button
            onClick={() => updateState((s) => ({ ...s, profile: { ...s.profile, bilingual: !s.profile.bilingual } }))}
            className="btn-secondary text-xs"
          >
            Arabic Notes: {state.profile.bilingual ? 'ON' : 'OFF'}
          </button>
          <button onClick={hardReset} className="btn-danger text-xs">
            <Trash2 className="h-4 w-4" /> Reset All
          </button>
        </div>
      </div>

      <div className="card space-y-2 p-5">
        <div className="flex items-center gap-2 text-base font-bold">
          <Smartphone className="h-5 w-5 text-emerald-500" /> Install on Phone
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          <strong>Android (Chrome):</strong> ⋮ → Add to Home screen · <strong>iPhone (Safari):</strong> Share (↑) → Add to Home Screen.
        </p>
      </div>
    </div>
  );
}
