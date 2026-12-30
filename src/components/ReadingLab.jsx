import React, { useEffect, useState } from 'react';
import {
  BookOpen, Clock, CheckCircle2, XCircle, Sparkles, RotateCcw,
  Upload, PlusCircle, AlertTriangle
} from 'lucide-react';
import { READING_TESTS } from '../data/readingTests.js';
import { gradeObjectiveQuestion, sectionRawToScaledBand, academicReadingRawToBand } from '../utils/scoring.js';
import { todayKey } from '../utils/storage.js';

export default function ReadingLab({ state, updateState }) {
  const [mode, setMode] = useState('builtin'); // 'builtin' | 'local'
  const [activeId, setActiveId] = useState(READING_TESTS[0].id);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [highlightEvidence, setHighlightEvidence] = useState(null); // { paragraphId, text }
  const [mobilePane, setMobilePane] = useState('passage'); // passage | questions
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [timerOn, setTimerOn] = useState(false);

  // Local Cambridge PDF viewer
  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfName, setPdfName] = useState('');
  const [localLabel, setLocalLabel] = useState('Cam 15 - Test 1');
  const [localRaw, setLocalRaw] = useState('');
  const [localAnswers, setLocalAnswers] = useState({});

  const test = READING_TESTS.find((t) => t.id === activeId) || READING_TESTS[0];

  useEffect(() => {
    if (!timerOn) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerOn]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleSubmit = () => {
    setTimerOn(false);
    let raw = 0;
    test.questions.forEach((q) => {
      if (gradeObjectiveQuestion(q, answers[q.id]).correct) raw += 1;
    });
    const band = sectionRawToScaledBand(raw, test.questions.length, 'reading');
    setSubmitted(true);

    updateState((s) => ({
      ...s,
      readingAttempts: [
        {
          id: `read-${Date.now()}`,
          testId: test.id,
          title: test.title,
          raw,
          total: test.questions.length,
          band,
          date: new Date().toISOString(),
        },
        ...(s.readingAttempts || []),
      ].slice(0, 40),
    }));
  };

  const showEvidence = (q) => {
    setHighlightEvidence({ paragraphId: q.paragraphId, text: q.evidence });
    setMobilePane('passage');
    setTimeout(() => {
      document.getElementById(`para-${q.paragraphId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const addError = (q) => {
    updateState((s) => ({
      ...s,
      errorLog: [
        {
          id: `err-${Date.now()}-${q.id}`,
          date: todayKey(),
          skill: 'Reading',
          source: test.title,
          type: q.type,
          myAnswer: answers[q.id] || '(blank)',
          rightAnswer: Array.isArray(q.answer) ? q.answer[0] : q.answer,
          reason: q.trap,
          reviewed: false,
        },
        ...(s.errorLog || []),
      ],
    }));
  };

  const handlePdf = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(URL.createObjectURL(file));
    setPdfName(file.name);
  };

  const saveLocalScore = () => {
    const raw = Number(localRaw);
    if (isNaN(raw) || raw < 0 || raw > 40) return;
    const band = academicReadingRawToBand(raw);
    updateState((s) => ({
      ...s,
      readingAttempts: [
        {
          id: `read-loc-${Date.now()}`,
          testId: localLabel,
          title: `${localLabel} (Local Cambridge)`,
          raw,
          total: 40,
          band,
          date: new Date().toISOString(),
        },
        ...(s.readingAttempts || []),
      ].slice(0, 40),
    }));
    setLocalRaw('');
    alert(`Saved! ${raw}/40 = Band ${band.toFixed(1)}`);
  };

  const renderHighlighted = (para) => {
    if (!highlightEvidence || highlightEvidence.paragraphId !== para.id) return para.text;
    const idx = para.text.toLowerCase().indexOf(highlightEvidence.text.toLowerCase());
    if (idx === -1) return para.text;
    return (
      <>
        {para.text.slice(0, idx)}
        <mark className="highlight-evidence">{para.text.slice(idx, idx + highlightEvidence.text.length)}</mark>
        {para.text.slice(idx + highlightEvidence.text.length)}
      </>
    );
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Reading Lab (All 14 Question Types)</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Evidence-highlighted explanations + word-limit enforcement + local Cambridge PDF viewer.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setMode('builtin')} className={mode === 'builtin' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
            Built-in Passages (3)
          </button>
          <button onClick={() => setMode('local')} className={mode === 'local' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
            <Upload className="h-3.5 w-3.5" /> Local Cam PDF
          </button>
        </div>
      </div>

      {mode === 'local' ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="card space-y-3 p-4 lg:col-span-8">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50/50 p-4 text-sm font-bold text-brand-700 dark:border-brand-800 dark:bg-brand-950/20 dark:text-brand-300">
              <Upload className="h-5 w-5" />
              {pdfName || 'Select Cambridge 15–20 PDF from your device (stays local)'}
              <input type="file" accept="application/pdf" onChange={handlePdf} className="hidden" />
            </label>
            {pdfUrl ? (
              <iframe title="Cambridge PDF" src={pdfUrl} className="h-[600px] w-full rounded-xl border border-slate-200 dark:border-slate-800" />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500 dark:bg-slate-950">
                Open any Cambridge IELTS 15–20 PDF here to read beside the 40-question sheet.
              </div>
            )}
          </div>
          <div className="card space-y-3 p-4 lg:col-span-4">
            <div className="text-sm font-bold">40-Q Answer Sheet & Band Calc</div>
            <input value={localLabel} onChange={(e) => setLocalLabel(e.target.value)} className="input-field" placeholder="Cam 16 - Test 1" />
            <div className="flex gap-2">
              <input type="number" min="0" max="40" value={localRaw} onChange={(e) => setLocalRaw(e.target.value)} className="input-field" placeholder="Raw /40" />
              <button onClick={saveLocalScore} className="btn-primary shrink-0 text-xs">Save</button>
            </div>
            <div className="grid max-h-[460px] grid-cols-2 gap-1.5 overflow-y-auto pt-2">
              {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => (
                <div key={n} className="flex items-center gap-1">
                  <span className="w-5 text-right text-[11px] font-bold text-slate-400">{n}</span>
                  <input
                    value={localAnswers[n] || ''}
                    onChange={(e) => setLocalAnswers((a) => ({ ...a, [n]: e.target.value }))}
                    className="input-field py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Passage selector */}
          <div className="grid gap-2.5 md:grid-cols-3">
            {READING_TESTS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setActiveId(t.id);
                  setAnswers({});
                  setSubmitted(false);
                  setHighlightEvidence(null);
                  setSecondsLeft(20 * 60);
                  setTimerOn(false);
                }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  t.id === activeId
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{t.level}</div>
                <div className="mt-1 text-sm font-bold">{t.title}</div>
                <div className="mt-1 text-[11px] text-slate-500">{t.questions.length} Qs · {t.typesCovered.join(', ')}</div>
              </button>
            ))}
          </div>

          {/* Timer Bar + Mobile Pane Switcher */}
          <div className="card flex flex-wrap items-center justify-between gap-3 p-3.5">
            <div className="flex items-center gap-2">
              <button onClick={() => setTimerOn((v) => !v)} className={timerOn ? 'btn-secondary text-xs' : 'btn-primary text-xs'}>
                <Clock className="h-3.5 w-3.5" /> {timerOn ? 'Pause' : 'Start 20m Timer'}
              </button>
              <span className={`font-mono text-sm font-extrabold ${secondsLeft < 180 ? 'text-rose-500' : ''}`}>
                {fmt(secondsLeft)}
              </span>
            </div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 lg:hidden dark:bg-slate-800">
              <button
                onClick={() => setMobilePane('passage')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${mobilePane === 'passage' ? 'bg-white text-brand-600 shadow dark:bg-slate-900' : 'text-slate-500'}`}
              >
                Passage
              </button>
              <button
                onClick={() => setMobilePane('questions')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${mobilePane === 'questions' ? 'bg-white text-brand-600 shadow dark:bg-slate-900' : 'text-slate-500'}`}
              >
                Questions ({test.questions.length})
              </button>
            </div>
          </div>

          {/* Split Pane (Desktop) / Tabbed (Mobile) */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Passage */}
            <div className={`card max-h-[75vh] space-y-4 overflow-y-auto p-5 lg:col-span-6 lg:block ${mobilePane === 'passage' ? 'block' : 'hidden'}`}>
              <h2 className="text-lg font-extrabold">{test.title}</h2>
              {test.paragraphs.map((p) => (
                <div
                  key={p.id}
                  id={`para-${p.id}`}
                  className={`rounded-xl p-3 text-sm leading-7 transition ${
                    highlightEvidence?.paragraphId === p.id
                      ? 'bg-amber-50/70 ring-2 ring-amber-400 dark:bg-amber-950/20'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white dark:bg-brand-600">
                    {p.id}
                  </span>
                  {renderHighlighted(p)}
                </div>
              ))}
            </div>

            {/* Questions */}
            <div className={`card max-h-[75vh] space-y-4 overflow-y-auto p-5 lg:col-span-6 lg:block ${mobilePane === 'questions' ? 'block' : 'hidden'}`}>
              {test.wordBank && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/30">
                  <div className="text-[11px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Word Bank (Summary Completion)</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {test.wordBank.map((w) => (
                      <span key={w} className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold shadow-sm dark:bg-slate-900">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {test.questions.map((q, idx) => {
                const res = submitted ? gradeObjectiveQuestion(q, answers[q.id]) : null;
                return (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        Q{idx + 1} · {q.type}
                      </span>
                      {q.instruction && <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">{q.instruction}</span>}
                    </div>
                    <p className="mt-2 text-sm font-semibold">{q.prompt}</p>

                    {q.options ? (
                      <div className="mt-2.5 flex flex-col gap-1.5">
                        {q.options.map((opt) => {
                          const val = q.type === 'Matching Features' || q.type === 'True / False / Not Given' || q.type === 'Yes / No / Not Given' || q.type === 'Matching Information'
                            ? opt
                            : opt.split('.')[0].trim();
                          const selected = answers[q.id] === val;
                          return (
                            <button
                              key={opt}
                              disabled={submitted}
                              onClick={() => setAnswers((a) => ({ ...a, [q.id]: val }))}
                              className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                                selected
                                  ? 'border-brand-500 bg-brand-600 text-white'
                                  : 'border-slate-200 bg-white hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        disabled={submitted}
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                        placeholder="Copy exact word(s) from passage..."
                        className="input-field mt-2.5"
                      />
                    )}

                    {submitted && res && (
                      <div className={`mt-3 space-y-1.5 rounded-xl p-3 text-xs ${res.correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            {res.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                            {res.correct ? 'CORRECT' : res.limitError ? 'WORD LIMIT ERROR' : 'WRONG'}
                            {!res.correct && ` · Answer: ${Array.isArray(q.answer) ? q.answer[0] : q.answer}`}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => showEvidence(q)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-400/90 px-2 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
                            >
                              <Sparkles className="h-3 w-3" /> Show Para {q.paragraphId}
                            </button>
                            {!res.correct && (
                              <button
                                onClick={() => addError(q)}
                                className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-800 dark:bg-slate-900 dark:text-slate-100"
                              >
                                <PlusCircle className="h-3 w-3" /> Log
                              </button>
                            )}
                          </div>
                        </div>
                        {res.limitError && <div className="font-semibold text-amber-700 dark:text-amber-300">⚠ {res.limitError}</div>}
                        <div><strong>Why:</strong> {q.explanation}</div>
                        <div className="flex items-start gap-1 text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span><strong>Trap:</strong> {q.trap}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {!submitted ? (
                  <button onClick={handleSubmit} className="btn-primary w-full sm:w-auto">
                    <BookOpen className="h-4 w-4" /> Submit & Highlight Evidence
                  </button>
                ) : (
                  <>
                    <div className="text-sm font-extrabold">
                      {test.questions.filter((q) => gradeObjectiveQuestion(q, answers[q.id]).correct).length}/{test.questions.length}
                      {' · '}
                      Est. Band{' '}
                      <span className="text-brand-600 dark:text-brand-400">
                        {sectionRawToScaledBand(
                          test.questions.filter((q) => gradeObjectiveQuestion(q, answers[q.id]).correct).length,
                          test.questions.length,
                          'reading'
                        ).toFixed(1)}
                      </span>
                    </div>
                    <button
                      onClick={() => { setAnswers({}); setSubmitted(false); setHighlightEvidence(null); setSecondsLeft(20 * 60); }}
                      className="btn-secondary text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Retry
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
