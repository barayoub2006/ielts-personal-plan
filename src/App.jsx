import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, CalendarDays, GraduationCap, Compass, Headphones,
  BookOpen, PenTool, Mic, BarChart3, Settings, Moon, Sun, Menu, X, SlidersHorizontal
} from 'lucide-react';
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
  const [editingPlan, setEditingPlan] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Local Save Active');

  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.profile.theme]);

  useEffect(() => {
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
  }, []);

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
        return (
          <Dashboard
            state={state}
            updateState={updateState}
            onNavigate={handleNav}
            onEditPlan={() => setEditingPlan(true)}
            syncStatus={syncStatus}
          />
        );
      case 'plan':
        return (
          <StudyPlanView
            state={state}
            updateState={updateState}
            onNavigate={handleNav}
            onEditPlan={() => setEditingPlan(true)}
          />
        );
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
        return (
          <SyncSettings
            state={state}
            setStateDirect={setStateDirect}
            updateState={updateState}
            onEditPlan={() => setEditingPlan(true)}
            onSyncStatus={setSyncStatus}
          />
        );
      default:
        return (
          <Dashboard
            state={state}
            updateState={updateState}
            onNavigate={handleNav}
            onEditPlan={() => setEditingPlan(true)}
            syncStatus={syncStatus}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-sm font-extrabold text-slate-950 shadow">
            AI
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-tight">IELTS Personal AI</div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {state.profile.name || 'Custom'} · {state.profile.currentBand}→{state.profile.targetBand}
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
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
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
            onClick={() => setEditingPlan(true)}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/30"
          >
            <SlidersHorizontal className="h-4 w-4" /> Edit / Rebuild My Plan
          </button>
          <button
            onClick={() =>
              updateState((s) => ({
                ...s,
                profile: { ...s.profile, theme: s.profile.theme === 'dark' ? 'light' : 'dark' },
              }))
            }
            className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span>{state.profile.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            {state.profile.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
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
            <div className="text-[10px] text-slate-500">
              {state.profile.currentBand}→{state.profile.targetBand} · {state.profile.dailyMinutes}m/day
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setEditingPlan(true)} className="rounded-lg p-2 text-sky-600 dark:text-sky-400" aria-label="Edit plan">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            onClick={() => updateState((s) => ({ ...s, profile: { ...s.profile, theme: s.profile.theme === 'dark' ? 'light' : 'dark' } }))}
            className="rounded-lg p-2 text-slate-600 dark:text-slate-300"
            aria-label="Toggle theme"
          >
            {state.profile.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
