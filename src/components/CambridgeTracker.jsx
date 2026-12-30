import React, { useState } from 'react';
import { BarChart3, PlusCircle, Trash2, CheckCircle2, Info } from 'lucide-react';
import { listeningRawToBand, academicReadingRawToBand, roundIeltsOverall } from '../utils/scoring.js';
import { todayKey } from '../utils/storage.js';

const BOOKS = [15, 16, 17, 18, 19, 20];
const TESTS = [1, 2, 3, 4];

export default function CambridgeTracker({ state, updateState }) {
  const [form, setForm] = useState({
    skill: 'Reading',
    source: 'Cam 15 Test 1',
    type: 'True / False / Not Given',
    myAnswer: '',
    rightAnswer: '',
    reason: '',
  });

  const updateCell = (key, field, value) => {
    const num = value === '' ? '' : Number(value);
    updateState((s) => ({
      ...s,
      cambridgeTracker: {
        ...s.cambridgeTracker,
        [key]: { ...(s.cambridgeTracker?.[key] || {}), [field]: value === '' ? undefined : num },
      },
    }));
  };

  const toggleDone = (key) => {
    updateState((s) => ({
      ...s,
      cambridgeTracker: {
        ...s.cambridgeTracker,
        [key]: { ...(s.cambridgeTracker?.[key] || {}), done: !s.cambridgeTracker?.[key]?.done },
      },
    }));
  };

  const addError = (e) => {
    e.preventDefault();
    if (!form.type.trim() || !form.reason.trim()) return;
    updateState((s) => ({
      ...s,
      errorLog: [
        { id: `err-${Date.now()}`, date: todayKey(), ...form, reviewed: false },
        ...(s.errorLog || []),
      ],
    }));
    setForm((f) => ({ ...f, myAnswer: '', rightAnswer: '', reason: '' }));
  };

  const toggleErrReviewed = (id) => {
    updateState((s) => ({
      ...s,
      errorLog: (s.errorLog || []).map((err) => (err.id === id ? { ...err, reviewed: !err.reviewed } : err)),
    }));
  };

  const deleteErr = (id) => {
    updateState((s) => ({
      ...s,
      errorLog: (s.errorLog || []).filter((err) => err.id !== id),
    }));
  };

  // Weak question types chart from error log
  const typeCounts = {};
  (state.errorLog || []).forEach((err) => {
    typeCounts[err.type] = (typeCounts[err.type] || 0) + 1;
  });
  const topWeakTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxErr = topWeakTypes[0]?.[1] || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Cambridge 15–20 Tracker & Error Log</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Log every raw score (/40 for L/R, Band for W/S) from your zip archive and diagnose your weakest question types.
        </p>
      </div>

      {/* Honest Zip Reminder */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <div>
          <strong>From your local zip audit:</strong> <strong>Cambridge 15–20</strong> (+ 13 & 10) are COMPLETE (PDF + 16 MP3s each).
          Skip <strong>01–08</strong> (outdated) and note <strong>11, 12, 14</strong> are missing most audio files.
        </div>
      </div>

      {/* Tracker Table */}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">Book / Test</th>
              <th className="px-3 py-3">Listening (/40)</th>
              <th className="px-3 py-3">Reading (/40)</th>
              <th className="px-3 py-3">Writing (Band)</th>
              <th className="px-3 py-3">Speaking (Band)</th>
              <th className="px-3 py-3">Overall</th>
              <th className="px-3 py-3 text-center">Done</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {BOOKS.flatMap((book) =>
              TESTS.map((t) => {
                const key = `C${book}-T${t}`;
                const row = state.cambridgeTracker?.[key] || {};
                const lb = typeof row.L === 'number' ? listeningRawToBand(row.L) : null;
                const rb = typeof row.R === 'number' ? academicReadingRawToBand(row.R) : null;
                const wb = typeof row.W === 'number' ? row.W : null;
                const sb = typeof row.S === 'number' ? row.S : null;
                const ov = roundIeltsOverall([lb, rb, wb, sb].filter(Boolean));
                return (
                  <tr key={key} className={row.done ? 'bg-emerald-50/40 dark:bg-emerald-950/10' : ''}>
                    <td className="px-4 py-2 font-bold">Cam {book} · Test {t}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max="40"
                          value={row.L ?? ''}
                          onChange={(e) => updateCell(key, 'L', e.target.value)}
                          placeholder="/40"
                          className="input-field w-16 py-1 text-xs"
                        />
                        {lb !== null && <span className="font-bold text-sky-600 dark:text-sky-400">{lb.toFixed(1)}</span>}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max="40"
                          value={row.R ?? ''}
                          onChange={(e) => updateCell(key, 'R', e.target.value)}
                          placeholder="/40"
                          className="input-field w-16 py-1 text-xs"
                        />
                        {rb !== null && <span className="font-bold text-indigo-600 dark:text-indigo-400">{rb.toFixed(1)}</span>}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="9"
                        value={row.W ?? ''}
                        onChange={(e) => updateCell(key, 'W', e.target.value)}
                        placeholder="0-9"
                        className="input-field w-16 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="9"
                        value={row.S ?? ''}
                        onChange={(e) => updateCell(key, 'S', e.target.value)}
                        placeholder="0-9"
                        className="input-field w-16 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2 font-extrabold text-brand-600 dark:text-brand-400">
                      {ov > 0 ? ov.toFixed(1) : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => toggleDone(key)}>
                        <CheckCircle2 className={`mx-auto h-5 w-5 ${row.done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-700'}`} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Weak Types Chart + Add Error */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold">
            <BarChart3 className="h-4 w-4 text-brand-500" /> Weakest Question Types (from Error Log)
          </div>
          {topWeakTypes.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">Log mistakes from Reading/Listening drills or below to see your weak-type breakdown.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {topWeakTypes.map(([t, c]) => (
                <div key={t}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{t}</span>
                    <span className="text-rose-500">{c} err</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${(c / maxErr) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={addError} className="card space-y-3 p-5 lg:col-span-7">
          <div className="text-sm font-bold">Log a Mistake Manually</div>
          <div className="grid gap-2 sm:grid-cols-3">
            <select value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} className="input-field">
              <option>Reading</option>
              <option>Listening</option>
              <option>Writing</option>
              <option>Speaking</option>
              <option>Grammar</option>
            </select>
            <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input-field" placeholder="Book/Test/Q#" />
            <input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input-field" placeholder="Question Type" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={form.myAnswer} onChange={(e) => setForm({ ...form, myAnswer: e.target.value })} className="input-field" placeholder="My wrong answer" />
            <input value={form.rightAnswer} onChange={(e) => setForm({ ...form, rightAnswer: e.target.value })} className="input-field" placeholder="Correct answer" />
          </div>
          <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="input-field" placeholder="WHY was I wrong? (distractor / synonym / spelling / grammar rule)" />
          <button type="submit" className="btn-primary text-xs">
            <PlusCircle className="h-4 w-4" /> Add to Error Log
          </button>
        </form>
      </div>

      {/* Error Log Table */}
      <div className="card p-5">
        <div className="text-sm font-bold">Personal Error Log ({(state.errorLog || []).length})</div>
        {(state.errorLog || []).length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">Zero logged errors yet. Every mistake you analyze turns into +0.5 band later.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {state.errorLog.map((err) => (
              <div
                key={err.id}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs sm:flex-row sm:items-center ${
                  err.reviewed ? 'border-emerald-200 bg-emerald-50/40 opacity-75 dark:border-emerald-900 dark:bg-emerald-950/10' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold">
                    <span className="badge bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200">{err.skill}</span>
                    <span>{err.type}</span>
                    <span className="text-[11px] font-normal text-slate-400">· {err.source} ({err.date})</span>
                  </div>
                  <div>
                    <s className="text-rose-500">{err.myAnswer || '—'}</s> → <strong className="text-emerald-600">{err.rightAnswer || '—'}</strong> · {err.reason}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button onClick={() => toggleErrReviewed(err.id)} className="btn-secondary px-2.5 py-1 text-[11px]">
                    {err.reviewed ? 'Reviewed ✓' : 'Mark Fixed'}
                  </button>
                  <button onClick={() => deleteErr(err.id)} className="text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
