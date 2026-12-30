import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones, Play, Square, Upload, Clock, CheckCircle2, XCircle,
  AlertTriangle, Eye, EyeOff, RotateCcw, PlusCircle
} from 'lucide-react';
import { LISTENING_TESTS } from '../data/listeningTests.js';
import { gradeObjectiveQuestion, sectionRawToScaledBand, listeningRawToBand } from '../utils/scoring.js';
import { todayKey } from '../utils/storage.js';

export default function ListeningLab({ state, updateState }) {
  const [mode, setMode] = useState('builtin'); // 'builtin' | 'local'
  const [activeId, setActiveId] = useState(LISTENING_TESTS[0].id);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(0.95);
  const [currentLine, setCurrentLine] = useState(-1);
  const [elapsed, setElapsed] = useState(0);
  const [timerOn, setTimerOn] = useState(false);

  // Local Cambridge MP3 companion state
  const [localAudioUrl, setLocalAudioUrl] = useState(null);
  const [localFileName, setLocalFileName] = useState('');
  const [localAnswers, setLocalAnswers] = useState({});
  const [localRawInput, setLocalRawInput] = useState('');
  const [localLabel, setLocalLabel] = useState('Cam 15 - Test 1');
  const audioRef = useRef(null);

  const test = LISTENING_TESTS.find((t) => t.id === activeId) || LISTENING_TESTS[0];

  useEffect(() => {
    if (!timerOn) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [timerOn]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    };
  }, [localAudioUrl]);

  const stopAudio = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    setCurrentLine(-1);
  };

  const playTranscript = () => {
    if (!('speechSynthesis' in window)) {
      alert('Your browser does not support built-in Text-to-Speech. Use Chrome/Edge or load a local Cambridge MP3.');
      return;
    }
    stopAudio();
    setIsPlaying(true);
    setTimerOn(true);
    const voices = window.speechSynthesis.getVoices();
    const gbVoices = voices.filter((v) => /en[-_](GB|AU|IE|US)/i.test(v.lang));
    const maleVoice = gbVoices.find((v) => /male|daniel|david|george|ryan/i.test(v.name)) || gbVoices[0];
    const femaleVoice = gbVoices.find((v) => /female|susan|kate|serena|hazel|libby|samantha/i.test(v.name)) || gbVoices[1] || gbVoices[0];

    let idx = 0;
    const speakNext = () => {
      if (idx >= test.transcript.length) {
        setIsPlaying(false);
        setCurrentLine(-1);
        return;
      }
      const line = test.transcript[idx];
      setCurrentLine(idx);
      const u = new SpeechSynthesisUtterance(line.text);
      u.lang = 'en-GB';
      u.rate = speed;
      u.voice = /caller|maya|female|receptionist/i.test(line.speaker) && !/receptionist/i.test(line.speaker)
        ? femaleVoice || null
        : /tutor|caller/i.test(line.speaker)
          ? femaleVoice || null
          : maleVoice || null;
      u.onend = () => {
        idx += 1;
        setTimeout(speakNext, 350);
      };
      u.onerror = () => {
        setIsPlaying(false);
        setCurrentLine(-1);
      };
      window.speechSynthesis.speak(u);
    };
    speakNext();
  };

  const handleSubmit = () => {
    stopAudio();
    setTimerOn(false);
    let raw = 0;
    const results = {};
    test.questions.forEach((q) => {
      const r = gradeObjectiveQuestion(q, answers[q.id]);
      results[q.id] = r;
      if (r.correct) raw += 1;
    });
    const band = sectionRawToScaledBand(raw, test.questions.length, 'listening');
    setSubmitted(true);
    setShowTranscript(true);

    updateState((s) => ({
      ...s,
      listeningAttempts: [
        {
          id: `lis-${Date.now()}`,
          testId: test.id,
          title: test.title,
          raw,
          total: test.questions.length,
          band,
          date: new Date().toISOString(),
        },
        ...(s.listeningAttempts || []),
      ].slice(0, 40),
    }));
  };

  const addWrongToErrorLog = (q) => {
    updateState((s) => ({
      ...s,
      errorLog: [
        {
          id: `err-${Date.now()}-${q.id}`,
          date: todayKey(),
          skill: 'Listening',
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

  const handleLocalFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    setLocalAudioUrl(URL.createObjectURL(file));
    setLocalFileName(file.name);
  };

  const saveLocalScore = () => {
    const raw = Number(localRawInput);
    if (isNaN(raw) || raw < 0 || raw > 40) return;
    const band = listeningRawToBand(raw);
    updateState((s) => ({
      ...s,
      listeningAttempts: [
        {
          id: `lis-loc-${Date.now()}`,
          testId: localLabel,
          title: `${localLabel} (Local Cambridge)`,
          raw,
          total: 40,
          band,
          date: new Date().toISOString(),
        },
        ...(s.listeningAttempts || []),
      ].slice(0, 40),
    }));
    setLocalRawInput('');
    alert(`Saved! ${raw}/40 = Band ${band.toFixed(1)}`);
  };

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Listening Lab & Simulator</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Practice with built-in audio transcripts OR attach your own Cambridge 15–20 MP3 files locally (never uploaded).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { stopAudio(); setMode('builtin'); }}
            className={mode === 'builtin' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            Built-in Drills (4)
          </button>
          <button
            onClick={() => { stopAudio(); setMode('local'); }}
            className={mode === 'local' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            <Upload className="h-3.5 w-3.5" /> Local Cam 15–20 MP3
          </button>
        </div>
      </div>

      {mode === 'local' ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="card space-y-4 p-5 lg:col-span-5">
            <h2 className="text-base font-bold">Load Cambridge 15–20 Audio (Offline!)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Extract your zip once on PC or phone, then select any MP3 (e.g. <code>Cam 15 Test 1 Part 1.mp3</code>). It plays directly in your browser with speed controls!
            </p>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 p-6 text-center transition hover:border-brand-500 dark:border-brand-800 dark:bg-brand-950/20">
              <Upload className="h-8 w-8 text-brand-500" />
              <span className="mt-2 text-sm font-bold text-brand-700 dark:text-brand-300">
                {localFileName || 'Choose MP3 / M4A / WAV from device'}
              </span>
              <input type="file" accept="audio/*" onChange={handleLocalFile} className="hidden" />
            </label>

            {localAudioUrl && (
              <div className="space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
                <audio ref={audioRef} controls src={localAudioUrl} className="w-full" />
                <div className="flex flex-wrap gap-2">
                  {[0.75, 1, 1.15, 1.25].map((r) => (
                    <button
                      key={r}
                      onClick={() => { if (audioRef.current) audioRef.current.playbackRate = r; }}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      {r}x
                    </button>
                  ))}
                  <button onClick={() => { if (audioRef.current) audioRef.current.currentTime -= 5; }} className="btn-secondary px-2.5 py-1 text-xs">
                    -5s
                  </button>
                  <button onClick={() => { if (audioRef.current) audioRef.current.currentTime += 5; }} className="btn-secondary px-2.5 py-1 text-xs">
                    +5s
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="text-xs font-bold">Log Official /40 Score → Band</div>
              <input value={localLabel} onChange={(e) => setLocalLabel(e.target.value)} className="input-field" placeholder="e.g. Cam 16 - Test 2" />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  max="40"
                  value={localRawInput}
                  onChange={(e) => setLocalRawInput(e.target.value)}
                  className="input-field"
                  placeholder="Raw score (0-40)"
                />
                <button onClick={saveLocalScore} className="btn-primary shrink-0">Save Band</button>
              </div>
            </div>
          </div>

          {/* 40-question clean answer sheet */}
          <div className="card p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">40-Question Digital Answer Sheet</h2>
              <button onClick={() => setLocalAnswers({})} className="btn-secondary px-2.5 py-1 text-xs">Clear</button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => (
                <div key={n} className="flex items-center gap-1.5">
                  <span className="w-6 text-right text-[11px] font-bold text-slate-400">{n}.</span>
                  <input
                    value={localAnswers[n] || ''}
                    onChange={(e) => setLocalAnswers((a) => ({ ...a, [n]: e.target.value }))}
                    className="input-field py-1.5 text-xs"
                    placeholder="Ans"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Test Picker */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {LISTENING_TESTS.map((t) => (
              <button
                key={t.id}
                onClick={() => { stopAudio(); setActiveId(t.id); setAnswers({}); setSubmitted(false); setShowTranscript(false); setElapsed(0); setTimerOn(false); }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  t.id === activeId
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="text-[11px] font-bold text-sky-600 dark:text-sky-400">{t.level}</div>
                <div className="mt-1 text-sm font-bold">{t.title}</div>
                <div className="mt-1 text-[11px] text-slate-500">{t.questions.length} Qs · {t.typesCovered.join(', ')}</div>
              </button>
            ))}
          </div>

          {/* Audio Player Bar */}
          <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {!isPlaying ? (
                <button onClick={playTranscript} className="btn-primary text-xs">
                  <Play className="h-4 w-4" /> Play Audio (TTS)
                </button>
              ) : (
                <button onClick={stopAudio} className="btn-danger text-xs">
                  <Square className="h-4 w-4" /> Stop
                </button>
              )}
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {[0.75, 0.95, 1.15].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`rounded-lg px-2 py-1 text-xs font-semibold ${speed === s ? 'bg-white text-brand-600 shadow dark:bg-slate-900' : 'text-slate-500'}`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
              <button onClick={() => setShowTranscript((v) => !v)} className="btn-secondary px-3 py-2 text-xs">
                {showTranscript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showTranscript ? 'Hide Transcript' : 'Transcript'}
              </button>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold dark:bg-slate-800">
              <Clock className="h-3.5 w-3.5 text-brand-500" />
              {formatTime(elapsed)}
            </div>
          </div>

          {/* Optional SVG Map for Part 2 */}
          {test.hasMap && <RiversideMapSVG />}

          {/* Transcript Viewer */}
          {showTranscript && (
            <div className="card space-y-2 p-4">
              <div className="text-xs font-bold uppercase text-slate-500">Audio Transcript</div>
              {test.transcript.map((line, i) => (
                <div
                  key={i}
                  className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                    currentLine === i
                      ? 'bg-brand-100 font-semibold text-brand-900 dark:bg-brand-900/40 dark:text-brand-100'
                      : 'bg-slate-50 text-slate-700 dark:bg-slate-950/60 dark:text-slate-300'
                  }`}
                >
                  <strong className="text-brand-600 dark:text-brand-400">{line.speaker}:</strong> {line.text}
                </div>
              ))}
            </div>
          )}

          {/* Questions */}
          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">{test.title}</h2>
              {test.wordLimitLabel && <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{test.wordLimitLabel}</span>}
            </div>

            <div className="mt-4 space-y-4">
              {test.questions.map((q, idx) => {
                const res = submitted ? gradeObjectiveQuestion(q, answers[q.id]) : null;
                return (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        Q{idx + 1} · {q.type}
                      </span>
                      {q.maxWords && (
                        <span className="text-[11px] font-semibold text-slate-400">Max {q.maxWords} word(s)</span>
                      )}
                    </div>
                    <div className="mt-2 text-sm font-semibold">{q.prompt}</div>

                    {q.options ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {q.options.map((opt) => {
                          const val = opt.split('.')[0].trim();
                          const selected = answers[q.id] === val || answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              disabled={submitted}
                              onClick={() => setAnswers((a) => ({ ...a, [q.id]: q.type === 'Map Labeling' ? opt : val }))}
                              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                selected
                                  ? 'border-brand-500 bg-brand-600 text-white'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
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
                        placeholder="Type your exact answer..."
                        className="input-field mt-2.5 max-w-sm"
                      />
                    )}

                    {submitted && res && (
                      <div className={`mt-3 space-y-1.5 rounded-xl p-3 text-xs ${res.correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200'}`}>
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            {res.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                            {res.correct ? 'CORRECT' : res.limitError ? 'WORD LIMIT PENALTY' : res.nearMiss ? 'CLOSE (SPELLING ERROR = 0!)' : 'WRONG'}
                            {!res.correct && ` — Right Answer: ${Array.isArray(q.answer) ? q.answer[0] : q.answer}`}
                          </span>
                          {!res.correct && (
                            <button onClick={() => addWrongToErrorLog(q)} className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-bold text-slate-800 hover:bg-white dark:bg-slate-900 dark:text-slate-100">
                              <PlusCircle className="h-3 w-3" /> Log Error
                            </button>
                          )}
                        </div>
                        {res.limitError && <div className="font-semibold text-amber-700 dark:text-amber-300">⚠ {res.limitError}</div>}
                        <div><strong>Transcript proof:</strong> “{q.quote}”</div>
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
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {!submitted ? (
                <button onClick={handleSubmit} className="btn-primary">
                  <Headphones className="h-4 w-4" /> Submit & Grade Listening
                </button>
              ) : (
                <>
                  <div className="text-sm font-extrabold">
                    Score:{' '}
                    {test.questions.filter((q) => gradeObjectiveQuestion(q, answers[q.id]).correct).length} / {test.questions.length}
                    {' · '}
                    Est. Band:{' '}
                    <span className="text-brand-600 dark:text-brand-400">
                      {sectionRawToScaledBand(
                        test.questions.filter((q) => gradeObjectiveQuestion(q, answers[q.id]).correct).length,
                        test.questions.length,
                        'listening'
                      ).toFixed(1)}
                    </span>
                  </div>
                  <button
                    onClick={() => { setAnswers({}); setSubmitted(false); setElapsed(0); setShowTranscript(false); }}
                    className="btn-secondary text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retry Set
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RiversideMapSVG() {
  return (
    <div className="card p-4">
      <div className="mb-2 text-xs font-bold uppercase text-slate-500">Map — Riverside Park (Compass: N ↑)</div>
      <svg viewBox="0 0 600 320" className="mx-auto w-full max-w-2xl rounded-xl border border-slate-200 bg-emerald-50 dark:border-slate-800 dark:bg-slate-950">
        {/* River */}
        <path d="M0 40 Q150 65 300 40 T600 45 L600 0 L0 0 Z" fill="#38bdf8" opacity="0.6" />
        <text x="80" y="25" fill="#0c4a6e" fontSize="13" fontWeight="700">RIVER</text>
        {/* Bridge */}
        <rect x="278" y="0" width="44" height="58" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
        <text x="300" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">Bridge</text>
        {/* Paths */}
        <line x1="300" y1="58" x2="300" y2="285" stroke="#94a3b8" strokeWidth="14" strokeLinecap="round" />
        <line x1="80" y1="255" x2="520" y2="255" stroke="#94a3b8" strokeWidth="12" strokeLinecap="round" />
        {/* Fountain */}
        <circle cx="300" cy="175" r="28" fill="#bae6fd" stroke="#0284c7" strokeWidth="3" />
        <text x="300" y="179" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">Fountain</text>
        {/* Main Gate */}
        <rect x="245" y="275" width="110" height="32" rx="6" fill="#0f172a" />
        <text x="300" y="295" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">MAIN GATE</text>
        {/* Car Park */}
        <rect x="395" y="268" width="100" height="38" rx="6" fill="#e2e8f0" stroke="#64748b" />
        <text x="445" y="291" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">Car Park</text>
        {/* Compass */}
        <g transform="translate(552, 85)">
          <circle r="20" fill="#ffffff" stroke="#475569" />
          <text y="-7" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ef4444">N</text>
          <text y="14" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">S</text>
          <text x="11" y="4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">E</text>
          <text x="-11" y="4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">W</text>
        </g>
        {/* Locations A, B, C, D */}
        <g>
          <rect x="145" y="140" width="90" height="48" rx="10" fill="#4f46e5" />
          <text x="190" y="170" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">A</text>
        </g>
        <g>
          <rect x="360" y="64" width="90" height="46" rx="10" fill="#4f46e5" />
          <text x="405" y="93" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">B</text>
        </g>
        <g>
          <rect x="468" y="175" width="90" height="54" rx="10" fill="#4f46e5" />
          <text x="513" y="208" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">C</text>
        </g>
        <g>
          <rect x="40" y="232" width="88" height="54" rx="10" fill="#4f46e5" />
          <text x="84" y="265" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">D</text>
        </g>
      </svg>
    </div>
  );
}
