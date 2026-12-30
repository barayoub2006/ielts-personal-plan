import React, { useEffect, useState } from 'react';
import {
  Lock, Copy, Check, Upload, Send, Bell, ShieldCheck, AlertTriangle,
  CheckCircle2, XCircle, RefreshCw, Sparkles, Headphones, BookOpen, PenTool,
  Mic, GraduationCap, Volume2, Square, Clock, Target, Smartphone, Zap,
  ChevronDown, ArrowDown, Star, Flame, Award, Layers
} from 'lucide-react';
import { fetchPaymentConfig, submitBaridiMobPayment } from '../utils/license.js';

const AUDIO_DEMOS = [
  {
    id: 'speaking',
    label: 'مثال: سؤال ممتحن Speaking',
    sub: 'British Examiner Voice',
    text: 'Now I would like to ask you a few questions about technology. How often do you use your smartphone to study, and which app helps you the most?',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'listening',
    label: 'مثال: فخ Listening Part 1',
    sub: 'Distractor Practice',
    text: 'My phone number is 07742 819 306 — sorry, let me double check that — 308 at the end, not 306. And put me down for the Plus package at 42 pounds.',
    color: 'from-sky-500 to-indigo-500',
  },
  {
    id: 'spelling',
    label: 'مثال: إملاء Spelling بالصوت',
    sub: 'Slow Dictation Drill',
    text: 'Accommodation. Environment. Necessary. Questionnaire. Government.',
    color: 'from-amber-500 to-orange-500',
    rate: 0.72,
  },
];

const FAQS = [
  {
    q: 'هل الدفع 1,800 دج شهري ولا مرة وحدة فقط؟',
    a: 'مرة وحدة فقط مدى الحياة! ما كاين لا اشتراك شهري لا مصاريف مخفية. تخلّص 1,800 دج عبر BaridiMob مرة وحدة وتستعمل التطبيق كامل على جهازك.',
  },
  {
    q: 'أنا مستواي ضعيف بزاف (مثلاً 3.5 أو 4.0) — يناسبني؟',
    a: 'بالعكس، التطبيق مخدوم خصوصاً باش يبدأ معاك من مستواك الحقيقي! أول ما يفتح يختبرك ويدير لك خطة فيها Foundation Lab (قواعد + مفردات + إملاء بالصوت) قبل ما تدخل في الامتحانات الصعبة.',
  },
  {
    q: 'كيفاش نضمن حقي بعد ما نحوّل بـ BaridiMob؟',
    a: 'بمجرد ترفع صورة الوصل (Relevé / Capture)، توصل للإدارة فوراً في التليغرام مع رقم طلبك الخاص (Order ID). أول ما نأكد التحويل، يوصلك إشعار أخضر مباشر في زر 🔔 داخل الموقع ويتفعّل التطبيق + زر التثبيت تلقائياً!',
  },
  {
    q: 'يخدم على التليفون و الـ PC؟',
    a: 'نعم! يخدم على Android (Chrome) وiPhone (Safari) والـ PC، وتقدر تثبّتو كتطبيق كامل على الشاشة الرئيسية بعد التفعيل مباشرة (وفيه أيضاً وضع المزامنة السحابية).',
  },
  {
    q: 'لازم يكون عندي كتب Cambridge؟',
    a: 'التطبيق فيه تمارين وقصص واختبارات أصلية جاهزة للبدء فوراً! وزيد فيه قارئ ومشغّل محلي باش تفتح فيه ملفات Cambridge 15–20 (PDF + MP3) الموجودة عندك بكل سهولة مع المؤقت وحساب النقاط.',
  },
  {
    q: 'نقدر نبعث التطبيق لصاحبي بعد ما نشريه؟',
    a: 'لا — لحماية حقوق المستخدمين اللي خلّصوا، كل ترخيص مربوط بجهاز واحد فقط (Single-Device Lock). أي محاولة مشاركة يتم حظرها تلقائياً من السيرفر. وفي حال بدّلت تليفونك شخصياً، الإدارة تديرلك Reset Device.',
  },
];

