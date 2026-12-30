import React, { useState } from 'react';
import { CheckCircle2, Search, ArrowRight, Compass, AlertTriangle, Sparkles } from 'lucide-react';
import { QUESTION_TYPES, SKIM_VS_SCAN_GUIDE } from '../data/questionTypes.js';

const SKILLS = ['All', 'Reading', 'Listening', 'Writing Task 1', 'Writing Task 2', 'Speaking'];

export default function StrategyGuide({ state, updateState, onNavigate }) {
  const [skill, setSkill] = useState('All');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState('r-tfng');

  const filtered = QUESTION_TYPES.filter((qt) => {
    const matchSkill = skill === 'All' || qt.skill === skill;
    const matchText =
      !search.trim() ||
      qt.name.toLowerCase().includes(search.toLowerCase()) ||
      qt.details.toLowerCase().includes(search.toLowerCase());
    return matchSkill && matchText;
  });

  const masteredCount = Object.values(state.masteredStrategies || {}).filter(Boolean).length;

  const toggleMaster = (id) => {
    updateState((s) => ({
      ...s,
      masteredStrategies: { ...s.masteredStrategies, [id]: !s.masteredStrategies?.[id] },
    }));
  };

  const skillColor = (s) => {
    if (s === 'Reading') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300';
    if (s === 'Listening') return 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300';
    if (s === 'Writing Task 1') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    if (s === 'Writing Task 2') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Strategies & All 42 Question Types</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Complete reference from your PDF: 14 Reading · 11 Listening · 7 Task 1 · 7 Task 2 · 3 Speaking.
          </p>
        </div>
        <span className="badge bg-emerald-100 px-3 py-1.5 text-sm text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          Mastered: {masteredCount} / 42
        </span>
      </div>

      {/* Skimming vs Scanning Master Card */}
      <div className="card p-5">
        <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
          <Compass className="h-5 w-5" />
          <h2 className="text-base font-extrabold">{SKIM_VS_SCAN_GUIDE.title}</h2>
        </div>
        {state.profile.bilingual && (
          <p dir="rtl" className="mt-1 font-ar text-xs text-slate-500 dark:text-slate-400">
            {SKIM_VS_SCAN_GUIDE.arTitle}
          </p>
        )}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {SKIM_VS_SCAN_GUIDE.items.map((item) => (
            <div key={item.name} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-sm font-bold">{item.name}</div>
              <div className="mt-1 text-[11px] font-semibold text-brand-600 dark:text-brand-400">When: {item.when}</div>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {item.how.map((h, i) => <li key={i}>• {h}</li>)}
              </ul>
              {state.profile.bilingual && (
                <p dir="rtl" className="mt-2 rounded-lg bg-white p-2 font-ar text-[11px] text-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
                  {item.arTip}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {SKILLS.map((s) => (
            <button
              key={s}
              onClick={() => setSkill(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                skill === s
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question type..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Cards Grid */}
      <div className="space-y-3">
        {filtered.map((qt) => {
          const mastered = !!state.masteredStrategies?.[qt.id];
          const isOpen = openId === qt.id;
          return (
            <div key={qt.id} className={`card overflow-hidden transition ${mastered ? 'border-emerald-300/80 dark:border-emerald-800' : ''}`}>
              <div className="flex items-center gap-3 p-4">
                <button onClick={() => toggleMaster(qt.id)} title="Mark strategy mastered">
                  <CheckCircle2 className={`h-5 w-5 ${mastered ? 'text-emerald-500' : 'text-slate-300 hover:text-brand-500 dark:text-slate-700'}`} />
                </button>
                <button onClick={() => setOpenId(isOpen ? null : qt.id)} className="flex flex-1 flex-wrap items-center justify-between gap-2 text-left">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge ${skillColor(qt.skill)}`}>
                        {qt.skill} #{qt.number}
                      </span>
                      <span className="text-sm font-bold">{qt.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{qt.details}</p>
                  </div>
                  <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {isOpen ? 'Hide ▲' : 'Strategy ▼'}
                  </span>
                </button>
              </div>

              {isOpen && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                  {state.profile.bilingual && (
                    <div dir="rtl" className="mb-3 rounded-xl bg-indigo-50 p-3 font-ar text-sm font-semibold text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                      {qt.arSummary}
                    </div>
                  )}
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-white p-3.5 dark:bg-slate-900">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="h-3.5 w-3.5" /> Step-by-Step Execution
                      </div>
                      <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                        {qt.steps.map((st, i) => <li key={i}>{st}</li>)}
                      </ol>
                    </div>
                    <div className="space-y-3">
                      <div className="rounded-xl bg-rose-50 p-3.5 dark:bg-rose-950/30">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> Common Traps
                        </div>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-800 dark:text-slate-200">
                          {qt.traps.map((t, i) => <li key={i}>⚠ {t}</li>)}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-white p-3 text-xs dark:bg-slate-900">
                        <strong>Example:</strong> {qt.example}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button onClick={() => onNavigate(qt.targetTab)} className="btn-primary text-xs">
                      Practice in {qt.targetTab.toUpperCase()} Lab <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
