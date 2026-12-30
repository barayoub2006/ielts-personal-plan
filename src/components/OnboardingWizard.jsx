import React, { useState } from 'react';
import {
  ArrowRight, ArrowLeft, Target, Calendar, GraduationCap, AlertTriangle,
  Clock, Sparkles, CheckCircle2, Rocket, HelpCircle, Globe2
} from 'lucide-react';
import {
  WEAK_AREA_OPTIONS,
  DIAGNOSTIC_QUIZ,
  estimateBandFromDiagnostic,
  evaluateFeasibility,
  generatePersonalizedPlan,
  defaultFutureDate,
} from '../utils/planGenerator.js';

const BAND_OPTIONS = [3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0];
const TARGET_OPTIONS = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5];
const DAILY_OPTIONS = [
  { min: 30, label: '30 min', desc: 'Light / Busy schedule' },
  { min: 45, label: '45 min', desc: 'Steady short daily' },
  { min: 60, label: '1 hour', desc: 'Balanced' },
  { min: 90, label: '1.5 hours', desc: 'Focused' },
  { min: 120, label: '2 hours', desc: 'Recommended' },
  { min: 180, label: '3 hours', desc: 'Intensive' },
  { min: 240, label: '4 hours', desc: 'Full-time sprint' },
];
const SKILLS = [
  { id: 'Listening', ar: 'الاستماع' },
  { id: 'Reading', ar: 'القراءة' },
  { id: 'Writing', ar: 'الكتابة' },
  { id: 'Speaking', ar: 'المحادثة' },
];
const REST_DAYS = [
  { id: 'fri', label: 'Friday' },
  { id: 'sat', label: 'Saturday' },
  { id: 'sun', label: 'Sunday' },
  { id: 'none', label: 'No rest day' },
];

