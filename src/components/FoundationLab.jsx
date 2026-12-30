import React, { useState } from 'react';
import {
  BookOpen, Volume2, CheckCircle2, XCircle, Sparkles, RefreshCw, Keyboard
} from 'lucide-react';
import { GRAMMAR_LESSONS, VOCAB_ITEMS, SPELLING_WORDS } from '../data/foundation.js';

function speakWord(text, rate = 0.9) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  u.rate = rate;
  window.speechSynthesis.speak(u);
}

export default function FoundationLab({ state, updateState }) {
  const [subTab, setSubTab] = useState('grammar'); // grammar | vocab | spelling

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">English Foundation Lab (3.5 → 6.0+)</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Build real English accuracy FIRST: core grammar rules, B2/C1 collocations, and audio spelling dictation.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'grammar', label: 'Grammar Rules & Quizzes (10)', icon: BookOpen },
          { id: 'vocab', label: 'Vocab & Collocations (48)', icon: Sparkles },
          { id: 'spelling', label: 'Spelling Audio Dictation (40)', icon: Keyboard },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              subTab === t.id
                ? 'bg-brand-600 text-white shadow'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'grammar' && <GrammarSection state={state} updateState={updateState} />}
      {subTab === 'vocab' && <VocabSection state={state} updateState={updateState} />}
      {subTab === 'spelling' && <SpellingSection state={state} updateState={updateState} />}
    </div>
  );
}

