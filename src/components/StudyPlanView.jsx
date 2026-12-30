import React, { useState } from 'react';
import { CheckCircle2, Clock, ArrowRight, Zap, Filter, CalendarDays, SlidersHorizontal } from 'lucide-react';
import { generatePersonalizedPlan } from '../utils/planGenerator.js';

export default function StudyPlanView({ state, updateState, onNavigate, onEditPlan }) {
  const plan = state.generatedPlan || generatePersonalizedPlan(state.profile);
  const [selectedPhase, setSelectedPhase] = useState('all');
  const [expandedDay, setExpandedDay] = useState(state.profile.currentDay || 1);
  const isMaintenance = state.profile.mode === 'maintenance';

  const days = selectedPhase === 'all'
    ? plan.days
    : plan.days.filter((d) => d.phase === Number(selectedPhase));

  const completedCount = Object.values(state.completedDays || {}).filter(Boolean).length;

  const toggleComplete = (dayNum) => {
    updateState((s) => ({
      ...s,
      completedDays: { ...s.completedDays, [dayNum]: !s.completedDays?.[dayNum] },
    }));
  };

  const setActiveDay = (dayNum) => {
    updateState((s) => ({
      ...s,
      profile: { ...s.profile, currentDay: dayNum },
    }));
    onNavigate('dashboard');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {state.profile.name ? `${state.profile.name}’s` : 'Your'} Custom {plan.totalDays}-Day Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tailored for <strong>{state.profile.currentBand.toFixed(1)} → {state.profile.targetBand.toFixed(1)}</strong> ·{' '}
            <strong>{state.profile.dailyMinutes} min/day</strong> · Weak focus:{' '}
            <strong>{(state.profile.weakSkills || []).join(', ') || 'Balanced'}</strong>. ({completedCount}/{plan.totalDays} done)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onEditPlan} className="btn-secondary text-xs">
            <SlidersHorizontal className="h-4 w-4" /> Edit / Rebuild Plan
          </button>
          <button
            onClick={() =>
              updateState((s) => ({
                ...s,
                profile: { ...s.profile, mode: isMaintenance ? 'normal' : 'maintenance' },
              }))
            }
            className={isMaintenance ? 'btn-primary bg-amber-500 text-xs hover:bg-amber-600' : 'btn-secondary text-xs'}
          >
            <Zap className="h-4 w-4" />
            {isMaintenance ? 'Busy Day ON (15m)' : '15m Busy Mode'}
          </button>
        </div>
      </div>

      {/* Phase Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plan.phases.map((p) => {
          const pDays = plan.days.filter((d) => d.phase === p.id);
          const pDone = pDays.filter((d) => state.completedDays?.[d.day]).length;
          const active = String(selectedPhase) === String(p.id);
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPhase(active ? 'all' : p.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20 dark:bg-sky-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className={`inline-block rounded-lg bg-gradient-to-r px-2.5 py-0.5 text-[11px] font-bold text-white ${p.color}`}>
                {p.range}
              </div>
              <div className="mt-2 text-sm font-bold">{p.title}</div>
              {state.profile.bilingual && (
                <div dir="rtl" className="mt-1 font-ar text-[11px] text-slate-500 dark:text-slate-400">
                  {p.arTitle}
                </div>
              )}
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${pDays.length ? (pDone / pDays.length) * 100 : 0}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] font-semibold text-slate-500">{pDone}/{pDays.length} done</div>
            </button>
          );
        })}
      </div>

      {selectedPhase !== 'all' && (
        <button onClick={() => setSelectedPhase('all')} className="btn-secondary text-xs">
          <Filter className="h-3.5 w-3.5" /> Show all {plan.totalDays} days
        </button>
      )}

      {/* Days List */}
      <div className="space-y-3">
        {days.map((d) => {
          const done = !!state.completedDays?.[d.day];
          const isCurrent = state.profile.currentDay === d.day;
          const isOpen = expandedDay === d.day;

          return (
            <div
              key={d.day}
              className={`card overflow-hidden transition ${
                isCurrent ? 'border-sky-500 ring-2 ring-sky-500/20' : ''
              } ${d.isRest ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''}`}
            >
              <div className="flex items-center gap-3 p-4">
                <button onClick={() => toggleComplete(d.day)} title="Mark day complete" className="shrink-0">
                  <CheckCircle2
                    className={`h-6 w-6 transition ${done ? 'text-emerald-500' : 'text-slate-300 hover:text-sky-500 dark:text-slate-700'}`}
                  />
                </button>
                <button
                  onClick={() => setExpandedDay(isOpen ? null : d.day)}
                  className="flex flex-1 flex-col text-left sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold uppercase text-sky-600 dark:text-sky-400">
                        Day {d.day}
                      </span>
                      <span className="text-[11px] text-slate-400">{d.dateStr}</span>
                      {isCurrent && <span className="badge bg-sky-600 text-white">Today</span>}
                      {d.isRest && <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Rest/Review</span>}
                      {!d.isRest && d.weakTag?.startsWith('Weak:') && (
                        <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">{d.weakTag}</span>
                      )}
                      <span className={`text-sm font-bold ${done ? 'line-through opacity-75' : ''}`}>
                        {d.focus}
                      </span>
                    </div>
                    {state.profile.bilingual && (
                      <div dir="rtl" className="mt-0.5 font-ar text-xs text-slate-500 dark:text-slate-400">
                        {d.arFocus}
                      </div>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 sm:mt-0">
                    <Clock className="h-3.5 w-3.5" />
                    {isMaintenance ? '15 min' : `${d.totalMin} min`}
                  </div>
                </button>
              </div>

              {isOpen && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Resources: <span className="text-slate-800 dark:text-slate-200">{d.resource}</span>
                  </div>

                  {isMaintenance ? (
                    <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                      <strong>15-min Mode:</strong> {d.maintenance}
                    </div>
                  ) : (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {d.blocks.map((b, i) => (
                        <button
                          key={i}
                          onClick={() => onNavigate(b.tab)}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <span className="font-medium">{b.label}</span>
                          <span className="ml-2 shrink-0 font-bold text-sky-600 dark:text-sky-400">{b.min}m</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 rounded-xl bg-white p-3 text-xs dark:bg-slate-900">
                    <strong className="text-emerald-600 dark:text-emerald-400">Deliverable:</strong> {d.deliverable}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => setActiveDay(d.day)} className="btn-primary bg-sky-600 text-xs hover:bg-sky-700">
                      <CalendarDays className="h-3.5 w-3.5" /> Set as Today
                    </button>
                    <button onClick={() => onNavigate(d.targetTab)} className="btn-secondary text-xs">
                      Open Primary Lab <ArrowRight className="h-3.5 w-3.5" />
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