export default function OnboardingWizard({ initialProfile, onComplete, onCancel }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: initialProfile?.name || '',
    module: initialProfile?.module || 'Academic',
    goalReason: initialProfile?.goalReason || 'University',
    bilingual: initialProfile?.bilingual !== false,
    targetBand: initialProfile?.targetBand || 6.5,
    targetDate: initialProfile?.targetDate || defaultFutureDate(45),
    currentBand: initialProfile?.currentBand || 4.5,
    skillBands: initialProfile?.skillBands || { Listening: 4.5, Reading: 4.5, Writing: 4.0, Speaking: 4.5 },
    weakSkills: initialProfile?.weakSkills || ['Writing', 'Reading'],
    weakAreas: initialProfile?.weakAreas || ['grammar', 'vocab', 'r-tfng', 'w-task2'],
    dailyMinutes: initialProfile?.dailyMinutes || 120,
    restDay: initialProfile?.restDay || 'fri',
    resources: initialProfile?.resources || 'cambridge',
  });

  // Optional 1-minute mini diagnostic quiz
  const [showDiag, setShowDiag] = useState(false);
  const [diagAns, setDiagAns] = useState({});
  const [diagResult, setDiagResult] = useState(null);

  const toggleArr = (field, id) => {
    setForm((f) => {
      const exists = f[field].includes(id);
      const next = exists ? f[field].filter((x) => x !== id) : [...f[field], id];
      return { ...f, [field]: next };
    });
  };

  const applyPresetDays = (daysAhead) => {
    setForm((f) => ({ ...f, targetDate: defaultFutureDate(daysAhead) }));
  };

  const runDiagnostic = () => {
    const res = estimateBandFromDiagnostic(diagAns);
    setDiagResult(res);
    setForm((f) => ({
      ...f,
      currentBand: res.band,
      skillBands: { Listening: res.band, Reading: res.band, Writing: Math.max(3.0, res.band - 0.5), Speaking: res.band },
    }));
  };

  const feasibility = evaluateFeasibility(form);
  const previewPlan = step === 6 ? generatePersonalizedPlan(form) : null;

  const finish = () => {
    const finalPlan = generatePersonalizedPlan(form);
    onComplete(form, finalPlan);
  };

  const stepsMeta = [
    { num: 1, label: 'You', icon: Globe2 },
    { num: 2, label: 'Goal & Date', icon: Target },
    { num: 3, label: 'Level', icon: GraduationCap },
    { num: 4, label: 'Weak Areas', icon: AlertTriangle },
    { num: 5, label: 'Daily Time', icon: Clock },
    { num: 6, label: 'Your Plan', icon: Sparkles },
  ];

  const feasStyle =
    feasibility.color === 'rose'
      ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100'
      : feasibility.color === 'amber'
        ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100'
        : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 px-4 py-6 text-white sm:py-10">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-sm font-extrabold text-slate-950 shadow-lg">
              AI
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight">IELTS Personal AI</div>
              <div className="text-xs text-sky-200/80">
                {form.bilingual ? 'أجب على الأسئلة باش نبني لك خطة مفصّلة على مقاسك!' : 'Build your custom roadmap in 60 seconds'}
              </div>
            </div>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
              Cancel
            </button>
          )}
        </div>

        {/* Step Progress Strip */}
        <div className="mb-6 grid grid-cols-6 gap-1.5">
          {stepsMeta.map((s) => (
            <button
              key={s.num}
              onClick={() => s.num < step && setStep(s.num)}
              className={`rounded-xl px-1.5 py-2 text-center transition ${
                s.num === step
                  ? 'bg-sky-500 text-slate-950 shadow-lg'
                  : s.num < step
                    ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35'
                    : 'bg-white/5 text-slate-400'
              }`}
            >
              <s.icon className="mx-auto h-4 w-4" />
              <div className="mt-1 hidden text-[10px] font-bold sm:block">{s.label}</div>
            </button>
          ))}
        </div>

        {/* Card Body */}
        <div className="rounded-3xl border border-white/15 bg-white p-5 text-slate-900 shadow-2xl sm:p-8 dark:bg-slate-900 dark:text-slate-100">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold">Welcome! Tell us about yourself</h1>
                {form.bilingual && (
                  <p dir="rtl" className="mt-1 font-ar text-sm text-sky-600 dark:text-sky-400">
                    مرحباً! واش اسمك، وشمن نوع امتحان IELTS تحتاج، وعلاش راك تجوّز فيه؟
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Your Name (optional)</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ayoub, Sarah, Karim..."
                  className="input-field text-base"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Which IELTS Module?</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'Academic', title: 'Academic', desc: 'University / Masters / Studies', ar: 'للدراسة والجامعة' },
                    { id: 'General', title: 'General Training', desc: 'Work / Immigration / Visa', ar: 'للعمل والهجرة' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setForm({ ...form, module: m.id })}
                      className={`rounded-2xl border-2 p-4 text-left transition ${
                        form.module === m.id
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800'
                      }`}
                    >
                      <div className="text-sm font-extrabold">{m.title}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{m.desc}</div>
                      {form.bilingual && <div dir="rtl" className="mt-1 font-ar text-[11px] font-semibold text-sky-600 dark:text-sky-400">{m.ar}</div>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Main Goal</label>
                  <select
                    value={form.goalReason}
                    onChange={(e) => setForm({ ...form, goalReason: e.target.value })}
                    className="input-field"
                  >
                    <option value="University">University / Scholarship</option>
                    <option value="Immigration">Immigration / PR</option>
                    <option value="Work">Job / Professional License</option>
                    <option value="Self">Personal English Improvement</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Helper Language</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setForm({ ...form, bilingual: true })}
                      className={`flex-1 rounded-xl border py-2.5 text-xs font-bold ${form.bilingual ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                    >
                      EN + عربي
                    </button>
                    <button
                      onClick={() => setForm({ ...form, bilingual: false })}
                      className={`flex-1 rounded-xl border py-2.5 text-xs font-bold ${!form.bilingual ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                    >
                      English Only
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold">Target Band & Exam Date</h1>
                {form.bilingual && (
                  <p dir="rtl" className="mt-1 font-ar text-sm text-sky-600 dark:text-sky-400">
                    شحال تحب تجيب في الـ IELTS؟ ووقتاش موعد الامتحان تاعك؟
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Target Overall Band</label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {TARGET_OPTIONS.map((b) => (
                    <button
                      key={b}
                      onClick={() => setForm({ ...form, targetBand: b })}
                      className={`rounded-xl border-2 py-2.5 text-sm font-extrabold transition ${
                        form.targetBand === b
                          ? 'border-sky-500 bg-sky-500 text-white shadow'
                          : 'border-slate-200 hover:border-sky-400 dark:border-slate-800'
                      }`}
                    >
                      {b.toFixed(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
                  <Calendar className="mr-1 inline h-3.5 w-3.5" /> Exam Date
                </label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                  className="input-field max-w-xs text-base font-bold"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[14, 30, 45, 60, 90].map((d) => (
                    <button
                      key={d}
                      onClick={() => applyPresetDays(d)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:border-sky-500 dark:border-slate-700"
                    >
                      In {d} days
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
                Your custom plan will span <strong>{feasibility.totalDays} days</strong> targeting Band{' '}
                <strong>{form.targetBand.toFixed(1)}</strong> ({form.module}).
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-extrabold">What is your CURRENT level?</h1>
                  {form.bilingual && (
                    <p dir="rtl" className="mt-1 font-ar text-sm text-sky-600 dark:text-sky-400">
                      واش هو مستواك الحالي في الإنجليزية؟ ولا دير اختبار 1 دقيقة باش نقدّرو مستواك!
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setShowDiag((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <HelpCircle className="h-4 w-4" />
                  {showDiag ? 'Hide Mini-Test' : 'I don’t know → 1-Min Test'}
                </button>
              </div>

              {showDiag && (
                <div className="space-y-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 dark:border-amber-600/50 dark:bg-amber-950/30">
                  <div className="text-xs font-extrabold uppercase text-amber-800 dark:text-amber-300">
                    Quick Level Estimator (5 Questions — No Google!)
                  </div>
                  {DIAGNOSTIC_QUIZ.map((q, idx) => (
                    <div key={idx} className="space-y-1.5 rounded-xl bg-white p-3 dark:bg-slate-900">
                      <div className="text-xs font-semibold">{idx + 1}. {q.q}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {q.options.map((opt, oIdx) => (
                          <button
                            key={oIdx}
                            onClick={() => setDiagAns((a) => ({ ...a, [idx]: oIdx }))}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              diagAns[idx] === oIdx
                                ? 'border-sky-500 bg-sky-500 text-white'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button onClick={runDiagnostic} className="btn-primary w-full bg-slate-900 text-xs hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950">
                    Estimate My Level Now
                  </button>
                  {diagResult && (
                    <div className="rounded-xl bg-emerald-100 p-3 text-xs font-bold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                      Estimated level: {diagResult.score}/5 → Band <strong>{diagResult.band.toFixed(1)}</strong> ({diagResult.cefr}). Applied below!
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Current Overall Band (Self-estimate / Past score)</label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {BAND_OPTIONS.map((b) => (
                    <button
                      key={b}
                      onClick={() => setForm({ ...form, currentBand: b })}
                      className={`rounded-xl border-2 py-2 text-sm font-extrabold transition ${
                        form.currentBand === b
                          ? 'border-sky-500 bg-sky-500 text-white'
                          : 'border-slate-200 hover:border-sky-400 dark:border-slate-800'
                      }`}
                    >
                      {b.toFixed(1)}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                  <span>3.0–4.0 = A2 Beginner</span>
                  <span>4.5–5.5 = B1 Intermediate</span>
                  <span>6.0–7.0 = B2/C1 Strong</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {SKILLS.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="text-xs font-bold">{s.id}</div>
                    <input
                      type="range"
                      min="3"
                      max="8"
                      step="0.5"
                      value={form.skillBands[s.id] ?? form.currentBand}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          skillBands: { ...form.skillBands, [s.id]: Number(e.target.value) },
                        })
                      }
                      className="mt-2 w-full accent-sky-500"
                    />
                    <div className="text-center text-sm font-extrabold text-sky-600 dark:text-sky-400">
                      {(form.skillBands[s.id] ?? form.currentBand).toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold">Where are you WEAKEST?</h1>
                {form.bilingual && (
                  <p dir="rtl" className="mt-1 font-ar text-sm text-sky-600 dark:text-sky-400">
                    اختار المهارات والمواضيع اللي راك ناقص فيهم — الخطة رح تعطيك تدريبات أكثر عليهم!
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Select Weakest Skills (priority weight ×2)</label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {SKILLS.map((s) => {
                    const active = form.weakSkills.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleArr('weakSkills', s.id)}
                        className={`rounded-2xl border-2 p-3 text-center transition ${
                          active
                            ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="text-sm font-extrabold">{s.id}</div>
                        {form.bilingual && <div className="font-ar text-[11px] opacity-80">{s.ar}</div>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Specific Pain Points (choose all that apply)</label>
                <div className="flex flex-wrap gap-2">
                  {WEAK_AREA_OPTIONS.map((w) => {
                    const active = form.weakAreas.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        onClick={() => toggleArr('weakAreas', w.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-sky-500 bg-sky-500 text-white shadow-sm'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {active ? '✓ ' : ''}{w.label}{form.bilingual ? ` · ${w.ar}` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold">Daily Study Time & Resources</h1>
                {form.bilingual && (
                  <p dir="rtl" className="mt-1 font-ar text-sm text-sky-600 dark:text-sky-400">
                    شحال من ساعة تقدر تقرا كل يوم بانتظام؟ وكل خطة رح تتقسم بالضبط على وقتك!
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {DAILY_OPTIONS.map((o) => (
                  <button
                    key={o.min}
                    onClick={() => setForm({ ...form, dailyMinutes: o.min })}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      form.dailyMinutes === o.min
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    <div className="text-base font-extrabold">{o.label}</div>
                    <div className="text-[11px] text-slate-500">{o.desc}</div>
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Weekly Light/Rest Day</label>
                  <select
                    value={form.restDay}
                    onChange={(e) => setForm({ ...form, restDay: e.target.value })}
                    className="input-field"
                  >
                    {REST_DAYS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Your Available Materials</label>
                  <select
                    value={form.resources}
                    onChange={(e) => setForm({ ...form, resources: e.target.value })}
                    className="input-field"
                  >
                    <option value="cambridge">I have Cambridge 15–20 books (local)</option>
                    <option value="videos">I have course videos + notes</option>
                    <option value="builtin">Use built-in app labs only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Summary & Reality Check */}
          {step === 6 && previewPlan && (
            <div className="space-y-5">
              <div>
                <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  CUSTOM PLAN READY!
                </span>
                <h1 className="mt-2 text-2xl font-extrabold">
                  {form.name ? `${form.name}’s` : 'Your'} Personal {previewPlan.totalDays}-Day Roadmap
                </h1>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-100 p-3 text-center dark:bg-slate-800">
                  <div className="text-[11px] font-bold text-slate-500">Gap</div>
                  <div className="text-xl font-extrabold">{form.currentBand.toFixed(1)} → {form.targetBand.toFixed(1)}</div>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 text-center dark:bg-slate-800">
                  <div className="text-[11px] font-bold text-slate-500">Timeline</div>
                  <div className="text-xl font-extrabold">{previewPlan.totalDays} days</div>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 text-center dark:bg-slate-800">
                  <div className="text-[11px] font-bold text-slate-500">Daily Cap</div>
                  <div className="text-xl font-extrabold">{form.dailyMinutes}m</div>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 text-center dark:bg-slate-800">
                  <div className="text-[11px] font-bold text-slate-500">Total Hours</div>
                  <div className="text-xl font-extrabold">~{feasibility.totalHours}h</div>
                </div>
              </div>

              {/* Honest Feasibility Check */}
              <div className={`rounded-2xl border p-4 text-xs leading-relaxed ${feasStyle}`}>
                <div className="font-extrabold">
                  Honest Reality Check: {feasibility.label}
                  {form.bilingual && ` (${feasibility.arLabel})`}
                </div>
                <p className="mt-1">{feasibility.advice}</p>
                {form.bilingual && <p dir="rtl" className="mt-1 font-ar">{feasibility.arAdvice}</p>}
              </div>

              {/* 4 Tailored Phases */}
              <div className="grid gap-2 sm:grid-cols-2">
                {previewPlan.phases.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <span className={`inline-block rounded-lg bg-gradient-to-r px-2 py-0.5 text-[10px] font-bold text-white ${p.color}`}>
                      {p.range}
                    </span>
                    <div className="mt-1 text-sm font-bold">{p.title}</div>
                    {form.bilingual && <div dir="rtl" className="font-ar text-[11px] text-slate-500">{p.arTitle}</div>}
                  </div>
                ))}
              </div>

              {/* Sample Day 1 Preview */}
              <div className="rounded-2xl bg-slate-50 p-4 text-xs dark:bg-slate-950/60">
                <div className="font-bold">Preview — Day 1 ({previewPlan.days[0].totalMin} min):</div>
                <ul className="mt-2 space-y-1">
                  {previewPlan.days[0].blocks.map((b, i) => (
                    <li key={i} className="flex justify-between">
                      <span><CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-500" /> {b.label}</span>
                      <span className="font-bold text-sky-600 dark:text-sky-400">{b.min}m</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <button
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="btn-secondary text-xs disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <div className="text-xs font-bold text-slate-400">Step {step} / 6</div>
            {step < 6 ? (
              <button onClick={() => setStep((s) => s + 1)} className="btn-primary bg-sky-600 text-xs hover:bg-sky-700">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={finish} className="btn-primary bg-emerald-600 text-xs hover:bg-emerald-500">
                <Rocket className="h-4 w-4" /> Launch My Custom Plan!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