function GrammarSection({ state, updateState }) {
  const [activeId, setActiveId] = useState(GRAMMAR_LESSONS[0].id);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const lesson = GRAMMAR_LESSONS.find((g) => g.id === activeId) || GRAMMAR_LESSONS[0];

  const selectLesson = (id) => {
    setActiveId(id);
    setAnswers({});
    setSubmitted(false);
  };

  const handleSubmit = () => {
    let score = 0;
    lesson.quiz.forEach((q, idx) => {
      if (answers[idx] === q.answer) score += 1;
    });
    setSubmitted(true);
    updateState((s) => {
      const prevBest = s.grammarScores?.[lesson.id]?.best || 0;
      return {
        ...s,
        grammarScores: {
          ...s.grammarScores,
          [lesson.id]: { score, total: lesson.quiz.length, best: Math.max(prevBest, score) },
        },
      };
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Lesson selector */}
      <div className="space-y-2 lg:col-span-4">
        {GRAMMAR_LESSONS.map((g, idx) => {
          const rec = state.grammarScores?.[g.id];
          const active = g.id === activeId;
          return (
            <button
              key={g.id}
              onClick={() => selectLesson(g.id)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-brand-600 dark:text-brand-400">Lesson {idx + 1}</span>
                {rec && (
                  <span className={`badge ${rec.best >= 4 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'}`}>
                    Best {rec.best}/{rec.total}
                  </span>
                )}
              </div>
              <div className="mt-1 text-sm font-bold">{g.title}</div>
              <div className="text-[11px] text-slate-500">{g.level}</div>
            </button>
          );
        })}
      </div>

      {/* Lesson detail + quiz */}
      <div className="space-y-4 lg:col-span-8">
        <div className="card p-5">
          <span className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
            {lesson.level}
          </span>
          <h2 className="mt-2 text-xl font-extrabold">{lesson.title}</h2>
          {state.profile.bilingual && (
            <p dir="rtl" className="mt-1 font-ar text-sm font-semibold text-brand-600 dark:text-brand-300">
              {lesson.arTitle}
            </p>
          )}
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed dark:bg-slate-950/60">
            <div className="font-bold">Core Rule:</div>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{lesson.rule}</p>
            {state.profile.bilingual && (
              <p dir="rtl" className="mt-2 font-ar text-sm text-indigo-700 dark:text-indigo-300">
                {lesson.arRule}
              </p>
            )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/20">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Natural Examples</div>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-800 dark:text-slate-200">
                {lesson.examples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-800/60 dark:bg-rose-950/20">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Common Traps to Kill</div>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-800 dark:text-slate-200">
                {lesson.mistakes.map((m, i) => (
                  <li key={i}>❌ {m}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Active Recall Quiz */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Active Recall Quiz ({lesson.quiz.length} Qs)</h3>
            {submitted && (
              <button onClick={() => { setAnswers({}); setSubmitted(false); }} className="btn-secondary px-3 py-1.5 text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            )}
          </div>

          <div className="mt-4 space-y-4">
            {lesson.quiz.map((q, qIdx) => {
              const userChoice = answers[qIdx];
              const isCorrect = userChoice === q.answer;
              return (
                <div key={qIdx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="text-sm font-semibold">
                    {qIdx + 1}. {q.q}
                  </div>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      let cls = 'border-slate-200 bg-white hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900';
                      if (submitted) {
                        if (oIdx === q.answer) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                        else if (oIdx === userChoice) cls = 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200';
                      } else if (userChoice === oIdx) {
                        cls = 'border-brand-500 bg-brand-50 dark:bg-brand-950/40';
                      }
                      return (
                        <button
                          key={oIdx}
                          disabled={submitted}
                          onClick={() => setAnswers((a) => ({ ...a, [qIdx]: oIdx }))}
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <div className={`mt-2.5 flex items-start gap-2 rounded-lg p-2.5 text-xs ${isCorrect ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200' : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200'}`}>
                      {isCorrect ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                      <span><strong>{isCorrect ? 'Correct!' : 'Wrong.'}</strong> {q.exp}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <button onClick={handleSubmit} className="btn-primary mt-4 w-full sm:w-auto">
              Check Grammar Answers
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function VocabSection({ state, updateState }) {
  const topics = ['All', ...new Set(VOCAB_ITEMS.map((v) => v.topic))];
  const [topic, setTopic] = useState('All');
  const [flashMode, setFlashMode] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const items = topic === 'All' ? VOCAB_ITEMS : VOCAB_ITEMS.filter((v) => v.topic === topic);
  const learnedCount = Object.values(state.vocabLearned || {}).filter(Boolean).length;

  const toggleLearned = (id) => {
    updateState((s) => ({
      ...s,
      vocabLearned: { ...s.vocabLearned, [id]: !s.vocabLearned?.[id] },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <button
              key={t}
              onClick={() => { setTopic(t); setCardIdx(0); setFlipped(false); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                topic === t
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {learnedCount}/{VOCAB_ITEMS.length} learned
          </span>
          <button onClick={() => setFlashMode((f) => !f)} className="btn-secondary px-3 py-1.5 text-xs">
            {flashMode ? 'List View' : 'Flashcard Mode'}
          </button>
        </div>
      </div>

      {flashMode ? (
        <div className="mx-auto max-w-lg">
          {items[cardIdx] && (
            <div className="card p-6 text-center">
              <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                {items[cardIdx].topic} · {cardIdx + 1}/{items.length}
              </span>
              <div className="mt-6 text-2xl font-extrabold">{items[cardIdx].phrase}</div>
              <button
                onClick={() => speakWord(items[cardIdx].phrase, 0.85)}
                className="btn-secondary mx-auto mt-3 px-3 py-1.5 text-xs"
              >
                <Volume2 className="h-3.5 w-3.5" /> Pronounce
              </button>

              {flipped ? (
                <div className="mt-6 space-y-2 rounded-2xl bg-slate-50 p-4 text-left dark:bg-slate-950/60">
                  <div dir="rtl" className="font-ar text-base font-bold text-brand-600 dark:text-brand-300">
                    {items[cardIdx].ar}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{items[cardIdx].example}</p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">Trap: {items[cardIdx].trap}</p>
                </div>
              ) : (
                <button onClick={() => setFlipped(true)} className="btn-primary mt-6 w-full">
                  Reveal Meaning & Example
                </button>
              )}

              <div className="mt-5 flex justify-between gap-2">
                <button
                  onClick={() => { setCardIdx((i) => (i - 1 + items.length) % items.length); setFlipped(false); }}
                  className="btn-secondary flex-1 text-xs"
                >
                  ← Prev
                </button>
                <button
                  onClick={() => toggleLearned(items[cardIdx].id)}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${
                    state.vocabLearned?.[items[cardIdx].id] ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-white'
                  }`}
                >
                  {state.vocabLearned?.[items[cardIdx].id] ? 'Learned ✓' : 'Mark Learned'}
                </button>
                <button
                  onClick={() => { setCardIdx((i) => (i + 1) % items.length); setFlipped(false); }}
                  className="btn-secondary flex-1 text-xs"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((v) => {
            const learned = !!state.vocabLearned?.[v.id];
            return (
              <div key={v.id} className={`card p-4 transition ${learned ? 'border-emerald-300 dark:border-emerald-800' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-brand-600 dark:text-brand-400">{v.topic}</span>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold">{v.phrase}</h3>
                      <button onClick={() => speakWord(v.phrase, 0.85)} className="text-slate-400 hover:text-brand-500" title="Listen">
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleLearned(v.id)}
                    className={`rounded-full p-1 ${learned ? 'text-emerald-500' : 'text-slate-300 hover:text-brand-500 dark:text-slate-600'}`}
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                </div>
                <div dir="rtl" className="mt-1 font-ar text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {v.ar}
                </div>
                <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                  “{v.example}”
                </p>
                <div className="mt-2 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  ⚠ {v.trap}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SpellingSection({ state, updateState }) {
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null); // null | { ok, word }

  const item = SPELLING_WORDS[idx];
  const masteredCount = Object.values(state.spellingMastered || {}).filter(Boolean).length;

  const check = (e) => {
    e?.preventDefault();
    const ok = input.trim().toLowerCase() === item.word.toLowerCase();
    setResult({ ok, word: item.word });
    if (ok) {
      updateState((s) => ({
        ...s,
        spellingMastered: { ...s.spellingMastered, [item.word]: true },
      }));
    }
  };

  const next = () => {
    setIdx((i) => (i + 1) % SPELLING_WORDS.length);
    setInput('');
    setResult(null);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="card p-6 lg:col-span-7">
        <div className="flex items-center justify-between">
          <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            Word {idx + 1} / {SPELLING_WORDS.length}
          </span>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Mastered: {masteredCount}/{SPELLING_WORDS.length}
          </span>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Listen carefully, then type the exact spelling. One single typo in IELTS Listening/Reading = 0 marks!
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => speakWord(item.word, 0.9)} className="btn-primary">
            <Volume2 className="h-4 w-4" /> Play Normal
          </button>
          <button onClick={() => speakWord(item.word, 0.55)} className="btn-secondary">
            <Volume2 className="h-4 w-4" /> Play Slow (0.55x)
          </button>
        </div>

        {state.profile.bilingual && (
          <div dir="rtl" className="mt-3 font-ar text-sm text-slate-500 dark:text-slate-400">
            المعنى: <strong className="text-slate-800 dark:text-slate-200">{item.ar}</strong>
          </div>
        )}

        <form onSubmit={check} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type the word you heard..."
            className="input-field font-mono text-base"
          />
          <button type="submit" className="btn-primary shrink-0">Check</button>
          <button type="button" onClick={next} className="btn-secondary shrink-0">Next →</button>
        </form>

        {result && (
          <div className={`mt-4 rounded-xl border p-4 text-sm ${result.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200' : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'}`}>
            <div className="font-bold">
              {result.ok ? `✅ EXACT! "${item.word}" mastered!` : `❌ Not quite. Correct spelling: "${item.word}"`}
            </div>
            <div className="mt-1 text-xs">Memory trick: {item.tip}</div>
            {!result.ok && input && (
              <div className="mt-2 font-mono text-xs">
                Character check:{' '}
                {item.word.split('').map((ch, i) => {
                  const match = input.trim().toLowerCase()[i] === ch.toLowerCase();
                  return (
                    <span key={i} className={`px-0.5 font-bold ${match ? 'text-emerald-600 dark:text-emerald-400' : 'bg-rose-200 text-rose-900 dark:bg-rose-800 dark:text-white'}`}>
                      {ch}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Word Grid */}
      <div className="card p-4 lg:col-span-5">
        <div className="text-sm font-bold">All 40 High-Risk IELTS Words</div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SPELLING_WORDS.map((w, i) => {
            const done = !!state.spellingMastered?.[w.word];
            return (
              <button
                key={w.word}
                onClick={() => { setIdx(i); setInput(''); setResult(null); }}
                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  i === idx
                    ? 'border-brand-500 bg-brand-600 text-white'
                    : done
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                }`}
              >
                {done ? '✓ ' : ''}#{i + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
