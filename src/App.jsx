import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard, CalendarDays, GraduationCap, Compass, Headphones,
  BookOpen, PenTool, Mic, BarChart3, Settings, Moon, Sun, Menu, X,
  SlidersHorizontal, Download, ShieldCheck, LogOut, CheckCircle2
} from 'lucide-react';
import PaywallGate from './components/PaywallGate.jsx';
import OnboardingWizard from './components/OnboardingWizard.jsx';
import Dashboard from './components/Dashboard.jsx';
import StudyPlanView from './components/StudyPlanView.jsx';
import FoundationLab from './components/FoundationLab.jsx';
import StrategyGuide from './components/StrategyGuide.jsx';
import ListeningLab from './components/ListeningLab.jsx';
import ReadingLab from './components/ReadingLab.jsx';
import WritingLab from './components/WritingLab.jsx';
import SpeakingStudio from './components/SpeakingStudio.jsx';
import CambridgeTracker from './components/CambridgeTracker.jsx';
import SyncSettings from './components/SyncSettings.jsx';
import { loadState, saveState, mergeStates } from './utils/storage.js';
import { loadSyncConfig, pullSyncGist, pushSyncGist, saveSyncConfig } from './utils/sync.js';
import {
  checkLicenseStatus,
  tryAdminUnlock,
  enableProtectedPwa,
  disableProtectedPwa,
  logoutAccess,
} from './utils/license.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
  { id: 'plan', label: 'My Plan', icon: CalendarDays },
  { id: 'foundation', label: 'English Lab', icon: GraduationCap },
  { id: 'strategy', label: '42 Types', icon: Compass },
  { id: 'listening', label: 'Listening', icon: Headphones },
  { id: 'reading', label: 'Reading', icon: BookOpen },
  { id: 'writing', label: 'Writing', icon: PenTool },
  { id: 'speaking', label: 'Speaking', icon: Mic },
  { id: 'tracker', label: 'Cam 15–20', icon: BarChart3 },
  { id: 'settings', label: 'Profiles & Sync', icon: Settings },
];