export default function PaywallGate({ license, onRefreshStatus, checking }) {
  const [config, setConfig] = useState({ priceDa: 1800, rip: '00799999004261541849', holder: 'M. BAROUR AYOUB' });
  const [showModal, setShowModal] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [activePreview, setActivePreview] = useState('plan');

  // Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    fetchPaymentConfig().then((cfg) => {
      if (cfg && cfg.rip) setConfig(cfg);
    }).catch(() => {});
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  const toggleDemoAudio = (demo) => {
    if (!('speechSynthesis' in window)) {
      alert('المتصفح تاعك ما يدعمش الصوت المدمج — جرّب Chrome.');
      return;
    }
    if (playingId === demo.id) {
      window.speechSynthesis.cancel();
      setPlayingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(demo.text);
    u.lang = 'en-GB';
    u.rate = demo.rate || 0.94;
    u.onend = () => setPlayingId(null);
    u.onerror = () => setPlayingId(null);
    setPlayingId(demo.id);
    window.speechSynthesis.speak(u);
  };

  const copyRip = async () => {
    try {
      await navigator.clipboard.writeText(config.rip);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = config.rip;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 4 * 1024 * 1024) {
      setSubmitError('حجم الصورة أكبر من 4 MB — ابعث Screenshot خفيفة.');
      return;
    }
    setSubmitError('');
    setFile(f);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (f.type.startsWith('image/')) setPreviewUrl(URL.createObjectURL(f));
    else setPreviewUrl(null);
  };

  const fileToBase64 = (f) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(f);
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmittedMsg('');
    if (!name.trim() || !phone.trim()) {
      return setSubmitError('اكتب اسمك الكامل ورقم هاتفك.');
    }
    if (!file) {
      return setSubmitError('أرفق صورة وصل الدفع (Relevé / Capture)!');
    }
    setSubmitting(true);
    try {
      const receiptBase64 = await fileToBase64(file);
      const res = await submitBaridiMobPayment({
        name: name.trim(),
        phone: phone.trim(),
        contact: contact.trim(),
        note: note.trim(),
        receiptBase64,
        receiptMime: file.type || 'image/jpeg',
        receiptName: file.name || 'receipt.jpg',
      });
      setSubmittedMsg(`تم إرسال وصل الدفع بنجاح! رقم طلبك: ${res.orderId}. انتظر تأكيد الإدارة في زر الإشعارات 🔔`);
      setShowModal(false);
      setShowNotif(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await onRefreshStatus();
    } catch (err) {
      setSubmitError(err.message || 'حدث خطأ أثناء الإرسال.');
    } finally {
      setSubmitting(false);
    }
  };

  const status = license?.status || 'none';
  const hasAlert = status === 'pending' || status === 'rejected' || status === 'shared_blocked';

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 font-ar text-white selection:bg-sky-500/30">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 font-sans text-xs font-extrabold text-slate-950 shadow-lg">
              AI
            </div>
            <div>
              <div className="font-sans text-sm font-extrabold leading-none tracking-tight">IELTS Personal AI</div>
              <div className="mt-0.5 text-[10px] text-sky-300">مصمّم خصيصاً لطلبة الجزائر 🇩🇿</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowNotif((v) => !v); onRefreshStatus(); }}
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold transition hover:bg-white/20"
            >
              <Bell className="h-4 w-4 text-sky-300" />
              <span className="hidden sm:inline">الإشعارات</span>
              {hasAlert && (
                <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full ring-2 ring-slate-950 ${status === 'rejected' || status === 'shared_blocked' ? 'bg-rose-500' : 'animate-pulse bg-amber-400'}`} />
              )}
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-emerald-400 to-sky-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">فك القفل —</span> {config.priceDa} دج
            </button>
          </div>
        </div>
      </header>

      {/* Notification Status Drawer */}
      {showNotif && (
        <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
          <div className="rounded-2xl border border-white/15 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">حالة تفعيل حسابك</div>
              <button onClick={onRefreshStatus} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20">
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} /> تحديث
              </button>
            </div>
            {status === 'pending' && (
              <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
                <div className="font-bold">⏳ طلبك قيد المراجعة — رقم الطلب: <span dir="ltr" className="font-mono">{license.orderId}</span></div>
                <p className="mt-1">
                  وصلت صورة الوصل للإدارة على التليغرام. بمجرد التأكيد، يظهر لك إشعار أخضر ويُفتح التطبيق + زر التثبيت تلقائياً! (يتحدث كل 10 ثوانٍ).
                </p>
              </div>
            )}
            {status === 'rejected' && (
              <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-100">
                <div className="flex items-center gap-1.5 font-bold">
                  <XCircle className="h-4 w-4" /> ❌ لم يتم تأكيد الدفع
                </div>
                <p className="mt-1">تأكد من تحويل <strong>{config.priceDa} دج</strong> وإرسال صورة واضحة للوصل ثم حاول مرة أخرى.</p>
                <button onClick={() => setShowModal(true)} className="mt-2 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white">
                  أعد إرسال الوصل
                </button>
              </div>
            )}
            {status === 'shared_blocked' && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-xs text-rose-100">
                <div className="font-bold">🚨 تم حظر المشاركة (جهاز مختلف)</div>
                <p className="mt-1">هذا الترخيص مربوط بجهاز آخر فقط. كل مستخدم لازم يفعل نسختو من الموقع الرسمي.</p>
              </div>
            )}
            {status === 'none' && (
              <p className="mt-2 text-xs text-slate-300">
                لا يوجد طلب دفع بعد. اضغط على زر <strong>احصل على التطبيق الآن</strong> لإرسال وصل BaridiMob وتفعيل حسابك.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-16 px-4 pb-28 pt-8 sm:px-6 sm:pt-12">
        {submittedMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm font-bold text-emerald-100">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            <span>{submittedMsg}</span>
          </div>
        )}

        {status === 'shared_blocked' && (
          <div className="rounded-2xl border border-rose-400/50 bg-rose-500/15 p-4 text-xs text-rose-100 sm:text-sm">
            <AlertTriangle className="ml-1.5 inline h-4 w-4 text-rose-300" />
            <strong>حماية الجهاز مفعّلة:</strong> هذا الترخيص يعمل فقط على الجهاز الأصلي الذي تم تفعيله عليه.
          </div>
        )}

        {/* ================= SECTION 1: HERO ================= */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-sky-950/90 to-emerald-950/70 p-6 shadow-2xl sm:p-12">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-200">
                <Flame className="h-3.5 w-3.5" />
                بدل ما تخلّص 15,000 دج على كورس عادي…
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.3] tracking-tight sm:text-5xl">
                تحوّس وين تقرا <span className="font-sans text-sky-300">IELTS</span> وشكون يتبعك؟
                <span className="mt-2 block bg-gradient-to-l from-emerald-300 to-sky-300 bg-clip-text text-transparent">
                  مدربك الشخصي اللي يبني لك خطتك ويصحّح لك صارم!
                </span>
              </h1>

              <p className="text-sm leading-8 text-slate-200 sm:text-base">
                تعبت من فيديوهات اليوتيوب المشتّتة وما تعرفش منين تبدا؟ درنالك تطبيق واحد مكمّل يبدأ معاك من <strong>مستواك الحقيقي</strong>، يعطيك <strong>خطة يومية مفصّلة على وقتك وموعد امتحانك</strong>، يقوّي لغتك في <strong>Grammar + Vocab + Spelling بالصوت</strong>، ويحضّرك في <strong>المهارات الأربع + جميع الـ 42 نوع سؤال</strong>!
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => setShowModal(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-400 to-sky-400 px-6 py-4 text-sm font-extrabold text-slate-950 shadow-xl shadow-emerald-500/20 transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Lock className="h-4 w-4" />
                  احصل على التطبيق الآن — {config.priceDa} دج فقط!
                </button>
                <a
                  href="#preview"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <ArrowDown className="h-4 w-4" />
                  شوف التطبيق من الداخل
                </a>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> دفع مرة وحدة (مدى الحياة)</span>
                <span className="inline-flex items-center gap-1"><Smartphone className="h-4 w-4 text-sky-400" /> يخدم على الهاتف و الـ PC</span>
                <span className="inline-flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-amber-400" /> دفع آمن عبر BaridiMob</span>
              </div>
            </div>

            {/* Hero Mini Price & Guarantee Card */}
            <div className="rounded-3xl border border-white/15 bg-slate-950/75 p-6 shadow-2xl backdrop-blur lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-300">عرض الإطلاق للطلبة 🇩🇿</span>
                <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 line-through font-sans">4,500 DA</span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-sans text-5xl font-extrabold text-white">{config.priceDa}</span>
                <span className="text-xl font-bold text-emerald-300">دج فقط</span>
              </div>
              <p className="mt-1 text-xs text-slate-300">مرة واحدة فقط • لا اشتراك شهري • تفعيل سريع عبر Telegram</p>

              <ul className="mt-5 space-y-2.5 text-xs text-slate-200">
                {[
                  'خطة مخصّصة تتغيّر حسب هدفك، وقتك، وموعد الامتحان',
                  'جميع أنواع الأسئلة الـ 42 مشروحة بالعربية والإنجليزية',
                  '10 دروس Grammar + 48 Collocation + 40 كلمة Spelling بالصوت',
                  'Listening & Reading Simulators + مشغّل Cambridge 15–20 المحلي',
                  'Writing Lab (7 رسوم بيانية + 7 مقالات) مع مصحّح صارم',
                  'Speaking Studio بميكروفون حقيقي وتحويل الكلام لنص',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-[10px] font-bold text-slate-400">BaridiMob RIP (انسخو مباشرة)</div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code dir="ltr" className="break-all font-mono text-xs font-extrabold text-emerald-300">{config.rip}</code>
                  <button
                    onClick={copyRip}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'تم' : 'نسخ'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 2: PAIN VS SOLUTION ================= */}
        <section className="space-y-6">
          <div className="text-center">
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">علاش هاد التطبيق بالذات؟</span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">الفرق بين القراية العشوائية… وخطة IELTS Personal AI</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-rose-500/30 bg-rose-950/20 p-6">
              <div className="text-base font-extrabold text-rose-300">❌ الطريقة العادية (تضيع وقتك وفلوسك)</div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>• تتفرج فيديو هنا وفيديو لهيه ومش عارف واش تقرا غدوة</li>
                <li>• تحل امتحانات Cambridge مباشرة وأنت مستواك مازال ضعيف</li>
                <li>• تكتب Essays ومكانش اللي يقولك وين غلطت بالضبط</li>
                <li>• تخسر نقاط ساهلة في Spelling والجمع (`-s`) والفخاخ</li>
                <li>• تدفع 10,000 – 25,000 دج على كورس ما يمشيش على وقتك</li>
              </ul>
            </div>

            <div className="rounded-3xl border border-emerald-500/40 bg-emerald-950/25 p-6">
              <div className="text-base font-extrabold text-emerald-300">✅ مع IELTS Personal AI (كلش منظّم في يدك)</div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-100">
                <li>• يختبرك ويبني لك <strong>خطة دقيقة بالدقائق</strong> حسب مستواك وساعاتك</li>
                <li>• يطوّرلك لغتك (A2 ← B2/C1) في نفس الوقت مع استراتيجيات الامتحان</li>
                <li>• يلوّن لك <strong>الجملة اللي فيها الدليل</strong> في Reading ويشرح الفخ</li>
                <li>• يصحّحلك Writing وSpeaking <strong>بلا نفخ نقط</strong> ويوريك أخطائك</li>
                <li>• بـ <strong>1,800 دج فقط مرة وحدة</strong> مع دعم إشعارات وتحديثات فورية!</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ================= SECTION 3: INTERACTIVE VISUAL PREVIEWS ================= */}
        <section id="preview" className="space-y-6">
          <div className="text-center">
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">نظرة حقيقية من الداخل</span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">شوف واش راه ينتظرك داخل التطبيق قبل ما تشري!</h2>
            <p className="mt-1 text-sm text-slate-400">اضغط على أي تبويب وشوف كيفاش يخدم كل قسم:</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {[
              { id: 'plan', label: '📅 الخطة المخصّصة' },
              { id: 'reading', label: '📖 Reading والدليل الأصفر' },
              { id: 'writing', label: '✍️ مصحّح Writing' },
              { id: 'speaking', label: '🎤 Speaking بالميكروفون' },
              { id: 'foundation', label: '📚 Grammar & Spelling' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActivePreview(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  activePreview === t.id
                    ? 'bg-sky-500 text-slate-950 shadow-lg'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
            {/* Browser bar mockup */}
            <div className="flex items-center justify-between border-b border-white/10 bg-slate-950 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span dir="ltr" className="font-mono text-[11px] text-slate-400">ielts-personal-plan.vercel.app</span>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">Live App Preview</span>
            </div>

            <div className="p-5 sm:p-8">
              {activePreview === 'plan' && (
                <div className="grid gap-5 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-5">
                    <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-[11px] font-bold text-sky-300">مثال حقيقي لـ طالب</span>
                    <h3 className="text-xl font-extrabold">خطة تتغيّر من شخص لآخر!</h3>
                    <p className="text-xs leading-relaxed text-slate-300">
                      أول ما يفتح التطبيق يسقسيك 6 أسئلة: هدفك، موعد الامتحان، مستواك (أو اختبار دقيقة واحدة!)، وين راك ناقص، وشحال من ساعة تقرا في النهار — ويبني لك خطتك بالدقيقة + يحكم بصراحة إذا الوقت يكفي!
                    </p>
                  </div>
                  <div className="space-y-2.5 rounded-2xl border border-white/10 bg-slate-950/80 p-4 md:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs">
                      <span className="font-extrabold text-white">Day 4 / 45 — Writing & Reading Focus</span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">120 دقيقة بالضبط</span>
                    </div>
                    {[
                      { min: '25m', txt: 'Grammar: Conditionals + Active Recall Quiz' },
                      { min: '35m', txt: 'Reading: T/F/NG Evidence Hunt (Weak Area ×2)' },
                      { min: '35m', txt: 'Writing Task 1: Line Graph Intro + Overview' },
                      { min: '25m', txt: 'Spelling Dictation: 10 tricky IELTS words' },
                    ].map((b) => (
                      <div key={b.txt} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs">
                        <span>✅ {b.txt}</span>
                        <span className="font-mono font-bold text-sky-300">{b.min}</span>
                      </div>
                    ))}
                    <div className="rounded-xl bg-amber-500/15 p-2.5 text-[11px] font-semibold text-amber-200">
                      ⚡ مشغول اليوم؟ بدّل لوضع Busy Day وتنضغط الجلسة تلقائياً لـ 15 دقيقة فقط!
                    </div>
                  </div>
                </div>
              )}

              {activePreview === 'reading' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div dir="ltr" className="rounded-2xl border border-white/10 bg-slate-950 p-4 text-left font-sans text-xs leading-6 text-slate-300">
                    <span className="mr-2 rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">B</span>
                    Because this water is continuously recycled in a closed loop,{' '}
                    <mark className="rounded bg-amber-300/30 px-1 font-semibold text-amber-200 ring-1 ring-amber-400">
                      indoor farms use up to 95 percent less water than open-air farms
                    </mark>{' '}
                    producing the same weight of lettuce or herbs.
                  </div>
                  <div className="space-y-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4 text-xs">
                    <div className="font-extrabold text-emerald-300">✅ شرح الإجابة والدليل (تلقائي!)</div>
                    <div>السؤال: “Indoor farms consume more water than outdoor farms.”</div>
                    <div className="font-bold text-white">الجواب الصحيح: FALSE</div>
                    <div className="text-slate-300">علاش؟ تناقض مباشر! النص يقول تستعمل <strong>95% ماء أقل</strong>، ماشي أكثر. اضغط <strong>Show Para B</strong> يلوّن لك الدليل بالأصفر مباشرة!</div>
                  </div>
                </div>
              )}

              {activePreview === 'writing' && (
                <div className="grid gap-4 md:grid-cols-12">
                  <div className="space-y-2 md:col-span-6">
                    <div className="text-sm font-extrabold">7 أنواع Task 1 (رسوم حقيقية!) + 7 أنواع Task 2</div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[{ k: 'TR', v: '5.5' }, { k: 'CC', v: '6.0' }, { k: 'LR', v: '5.5' }, { k: 'GRA', v: '5.0' }].map((s) => (
                        <div key={s.k} className="rounded-xl bg-slate-950 p-2.5">
                          <div className="font-sans text-[10px] text-slate-400">{s.k}</div>
                          <div className="font-sans text-lg font-extrabold text-amber-300">{s.v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-100">
                      ⚠️ أخطاء مكتشفة: <strong>“I am agree” → “I agree”</strong> · <strong>“informations” → “information”</strong> · <strong>“increased dramatic” → “dramatically”</strong>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs md:col-span-6">
                    <div className="font-extrabold text-emerald-300">✨ فقرة نموذجية Band 7.5+ للمقارنة + زر Copy AI Examiner</div>
                    <p dir="ltr" className="mt-2 text-left font-sans leading-relaxed text-slate-200">
                      “Overall, smartphone usage rose dramatically over the ten-year period to overtake both laptops and desktop PCs as the primary means of accessing the internet.”
                    </p>
                  </div>
                </div>
              )}

              {activePreview === 'speaking' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950 p-4 text-xs">
                    <div className="font-extrabold text-sky-300">🎤 محاكاة صارمة (Part 1 → Part 2 → Part 3)</div>
                    <div className="rounded-xl bg-white/5 p-3">سؤال بسؤال <strong>بلا مدح وسط الإجابات</strong> — تسجيل صوتي حقيقي باش تسمع روحك + تحويل الكلام لنص تلقائياً!</div>
                    <div className="flex gap-2">
                      <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-bold text-rose-200">● Recording Mic</span>
                      <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 font-bold text-sky-200">Live Transcript</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-center text-xs">
                    <div className="rounded-2xl bg-slate-950 p-4"><div className="text-slate-400">السرعة (WPM)</div><div className="mt-1 font-sans text-2xl font-extrabold text-emerald-300">128</div></div>
                    <div className="rounded-2xl bg-slate-950 p-4"><div className="text-slate-400">حشو (um/like)</div><div className="mt-1 font-sans text-2xl font-extrabold text-amber-300">3×</div></div>
                    <div className="col-span-2 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3 text-right">
                      تقرير كامل <strong>بعد Part 3 فقط</strong> تماماً مثل الامتحان الرسمي!
                    </div>
                  </div>
                </div>
              )}

              {activePreview === 'foundation' && (
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-slate-950 p-4 text-xs">
                    <div className="font-extrabold text-sky-300">10 دروس Grammar</div>
                    <p className="mt-1.5 text-slate-300">الأزمنة، Articles، Conditionals، Passive Voice، حروف الجر (`increase by/to`) مع شرح عربي واختبارات فورية.</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950 p-4 text-xs">
                    <div className="font-extrabold text-emerald-300">48 Collocation + Flashcards</div>
                    <p className="mt-1.5 text-slate-300">أهم تعابير التعليم، الصحة، التكنولوجيا، البيئة، العمل — مع النطق الصوتي والأمثلة.</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950 p-4 text-xs">
                    <div className="font-extrabold text-amber-300">40 كلمة Spelling بالصوت</div>
                    <p className="mt-1.5 text-slate-300">تسمع الكلمة (عادي أو بطيء) وتكتبها — ويلوّن لك الحرف الغلط مباشرة باش ما تضيعش نقاط ساهلة!</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================= SECTION 4: INTERACTIVE VOICE / AUDIO DEMOS ================= */}
        <section className="space-y-6">
          <div className="text-center">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">جرّب الصوت درك!</span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">اسمع عينات حقيقية من التطبيق قبل ما تشري 🔊</h2>
            <p className="mt-1 text-xs text-slate-400">اضغط على أي زر باش تسمع كيفاش التطبيق يدربك بالصوت:</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {AUDIO_DEMOS.map((d) => {
              const active = playingId === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => toggleDemoAudio(d)}
                  className="group rounded-3xl border border-white/10 bg-slate-900 p-5 text-right transition hover:-translate-y-0.5 hover:border-sky-400/50"
                >
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${d.color} text-slate-950 shadow-lg`}>
                    {active ? <Square className="h-5 w-5" /> : <Volume2 className="h-6 w-6" />}
                  </div>
                  <div className="mt-4 text-sm font-extrabold">{d.label}</div>
                  <div className="mt-0.5 font-sans text-xs text-slate-400">{d.sub}</div>
                  <div className="mt-3 text-xs font-bold text-sky-300">
                    {active ? '■ جاري التشغيل… اضغط للإيقاف' : '▶ اضغط باش تسمع العينة'}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================= SECTION 5: COMPLETE FEATURE GRID ================= */}
        <section className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold sm:text-3xl">كل حاجة تحتاجها للوصول لهدفك في مكان واحد</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Target, title: 'خطة ديناميكية مخصّصة', desc: 'تتكيّف مع مستواك، هدفك (5.0 ← 8.5)، موعد امتحانك، وساعاتك اليومية.' },
              { icon: Layers, title: 'جميع الـ 42 نوع سؤال', desc: '14 Reading · 11 Listening · 7 Task 1 · 7 Task 2 · 3 Speaking بالخطوات والفخاخ.' },
              { icon: GraduationCap, title: 'بناء اللغة من الصفر', desc: '10 دروس Grammar + 48 Collocation + 40 Spelling بالصوت للمبتدئين والمتوسطين.' },
              { icon: Headphones, title: 'مشغّل Cambridge 15–20 المحلي', desc: 'افتح ملفات MP3 وPDF تاعك داخل التطبيق مع مؤقت وورقة إجابة 40 سؤال.' },
              { icon: PenTool, title: 'مصحّح Writing & Speaking صارم', desc: 'تقدير بلا مجاملة + كشف الأخطاء النحوية والإملائية + ترقية Band 7.5+.' },
              { icon: Zap, title: 'وضع اليوم المشغول + مزامنة', desc: 'اضغط يومك لـ 15 دقيقة كي تكون مشغول + مزامنة وتثبيت على الهاتف وPC.' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <item.icon className="h-6 w-6 text-emerald-300" />
                <div className="mt-3 text-base font-extrabold">{item.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= SECTION 6: HOW IT WORKS (3 STEPS) ================= */}
        <section className="rounded-3xl border border-sky-400/25 bg-gradient-to-br from-sky-950/60 to-slate-900 p-6 sm:p-10">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold sm:text-3xl">كيفاش تشري وتفعّل التطبيق في 3 خطوات بسيطة؟</h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { step: '1', title: 'انسخ RIP وحوّل 1,800 دج', desc: 'في تطبيق BaridiMob حوّل المبلغ للـ RIP الخاص بالإدارة (00799999004261541849).' },
              { step: '2', title: 'ابعث الوصل (Relevé)', desc: 'اضغط زر فك القفل، اكتب اسمك وهاتفك وارفع صورة/Screenshot للتحويل.' },
              { step: '3', title: 'يتفعّل التطبيق وتثبّتو!', desc: 'يوصلك إشعار التأكيد في 🔔 مباشرة، ينفتح التطبيق كامل ويظهرلك زر التثبيت!' },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 font-sans text-base font-extrabold text-slate-950">
                  {s.step}
                </div>
                <div className="mt-3 text-sm font-extrabold">{s.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex items-center gap-1 text-amber-300">
              <Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" />
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-400 to-sky-400 px-8 py-4 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110"
            >
              <Award className="h-5 w-5" />
              ابدأ رحلتك للـ Band المستهدف الآن — {config.priceDa} دج
            </button>
            <div className="text-[11px] text-slate-400">ترخيص شخصي مربوط بجهاز واحد • تثبيت مقفول قبل التفعيل</div>
          </div>
        </section>

        {/* ================= SECTION 7: FAQ ================= */}
        <section className="mx-auto max-w-3xl space-y-4">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">الأسئلة الشائعة</h2>
          <div className="space-y-2.5">
            {FAQS.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                  <button
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-right text-sm font-bold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-sky-300 transition ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <div className="border-t border-white/10 px-5 py-3.5 text-xs leading-relaxed text-slate-300">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sticky Bottom CTA (Mobile Conversion Booster!) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-slate-950/95 px-4 py-3 backdrop-blur-lg lg:hidden">
        <button
          onClick={() => setShowModal(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-400 to-sky-400 py-3 text-sm font-extrabold text-slate-950 shadow-lg"
        >
          <Lock className="h-4 w-4" />
          فك قفل التطبيق الآن — {config.priceDa} دج (BaridiMob)
        </button>
      </div>

      {/* ================= BARIDIMOB CONTACT & RECEIPT MODAL ================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-slate-900 p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">الدفع عبر BaridiMob وتأكيد الحساب</h2>
              <button onClick={() => setShowModal(false)} className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold">✕</button>
            </div>

            <div className="mt-3 rounded-2xl border border-sky-500/30 bg-sky-950/40 p-3.5 text-xs leading-relaxed">
              <div>1. انسخ الـ <strong>RIP</strong> وأرسل مبلغ <strong>{config.priceDa} دج</strong> في BaridiMob.</div>
              <div>2. ارفع صورة الوصل (<strong>Relevé / Screenshot</strong>) مع معلوماتك بالأسفل.</div>
              <div>3. بعد التأكيد يوصلك إشعار مباشر في زر 🔔 ويُفتح التطبيق + زر التثبيت!</div>
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-slate-950 px-3 py-2">
                <code dir="ltr" className="font-mono text-xs font-bold text-emerald-300">{config.rip}</code>
                <button type="button" onClick={copyRip} className="rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
                  {copied ? 'تم النسخ ✓' : 'نسخ RIP'}
                </button>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-300">الاسم: <strong>{config.holder}</strong></div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">الاسم الكامل *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: أحمد بن علي"
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">رقم الهاتف *</label>
                  <input
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05 / 06 / 07 ..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-right font-mono text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">Telegram / Email</label>
                  <input
                    dir="ltr"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@username"
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-right font-mono text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">ملاحظة إضافية (اختياري)</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="وقت التحويل أو أي استفسار..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">صورة وصل الدفع / PDF (أقصى حجم 4MB) *</label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-400/50 bg-slate-950/70 p-4 text-center hover:border-sky-400">
                  <Upload className="h-6 w-6 text-sky-300" />
                  <span className="mt-1 text-xs font-bold text-sky-200">{file ? file.name : 'اختر صورة Relevé أو Screenshot'}</span>
                  <input type="file" accept="image/*,application/pdf" onChange={handleFile} className="hidden" />
                </label>
                {previewUrl && (
                  <img src={previewUrl} alt="معاينة الوصل" className="mt-2 max-h-40 w-full rounded-xl bg-slate-950 object-contain" />
                )}
              </div>

              {submitError && (
                <div className="rounded-xl bg-rose-500/20 p-2.5 text-xs font-semibold text-rose-200">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'جاري الإرسال للإدارة...' : 'إرسال الوصل وتأكيد الدفع (Envoyé)'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
