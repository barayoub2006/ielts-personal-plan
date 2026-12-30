import React, { useEffect, useState } from 'react';
import {
  PenTool, Clock, Copy, Check, AlertTriangle, Sparkles, History, Lightbulb, Trash2
} from 'lucide-react';
import { WRITING_TASK1_PROMPTS, WRITING_TASK2_PROMPTS } from '../data/writingSpeaking.js';
import { analyzeWriting, countWords, buildExaminerPromptWriting } from '../utils/scoring.js';

export default function WritingLab({ state, updateState }) {
  const [taskType, setTaskType] = useState('task1'); // 'task1' | 'task2'
  const [promptId, setPromptId] = useState(WRITING_TASK1_PROMPTS[0].id);
  const [text, setText] = useState('');
  const [report, setReport] = useState(null);
  const [showHelper, setShowHelper] = useState(true);
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [timerOn, setTimerOn] = useState(false);

  const prompts = taskType === 'task1' ? WRITING_TASK1_PROMPTS : WRITING_TASK2_PROMPTS;
  const active = prompts.find((p) => p.id === promptId) || prompts[0];
  const minWords = taskType === 'task1' ? 150 : 250;
  const wc = countWords(text);

  useEffect(() => {
    if (!timerOn) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerOn]);

  const switchTask = (next) => {
    setTaskType(next);
    setPromptId(next === 'task1' ? WRITING_TASK1_PROMPTS[0].id : WRITING_TASK2_PROMPTS[0].id);
    setText('');
    setReport(null);
    setTimerOn(false);
    setSecondsLeft(next === 'task1' ? 20 * 60 : 40 * 60);
  };

  const handleAnalyze = () => {
    setTimerOn(false);
    const res = analyzeWriting(text, taskType, active.type);
    setReport(res);
    if (res.wordCount >= 30) {
      updateState((s) => ({
        ...s,
        writingSubmissions: [
          {
            id: `w-${Date.now()}`,
            taskType,
            subType: active.type,
            promptTitle: active.title,
            text,
            wordCount: res.wordCount,
            scores: res.scores,
            topRule: res.topRule,
            date: new Date().toISOString(),
          },
          ...(s.writingSubmissions || []),
        ].slice(0, 30),
      }));
    }
  };

  const copyExaminerPrompt = async () => {
    const p = buildExaminerPromptWriting(taskType, active.type, active.prompt, text);
    await navigator.clipboard.writeText(p).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const deleteHistory = (id) => {
    updateState((s) => ({
      ...s,
      writingSubmissions: (s.writingSubmissions || []).filter((w) => w.id !== id),
    }));
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Writing Lab & Strict Examiner</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            All 7 Task 1 visuals + all 7 Task 2 essay types. Strict non-inflated diagnostic (TA/TR, CC, LR, GRA).
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => switchTask('task1')} className={taskType === 'task1' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
            Task 1 (7 Charts)
          </button>
          <button onClick={() => switchTask('task2')} className={taskType === 'task2' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
            Task 2 (7 Essays)
          </button>
        </div>
      </div>

      {/* Prompt Selector */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {prompts.map((p) => (
          <button
            key={p.id}
            onClick={() => { setPromptId(p.id); setReport(null); setTimerOn(false); setSecondsLeft(taskType === 'task1' ? 20 * 60 : 40 * 60); }}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              p.id === active.id
                ? 'border-brand-500 bg-brand-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {p.type}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Prompt + Visual + Guided Builder */}
        <div className="space-y-4 lg:col-span-6">
          <div className="card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                {taskType === 'task1' ? 'Task 1 · 20 min · Min 150 words' : 'Task 2 · 40 min · Min 250 words'}
              </span>
              <span className="text-xs font-semibold text-slate-500">{active.type}</span>
            </div>
            <h2 className="text-lg font-extrabold">{active.title}</h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{active.prompt}</p>

            {taskType === 'task1' && <Task1Visual item={active} />}
          </div>

          <div className="card p-4">
            <button onClick={() => setShowHelper((h) => !h)} className="flex w-full items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-400">
              <span className="inline-flex items-center gap-1.5"><Lightbulb className="h-4 w-4" /> Beginner Guided Builder & Band 7.5+ Sample</span>
              <span>{showHelper ? 'Hide ▲' : 'Show ▼'}</span>
            </button>
            {showHelper && (
              <div className="mt-3 space-y-3 text-xs">
                {active.starters && (
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
                    <div className="font-bold">Sentence Starters (tap to insert!):</div>
                    <div className="mt-2 space-y-1.5">
                      {active.starters.map((st, i) => (
                        <button
                          key={i}
                          onClick={() => setText((t) => (t ? `${t}\n\n${st} ` : `${st} `))}
                          className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900"
                        >
                          + {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {active.planTips && (
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
                    <div className="font-bold">4-Paragraph Plan:</div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                      {active.planTips.map((tip, i) => <li key={i}>{tip}</li>)}
                    </ul>
                  </div>
                )}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/20">
                  <div className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" /> Band 7.5+ Model Paragraph
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-800 dark:text-slate-200">{active.sampleParagraph}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Editor + Strict Examiner Report */}
        <div className="space-y-4 lg:col-span-6">
          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <button onClick={() => setTimerOn((v) => !v)} className={timerOn ? 'btn-secondary px-3 py-1.5 text-xs' : 'btn-primary px-3 py-1.5 text-xs'}>
                  <Clock className="h-3.5 w-3.5" /> {timerOn ? 'Pause' : 'Start Timer'}
                </button>
                <span className={`font-mono text-sm font-extrabold ${secondsLeft < 180 ? 'text-rose-500' : ''}`}>
                  {fmt(secondsLeft)}
                </span>
              </div>
              <span className={`badge ${wc >= minWords ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'}`}>
                {wc} / {minWords}+ words
              </span>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              placeholder={
                taskType === 'task1'
                  ? 'Write your response here.\n\nParagraph 1: Paraphrase the visual\n\nParagraph 2: Overall, ...\n\nParagraph 3: Key details & comparisons\n\nParagraph 4: Remaining features'
                  : 'Write your essay here (separate paragraphs with a blank line!).\n\nIntro: Paraphrase + clear opinion\n\nBody 1: Main idea + Explain + Example\n\nBody 2: Second idea + Explain + Example\n\nConclusion: Restate position'
              }
              className="input-field resize-y font-sans leading-relaxed"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={handleAnalyze} className="btn-primary flex-1 text-xs sm:flex-none">
                <PenTool className="h-4 w-4" /> Strict Grade & Analyze
              </button>
              <button onClick={copyExaminerPrompt} className="btn-secondary flex-1 text-xs sm:flex-none">
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy for AI Examiner'}
              </button>
            </div>
          </div>

          {report && (
            <div className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold">Strict Examiner Diagnostic</h3>
                  <p className="text-[11px] text-slate-500">
                    Rule-based honest estimate (no inflation!). Use “Copy for AI Examiner” for full deep semantic grading.
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 px-4 py-2 text-center text-white dark:bg-brand-600">
                  <div className="text-[10px] font-bold uppercase opacity-80">Est. Band</div>
                  <div className="text-2xl font-extrabold">{report.scores.overall.toFixed(1)}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { k: taskType === 'task1' ? 'TA' : 'TR', v: report.scores.ta },
                  { k: 'CC', v: report.scores.cc },
                  { k: 'LR', v: report.scores.lr },
                  { k: 'GRA', v: report.scores.gra },
                ].map((c) => (
                  <div key={c.k} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60">
                    <div className="text-[11px] font-bold text-slate-500">{c.k}</div>
                    <div className="text-lg font-extrabold">{c.v.toFixed(1)}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
                <strong>Priority #1 Rule to Fix Immediately:</strong> {report.topRule}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">Paragraphs: <strong>{report.paragraphs}</strong></div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">Sentences: <strong>{report.sentences}</strong></div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">Avg Len: <strong>{report.avgSentLen}w</strong></div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">Unique Lex: <strong>{report.uniqueRatio}%</strong></div>
              </div>

              {/* Checklist signals */}
              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className={`badge ${report.wordCount >= report.minWords ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {report.wordCount >= report.minWords ? '✓' : '✗'} Word count ({report.wordCount}/{report.minWords})
                </span>
                {taskType === 'task1' ? (
                  <>
                    <span className={`badge ${report.hasOverview ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {report.hasOverview ? '✓' : '✗'} Overview
                    </span>
                    <span className={`badge ${report.hasPassive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {report.hasPassive ? '✓' : '•'} Passive voice
                    </span>
                  </>
                ) : (
                  <>
                    <span className={`badge ${report.hasPosition ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {report.hasPosition ? '✓' : '✗'} Clear stance
                    </span>
                    <span className={`badge ${report.hasExample ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {report.hasExample ? '✓' : '✗'} Example marker
                    </span>
                  </>
                )}
                <span className="badge bg-indigo-100 text-indigo-700">Linkers: {report.linkersUsed.length}</span>
              </div>

              {report.grammarIssues.length > 0 && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs dark:bg-rose-950/30">
                  <div className="flex items-center gap-1 font-bold text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" /> Grammar Errors Caught ({report.grammarIssues.length})
                  </div>
                  <ul className="mt-1.5 space-y-1 text-slate-800 dark:text-slate-200">
                    {report.grammarIssues.map((g, i) => (
                      <li key={i}>• <strong>{g.issue}</strong> → {g.fix}</li>
                    ))}
                  </ul>
                </div>
              )}

              {report.spellingIssues.length > 0 && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs dark:bg-amber-950/30">
                  <div className="font-bold text-amber-800 dark:text-amber-300">Spelling Fixes ({report.spellingIssues.length})</div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {report.spellingIssues.map((sp, i) => (
                      <span key={i} className="rounded bg-white px-2 py-0.5 dark:bg-slate-900">
                        <s className="text-rose-500">{sp.wrong}</s> → <strong className="text-emerald-600">{sp.right}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {report.repeatedWords.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Repeated words (4+ times):</strong>{' '}
                  {report.repeatedWords.map(([w, c]) => `${w} (${c}×)`).join(', ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Submission History */}
      {(state.writingSubmissions || []).length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 text-sm font-bold">
            <History className="h-4 w-4 text-brand-500" /> Saved Essays ({state.writingSubmissions.length})
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {state.writingSubmissions.slice(0, 6).map((w) => (
              <div key={w.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">{w.promptTitle}</div>
                    <div className="text-slate-500">{w.taskType.toUpperCase()} · {w.subType} · {w.wordCount}w</div>
                  </div>
                  <button onClick={() => deleteHistory(w.id)} className="text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    Band {w.scores?.overall?.toFixed(1)}
                  </span>
                  <span className="text-[10px] text-slate-400">{w.date?.slice(0, 10)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Task1Visual({ item }) {
  if (item.visualType === 'line') {
    const { years, series } = item.data;
    const w = 500, h = 210, padL = 42, padB = 30, padT = 18, padR = 20;
    const xPos = (i) => padL + (i * (w - padL - padR)) / (years.length - 1);
    const yPos = (v) => padT + ((100 - v) * (h - padT - padB)) / 100;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={padL} y1={yPos(v)} x2={w - padR} y2={yPos(v)} stroke="currentColor" strokeOpacity="0.1" />
              <text x={padL - 8} y={yPos(v) + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.6">{v}%</text>
            </g>
          ))}
          {years.map((yr, i) => (
            <text key={yr} x={xPos(i)} y={h - 10} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">{yr}</text>
          ))}
          {series.map((s) => (
            <g key={s.name}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="3"
                strokeLinejoin="round"
                points={s.values.map((v, i) => `${xPos(i)},${yPos(v)}`).join(' ')}
              />
              {s.values.map((v, i) => (
                <circle key={i} cx={xPos(i)} cy={yPos(v)} r="3.5" fill={s.color} />
              ))}
            </g>
          ))}
        </svg>
        <div className="mt-2 flex flex-wrap justify-center gap-3 text-[11px] font-semibold">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} /> {s.name}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (item.visualType === 'bar') {
    const { labels, values, unit } = item.data;
    const max = Math.max(...values) * 1.15;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex h-44 items-end justify-around gap-3 pt-4">
          {labels.map((lbl, i) => (
            <div key={lbl} className="flex flex-1 flex-col items-center">
              <span className="mb-1 text-[11px] font-bold">{values[i]}{unit}</span>
              <div
                className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-brand-600 to-indigo-400 transition-all"
                style={{ height: `${(values[i] / max) * 130}px` }}
              />
              <span className="mt-1.5 text-center text-[10px] font-semibold text-slate-500">{lbl}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.visualType === 'pie') {
    let cum = 0;
    const grad = item.data
      .map((d) => {
        const start = cum;
        cum += d.value;
        return `${d.color} ${start}% ${cum}%`;
      })
      .join(', ');
    return (
      <div className="flex flex-wrap items-center justify-center gap-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="h-36 w-36 rounded-full shadow-inner" style={{ background: `conic-gradient(${grad})` }} />
        <div className="space-y-1.5 text-xs">
          {item.data.map((d) => (
            <div key={d.label} className="flex items-center gap-2 font-semibold">
              <span className="h-3 w-3 rounded-sm" style={{ background: d.color }} />
              {d.label}: <strong>{d.value}%</strong>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.visualType === 'table') {
    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 font-bold dark:bg-slate-800">
            <tr>
              {item.data.headers.map((h) => <th key={h} className="px-3 py-2">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {item.data.rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => <td key={j} className={`px-3 py-2 ${j === 0 ? 'font-bold' : ''}`}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (item.visualType === 'process') {
    return (
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950">
        {item.data.map((step, i) => (
          <div key={step} className="flex items-center gap-1 rounded-xl border border-brand-200 bg-white p-2.5 text-xs font-bold shadow-sm dark:border-brand-800 dark:bg-slate-900">
            <span className="flex-1">{step}</span>
            {i < item.data.length - 1 && <span className="text-brand-500">→</span>}
          </div>
        ))}
      </div>
    );
  }

  if (item.visualType === 'map') {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-emerald-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-1.5 font-extrabold">2005 (Before)</div>
          <div className="grid grid-cols-2 gap-1.5 text-center font-semibold">
            <div className="rounded bg-green-200 p-2 text-green-900">NW: Forest</div>
            <div className="rounded bg-lime-200 p-2 text-lime-900">NE: Farmland</div>
            <div className="rounded bg-amber-200 p-2 text-amber-900">SW: Small Houses</div>
            <div className="rounded bg-slate-300 p-2 text-slate-900">SE: Old Warehouse</div>
          </div>
          <div className="mt-1.5 rounded bg-sky-200 py-1 text-center font-bold text-sky-900">South: River & Dock</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-indigo-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-1.5 font-extrabold">2025 (After)</div>
          <div className="grid grid-cols-2 gap-1.5 text-center font-semibold">
            <div className="rounded bg-emerald-300 p-2 text-emerald-950">NW: Public Park</div>
            <div className="rounded bg-indigo-300 p-2 text-indigo-950">NE: Mall + Car Park</div>
            <div className="rounded bg-amber-300 p-2 text-amber-950">SW: Expanded Housing</div>
            <div className="rounded bg-purple-300 p-2 text-purple-950">SE: Modern Apartments</div>
          </div>
          <div className="mt-1.5 rounded bg-sky-200 py-1 text-center font-bold text-sky-900">South: River (unchanged)</div>
        </div>
      </div>
    );
  }

  // Mixed chart
  const { bars, pies } = item.data;
  let cum = 0;
  const grad = pies.map((p) => { const s = cum; cum += p.value; return `${p.color} ${s}% ${cum}%`; }).join(', ');
  return (
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex h-36 items-end justify-around gap-2 pt-3">
        {bars.labels.map((lbl, i) => (
          <div key={lbl} className="flex flex-1 flex-col items-center">
            <span className="text-[10px] font-bold">{bars.values[i]}M</span>
            <div className="w-full max-w-[34px] rounded-t bg-brand-600" style={{ height: `${(bars.values[i] / 95) * 95}px` }} />
            <span className="mt-1 text-[10px]">{lbl}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <div className="h-24 w-24 rounded-full" style={{ background: `conic-gradient(${grad})` }} />
        <div className="space-y-1 text-[11px] font-semibold">
          {pies.map((p) => (
            <div key={p.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} /> {p.label} {p.value}%
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