const MOBILE_PRIMARY = ['dashboard', 'plan', 'foundation', 'writing', 'speaking'];

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [license, setLicense] = useState({ loading: true, unlocked: false, status: 'none', role: 'guest', installAllowed: false });
  const [checkingLicense, setCheckingLicense] = useState(false);
  const [justApprovedToast, setJustApprovedToast] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  const [editingPlan, setEditingPlan] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Local Save Active');

  // Capture browser install prompt ONLY when unlocked!
  useEffect(() => {
    const handler = (e) => {
      if (!license.unlocked || !license.installAllowed) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [license.unlocked, license.installAllowed]);

  const refreshLicense = useCallback(async (prevStatus = null) => {
    setCheckingLicense(true);
    try {
      const data = await checkLicenseStatus();
      setLicense({ loading: false, ...data });
      if (data.unlocked && data.installAllowed) {
        enableProtectedPwa();
        if (prevStatus === 'pending') {
          setJustApprovedToast(true);
          setTimeout(() => setJustApprovedToast(false), 12000);
        }
      } else {
        disableProtectedPwa();
        setDeferredPrompt(null);
      }
      return data;
    } catch {
      disableProtectedPwa();
      setLicense({ loading: false, unlocked: false, status: 'none', role: 'guest', installAllowed: false });
      return null;
    } finally {
      setCheckingLicense(false);
    }
  }, []);

  // On startup: detect secret admin slug path (e.g. /<secret>) server-side, then verify license!
  useEffect(() => {
    let active = true;
    (async () => {
      const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '');
      if (pathSlug && !pathSlug.includes('/') && !pathSlug.includes('.')) {
        const res = await tryAdminUnlock(pathSlug).catch(() => ({ unlocked: false }));
        if (res.unlocked) {
          window.history.replaceState({}, '', '/');
        }
      }
      if (active) await refreshLicense();
    })();
    return () => { active = false; };
  }, [refreshLicense]);

  // Auto-poll server every 10s while payment order is pending!
  useEffect(() => {
    if (license.status !== 'pending') return;
    const id = setInterval(() => {
      refreshLicense('pending');
    }, 10000);
    return () => clearInterval(id);
  }, [license.status, refreshLicense]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.profile.theme]);

  useEffect(() => {
    if (!license.unlocked) return;
    const cfg = loadSyncConfig();
    if (cfg.autoSync && cfg.token && cfg.gistId) {
      setSyncStatus('Syncing...');
      pullSyncGist(cfg.token, cfg.gistId)
        .then((remote) => {
          setState((prev) => {
            const merged = mergeStates(prev, remote);
            const saved = saveState(merged);
            pushSyncGist(cfg.token, cfg.gistId, saved).then((ts) => {
              saveSyncConfig({ ...cfg, lastSyncAt: ts });
            }).catch(() => {});
            return saved;
          });
          setSyncStatus('Cloud Synced ✓');
        })
        .catch(() => setSyncStatus('Offline (Local Save)'));
    }
  }, [license.unlocked]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
    } else {
      setShowInstallHelp(true);
    }
  };

  const handleAdminTestLock = async () => {
    await logoutAccess(false);
    disableProtectedPwa();
    await refreshLicense();
  };

  const updateState = (updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return saveState(next);
    });
  };

  const setStateDirect = (next) => {
    setState(saveState(next));
  };

  const handleOnboardingComplete = (formProfile, generatedPlan) => {
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...formProfile,
        onboardingComplete: true,
        currentDay: 1,
      },
      generatedPlan,
    }));
    setEditingPlan(false);
    setTab('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNav = (id) => {
    setTab(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Loading license gate
  if (license.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-sky-400 border-t-transparent" />
          <div className="text-sm font-semibold text-sky-200">Verifying license…</div>
        </div>
      </div>
    );
  }

  // LOCKED PAYWALL GATE (unpaid / rejected / shared-device blocked!)
  if (!license.unlocked) {
    return (
      <PaywallGate
        license={license}
        onRefreshStatus={() => refreshLicense(license.status)}
        checking={checkingLicense}
      />
    );
  }

  // Show personalized Onboarding Wizard on first open OR when user edits plan!
  if (!state.profile.onboardingComplete || editingPlan) {
    return (
      <OnboardingWizard
        initialProfile={state.profile}
        onComplete={handleOnboardingComplete}
        onCancel={state.profile.onboardingComplete ? () => setEditingPlan(false) : null}
      />
    );
  }

  const renderPage = () => {
    switch (tab) {
      case 'dashboard':
        return <Dashboard state={state} updateState={updateState} onNavigate={handleNav} onEditPlan={() => setEditingPlan(true)} syncStatus={syncStatus} />;
      case 'plan':
        return <StudyPlanView state={state} updateState={updateState} onNavigate={handleNav} onEditPlan={() => setEditingPlan(true)} />;
      case 'foundation':
        return <FoundationLab state={state} updateState={updateState} />;
      case 'strategy':
        return <StrategyGuide state={state} updateState={updateState} onNavigate={handleNav} />;
      case 'listening':
        return <ListeningLab state={state} updateState={updateState} />;
      case 'reading':
        return <ReadingLab state={state} updateState={updateState} />;
      case 'writing':
        return <WritingLab state={state} updateState={updateState} />;
      case 'speaking':
        return <SpeakingStudio state={state} updateState={updateState} />;
      case 'tracker':
        return <CambridgeTracker state={state} updateState={updateState} />;
      case 'settings':
        return <SyncSettings state={state} setStateDirect={setStateDirect} updateState={updateState} onEditPlan={() => setEditingPlan(true)} onSyncStatus={setSyncStatus} />;
      default:
        return <Dashboard state={state} updateState={updateState} onNavigate={handleNav} onEditPlan={() => setEditingPlan(true)} syncStatus={syncStatus} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Instant Approved Notification Toast */}
      {justApprovedToast && (
        <div className="fixed left-1/2 top-4 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-2xl border border-emerald-400 bg-emerald-600 p-4 text-sm font-bold text-white shadow-2xl">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>✅ تم تفعيل التطبيق بنجاح! تقدر الآن تحمّل وتثبّت التطبيق!</span>
          </div>
        </div>
      )}

      {/* Install Instructions Modal (Safari / fallback) */}
      {showInstallHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Install Unlocked App</h3>
              <button onClick={() => setShowInstallHelp(false)} className="text-sm font-bold">✕</button>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li>• <strong>Android (Chrome):</strong> Tap <code>⋮</code> menu → <strong>“Install app / Add to Home screen”</strong>.</li>
              <li>• <strong>iPhone (Safari):</strong> Tap Share (<code>↑</code>) → <strong>“Add to Home Screen”</strong>.</li>
              <li>• <strong>PC (Chrome/Edge):</strong> Click the install icon in the address bar.</li>
            </ul>
            <button onClick={() => setShowInstallHelp(false)} className="btn-primary mt-4 w-full bg-sky-600 text-xs">OK</button>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-sm font-extrabold text-slate-950 shadow">
            AI
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-tight">IELTS Personal AI</div>
            <div className="flex items-center gap-1 truncate text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3 shrink-0" />
              {license.role === 'admin' ? 'Admin Unlocked' : 'Verified License'}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            onClick={handleInstallClick}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" /> Install App
          </button>
          <button
            onClick={() => setEditingPlan(true)}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/30"
          >
            <SlidersHorizontal className="h-4 w-4" /> Edit / Rebuild My Plan
          </button>
          <div className="flex gap-1">
            <button
              onClick={() => updateState((s) => ({ ...s, profile: { ...s.profile, theme: s.profile.theme === 'dark' ? 'light' : 'dark' } }))}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {state.profile.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              Theme
            </button>
            {license.role === 'admin' && (
              <button
                onClick={handleAdminTestLock}
                title="Test locked view"
                className="flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <LogOut className="h-4 w-4" /> Lock
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500 text-xs font-extrabold text-slate-950">
            AI
          </div>
          <div>
            <div className="text-sm font-extrabold leading-none">
              {state.profile.name ? `${state.profile.name}’s IELTS` : 'IELTS Personal AI'}
            </div>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {license.role === 'admin' ? 'Admin Mode' : 'Verified · 1 Device'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handleInstallClick} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white" aria-label="Install app">
            <Download className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setDrawerOpen((o) => !o)} className="rounded-lg p-2 text-slate-700 dark:text-slate-200" aria-label="Open menu">
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-64 space-y-1 overflow-y-auto bg-white p-4 shadow-2xl dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <span className="text-sm font-extrabold">All Modules</span>
              <button onClick={() => setDrawerOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <button onClick={handleInstallClick} className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white">
              <Download className="h-4 w-4" /> Install App
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  tab === item.id ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
            {license.role === 'admin' && (
              <button onClick={handleAdminTestLock} className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-500">
                <LogOut className="h-4 w-4" /> Test Locked View
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main */}
      <main className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 lg:ml-64 lg:px-8 lg:py-8 lg:pb-10">
        {renderPage()}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pt-2 backdrop-blur pb-safe dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id);
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => handleNav(id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-bold transition ${
                active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
