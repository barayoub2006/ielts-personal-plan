import React, { useEffect, useRef, useState } from 'react';
import {
  Mic, Square, Volume2, Clock, Copy, Check, RotateCcw, Sparkles, ArrowRight
} from 'lucide-react';
import { SPEAKING_SIMULATIONS } from '../data/writingSpeaking.js';
import { analyzeSpeakingTranscript, buildExaminerPromptSpeaking } from '../utils/scoring.js';

function speakQuestion(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

export default function SpeakingStudio({ state, updateState }) {
  const [simIdx, setSimIdx] = useState(0);
  const sim = SPEAKING_SIMULATIONS[simIdx];

  // Stages: 'intro' | 'part1' | 'part2_prep' | 'part2_speak' | 'part3' | 'report'
  const [stage, setStage] = useState('intro');
  const [p1Idx, setP1Idx] = useState(0);
  const [p3Idx, setP3Idx] = useState(0);

  const [p1Answers, setP1Answers] = useState([]);
  const [p2Notes, setP2Notes] = useState('');
  const [p2Text, setP2Text] = useState('');
  const [p2Seconds, setP2Seconds] = useState(0);
  const [p3Answers, setP3Answers] = useState([]);
  const [draft, setDraft] = useState('');

  const [countdown, setCountdown] = useState(60);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [report, setReport] = useState(null);
  const [copied, setCopied] = useState(false);

  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const recRef = useRef(null);

  useEffect(() => {
    if (stage === 'part2_prep') {
      const id = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(id);
            setStage('part2_speak');
            setP2Seconds(0);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => clearInterval(id);
    }
    if (stage === 'part2_speak') {
      const id = setInterval(() => setP2Seconds((s) => s + 1), 1000);
      return () => clearInterval(id);
    }
  }, [stage]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      stopMic();
    };
  }, [audioUrl]);

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);

      // Optional live Speech-to-Text (Chrome / Edge / Android)
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        const sr = new SR();
        sr.lang = 'en-US';
        sr.continuous = true;
        sr.interimResults = false;
        sr.onresult = (ev) => {
          let added = '';
          for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
            if (ev.results[i].isFinal) added += ev.results[i][0].transcript + ' ';
          }
          if (added) setDraft((d) => `${d}${added}`);
        };
        sr.start();
        recRef.current = sr;
      }
    } catch {
      alert('Microphone permission denied or unsupported. You can still type your spoken answers below.');
    }
  };

  const stopMic = () => {
    try { recRef.current?.stop(); } catch {}
    try {
      if (mediaRef.current && mediaRef.current.state !== 'inactive') mediaRef.current.stop();
    } catch {}
    setRecording(false);
  };

  const beginExam = () => {
    setP1Idx(0);
    setP3Idx(0);
    setP1Answers([]);
    setP2Notes('');
    setP2Text('');
    setP3Answers([]);
    setDraft('');
    setReport(null);
    setStage('part1');
    speakQuestion(sim.part1[0].question);
  };

  const nextPart1 = () => {
    stopMic();
    const entry = { question: sim.part1[p1Idx].question, text: draft.trim() };
    const updated = [...p1Answers, entry];
    setP1Answers(updated);
    setDraft('');
    if (p1Idx + 1 < sim.part1.length) {
      const next = p1Idx + 1;
      setP1Idx(next);
      speakQuestion(sim.part1[next].question);
    } else {
      setCountdown(60);
      setStage('part2_prep');
      speakQuestion('That is the end of Part 1. Now you have one minute to prepare your Part 2 talk.');
    }
  };

  const finishPart2 = () => {
    stopMic();
    setP2Text(draft.trim());
    setDraft('');
    setP3Idx(0);
    setStage('part3');
    speakQuestion(sim.part3[0]);
  };

  const nextPart3 = () => {
    stopMic();
    const entry = { question: sim.part3[p3Idx], text: draft.trim() };
    const updated = [...p3Answers, entry];
    setP3Answers(updated);
    setDraft('');
    if (p3Idx + 1 < sim.part3.length) {
      const next = p3Idx + 1;
      setP3Idx(next);
      speakQuestion(sim.part3[next]);
    } else {
      const res = analyzeSpeakingTranscript(p1Answers, p2Text, p2Seconds, updated);
      setReport(res);
      setStage('report');
      updateState((s) => ({
        ...s,
        speakingSessions: [
          {
            id: `spk-${Date.now()}`,
            topic: sim.title,
            p2Words: res.p2Words,
            scores: res.scores,
            date: new Date().toISOString(),
          },
          ...(s.speakingSessions || []),
        ].slice(0, 30),
      }));
    }
  };

  const copyPrompt = async () => {
    const prompt = buildExaminerPromptSpeaking(p1Answers, sim.cueCard, p2Text, p3Answers);
    await navigator.clipboard.writeText(prompt).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Speaking Studio (Strict 3-Part Mock)</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            One question at a time · ZERO praise between answers · Real mic recording & live transcript · Strict report ONLY after Part 3!
          </p>
        </div>
        <div className="flex gap-2">
          {SPEAKING_SIMULATIONS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => { stopMic(); setSimIdx(i); setStage('intro'); setReport(null); }}
              className={simIdx === i ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            >
              Mock {i + 1}
            </button>
          ))}
        </div>
      </div>

      {stage === 'intro' && (
        <div className="card space-y-4 p-6">
          <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            Full 11–14 Min Exam Protocol
          </span>
          <h2 className="text-xl font-extrabold">{sim.title}</h2>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>• <strong>Part 1:</strong> {sim.part1.length} personal questions — one at a time, NO feedback until the end.</li>
            <li>• <strong>Part 2:</strong> Cue card with 1:00 prep timer + 2:00 uninterrupted speaking timer.</li>
            <li>• <strong>Part 3:</strong> {sim.part3.length} abstract discussion questions.</li>
            <li>• <strong>Strict Scoring:</strong> FC, LR & GRA estimated after Part 3 (Pronunciation self-checked via audio replay).</li>
          </ul>
          <button onClick={beginExam} className="btn-primary">
            <Mic className="h-4 w-4" /> Start Strict Speaking Exam
          </button>
        </div>
      )}

      {stage === 'part1' && (
        <div className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="badge bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
              Part 1 · Q{p1Idx + 1} / {sim.part1.length} ({sim.part1[p1Idx].topic})
            </span>
            <button onClick={() => speakQuestion(sim.part1[p1Idx].question)} className="btn-secondary px-3 py-1 text-xs">
              <Volume2 className="h-3.5 w-3.5" /> Repeat
            </button>
          </div>
          <div className="text-xl font-bold">{sim.part1[p1Idx].question}</div>
          <p className="text-xs text-slate-500">Strict mode: answer naturally (2–3 sentences). No feedback is shown until Part 3 ends.</p>

          <RecorderControls recording={recording} startMic={startMic} stopMic={stopMic} audioUrl={audioUrl} />
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            placeholder="Your speech transcript appears here automatically (Chrome/Edge/Android) — or type your answer..."
            className="input-field"
          />
          <button onClick={nextPart1} className="btn-primary">
            {p1Idx + 1 < sim.part1.length ? 'Next Question' : 'Move to Part 2 Cue Card'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {stage === 'part2_prep' && (
        <div className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              Part 2 · 1-Minute Preparation
            </span>
            <span className="font-mono text-xl font-extrabold text-amber-500">{fmt(countdown)}</span>
          </div>
          <CueCardBox card={sim.cueCard} />
          <textarea
            value={p2Notes}
            onChange={(e) => setP2Notes(e.target.value)}
            rows={4}
            placeholder="Write KEYWORDS only (never full sentences)..."
            className="input-field"
          />
          <button onClick={() => { setStage('part2_speak'); setP2Seconds(0); }} className="btn-primary">
            Skip Prep & Start 2-Min Talk Now <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {stage === 'part2_speak' && (
        <div className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
              Part 2 · Speak Uninterrupted (Target: 2:00)
            </span>
            <span className={`font-mono text-xl font-extrabold ${p2Seconds >= 120 ? 'text-emerald-500' : ''}`}>
              <Clock className="mr-1 inline h-4 w-4" /> {fmt(p2Seconds)}
            </span>
          </div>
          <CueCardBox card={sim.cueCard} />
          {p2Notes && <div className="rounded-lg bg-slate-100 p-2.5 text-xs dark:bg-slate-800"><strong>Your notes:</strong> {p2Notes}</div>}
          <RecorderControls recording={recording} startMic={startMic} stopMic={stopMic} audioUrl={audioUrl} />
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            placeholder="Live transcript / notes of your 2-minute talk..."
            className="input-field"
          />
          <button onClick={finishPart2} className="btn-primary">
            Finish Part 2 → Start Part 3 <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {stage === 'part3' && (
        <div className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="badge bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
              Part 3 · Abstract Discussion · Q{p3Idx + 1} / {sim.part3.length}
            </span>
            <button onClick={() => speakQuestion(sim.part3[p3Idx])} className="btn-secondary px-3 py-1 text-xs">
              <Volume2 className="h-3.5 w-3.5" /> Repeat
            </button>
          </div>
          <div className="text-xl font-bold">{sim.part3[p3Idx]}</div>
          <p className="text-xs text-slate-500">Push "WHY?" + concrete society example (avoid talking only about yourself).</p>
          <RecorderControls recording={recording} startMic={startMic} stopMic={stopMic} audioUrl={audioUrl} />
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            placeholder="Your transcript or written response..."
            className="input-field"
          />
          <button onClick={nextPart3} className="btn-primary">
            {p3Idx + 1 < sim.part3.length ? 'Next Part 3 Question' : 'End Exam & Reveal Strict Report'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {stage === 'report' && report && (
        <div className="space-y-4">
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">Strict Post-Exam Speaking Report</h2>
                <p className="text-xs text-slate-500">Pronunciation is intentionally marked N/A (replay your audio to judge clarity/intonation honestly).</p>
              </div>
              <div className="rounded-2xl bg-slate-900 px-4 py-2 text-center text-white dark:bg-brand-600">
                <div className="text-[10px] font-bold uppercase opacity-80">Partial Band</div>
                <div className="text-2xl font-extrabold">{report.scores.overallPartial.toFixed(1)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-950"><div className="text-[11px] font-bold text-slate-500">Fluency</div><div className="text-xl font-extrabold">{report.scores.fluency.toFixed(1)}</div></div>
              <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-950"><div className="text-[11px] font-bold text-slate-500">Vocabulary</div><div className="text-xl font-extrabold">{report.scores.vocab.toFixed(1)}</div></div>
              <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-950"><div className="text-[11px] font-bold text-slate-500">Grammar</div><div className="text-xl font-extrabold">{report.scores.grammar.toFixed(1)}</div></div>
              <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-950"><div className="text-[11px] font-bold text-slate-500">Pronunc.</div><div className="text-xl font-extrabold">Self</div></div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Total Words: <strong>{report.wordCount}</strong></div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Part 2 WPM: <strong>{report.p2Wpm || '—'}</strong></div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Fillers (um/like): <strong>{report.fillerCount}</strong></div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Short P1 (&lt;10w): <strong>{report.shortPart1Count}</strong></div>
            </div>

            {report.grammarIssues.length > 0 && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs dark:bg-rose-950/30">
                <div className="font-bold text-rose-700 dark:text-rose-300">Repeated Grammar Mistakes</div>
                <ul className="mt-1 space-y-1">
                  {report.grammarIssues.map((g, i) => <li key={i}>• <strong>{g.issue}</strong> → {g.fix}</li>)}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800 dark:bg-emerald-950/20">
              <div className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" /> Band 7.5+ Upgraded Part 2 Sample
              </div>
              <p className="mt-1.5 leading-relaxed">{sim.cueCard.sampleUpgrade}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={copyPrompt} className="btn-primary text-xs">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Full Transcript for AI Examiner'}
              </button>
              <button onClick={() => setStage('intro')} className="btn-secondary text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> New Mock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CueCardBox({ card }) {
  return (
    <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-5 dark:border-indigo-800 dark:bg-indigo-950/30">
      <div className="text-base font-extrabold">{card.title}</div>
      <div className="mt-2 text-xs font-semibold text-slate-500">You should say:</div>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {card.bullets.map((b) => <li key={b}>{b}</li>)}
      </ul>
    </div>
  );
}

function RecorderControls({ recording, startMic, stopMic, audioUrl }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {!recording ? (
        <button onClick={startMic} className="btn-secondary border-rose-300 text-xs text-rose-600 dark:border-rose-800 dark:text-rose-400">
          <Mic className="h-4 w-4" /> Record Mic + Auto-Transcribe
        </button>
      ) : (
        <button onClick={stopMic} className="btn-danger animate-pulse text-xs">
          <Square className="h-4 w-4" /> Stop Recording
        </button>
      )}
      {audioUrl && <audio controls src={audioUrl} className="h-9 max-w-full" />}
    </div>
  );
}
