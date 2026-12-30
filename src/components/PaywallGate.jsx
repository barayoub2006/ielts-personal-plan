import React, { useEffect, useState } from 'react';
import {
  Lock, Copy, Check, Upload, Send, Bell, ShieldCheck, AlertTriangle,
  CheckCircle2, XCircle, RefreshCw, Sparkles, Headphones, BookOpen, PenTool, Mic, GraduationCap
} from 'lucide-react';
import { fetchPaymentConfig, submitBaridiMobPayment } from '../utils/license.js';

export default function PaywallGate({ license, onRefreshStatus, checking }) {
  const [config, setConfig] = useState({ priceDa: 1800, rip: '00799999004261541849', holder: 'M. BAROUR AYOUB' });
  const [showModal, setShowModal] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [copied, setCopied] = useState(false);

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
  }, []);

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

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
      setSubmitError('File is larger than 4 MB. Please compress or take a screenshot.');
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
      return setSubmitError('اكتب اسمك ورقم هاتفك / Enter your name and phone number.');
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
      setSubmittedMsg(`تم إرسال طلبك بنجاح! Order: ${res.orderId}. انتظر تأكيد الدفع في زر الإشعارات 🔔`);
      setShowModal(false);
      setShowNotif(true);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white">
      {/* Top Bar with Notification Bell */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 text-sm font-extrabold text-slate-950 shadow-lg">
            AI
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight">IELTS Personal AI</div>
            <div className="text-[11px] text-sky-200/80">Protected Single-Device License</div>
          </div>
        </div>

        <button
          onClick={() => { setShowNotif((v) => !v); onRefreshStatus(); }}
          className="relative inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold backdrop-blur transition hover:bg-white/20"
        >
          <Bell className="h-4 w-4 text-sky-300" />
          <span className="hidden sm:inline">Notifications</span>
          {hasAlert && (
            <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full ring-2 ring-slate-950 ${status === 'rejected' || status === 'shared_blocked' ? 'bg-rose-500' : 'bg-amber-400 animate-pulse'}`} />
          )}
        </button>
      </header>

      {/* Notification Dropdown Drawer */}
      {showNotif && (
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-4 rounded-2xl border border-white/15 bg-slate-900/95 p-4 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">حالة التفعيل / Activation Status</div>
              <button onClick={onRefreshStatus} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20">
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} /> Check Now
              </button>
            </div>
            {status === 'pending' && (
              <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-100">
                <div className="font-bold">⏳ طلبك قيد المراجعة (Order: {license.orderId})</div>
                <p dir="rtl" className="mt-1 font-ar">
                  تم إرسال وصل الدفع (Relevé) إلى الإدارة. بمجرد التأكيد من التليغرام، سيظهر لك إشعار هنا ويُفتح التطبيق + زر التثبيت تلقائياً! (يتم التحديث كل 10 ثوانٍ).
                </p>
              </div>
            )}
            {status === 'rejected' && (
              <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-100">
                <div className="flex items-center gap-1.5 font-bold">
                  <XCircle className="h-4 w-4" /> ❌ لم يتم تأكيد الدفع (Rejected)
                </div>
                <p dir="rtl" className="mt-1 font-ar">
                  لم يتم التحقق من الدفع. تأكد من تحويل مبلغ <strong>{config.priceDa} DA</strong> وإرسال صورة واضحة للوصل، ثم حاول مرة أخرى.
                </p>
                <button onClick={() => setShowModal(true)} className="mt-2 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400">
                  حاول مرة أخرى / Retry Upload
                </button>
              </div>
            )}
            {status === 'shared_blocked' && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-xs text-rose-100">
                <div className="font-bold">🚨 Sharing Blocked (تم حظر المشاركة)</div>
                <p dir="rtl" className="mt-1 font-ar">
                  هذا الترخيص مربوط بجهاز آخر فقط. كل مستخدم لازم يفعل نسختو من الموقع الرسمي بعد الدفع.
                </p>
              </div>
            )}
            {status === 'none' && (
              <p dir="rtl" className="mt-2 font-ar text-xs text-slate-300">
                لا يوجد طلب دفع بعد. اضغط على زر <strong>Unlock App</strong> لإرسال وصل BaridiMob وتفعيل التطبيق.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Locked Hero */}
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-4 sm:px-6 sm:pt-10">
        {submittedMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-xs font-semibold text-emerald-100 sm:text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            <span>{submittedMsg}</span>
          </div>
        )}

        {status === 'shared_blocked' && (
          <div className="mb-6 rounded-2xl border border-rose-400/50 bg-rose-500/15 p-4 text-xs text-rose-100 sm:text-sm">
            <AlertTriangle className="mr-1.5 inline h-4 w-4 text-rose-300" />
            <strong>Device Lock Active:</strong> {license.message || 'This license is bound to another device. Please unlock your own copy below.'}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-200">
              <Lock className="h-3.5 w-3.5" /> App Locked — Verified Access Only
            </span>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Your Personalized <span className="bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">IELTS Coach</span> & Strict Examiner
            </h1>

            <p dir="rtl" className="font-ar text-sm leading-relaxed text-slate-300 sm:text-base">
              تطبيق كامل يصنعلك <strong>خطة مخصصة على حساب مستواك، هدفك، وقت الامتحان، وساعات قرايتك اليومية</strong> — مع تصحيح صارم في 4 مهارات وكل الـ 42 نوع سؤال.
              <strong> التطبيق مقفول ومربوط بجهاز واحد فقط</strong> (ممنوع المشاركة).
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
              {[
                { icon: Sparkles, label: '6-Step Custom Plan' },
                { icon: GraduationCap, label: 'Grammar + 48 Vocab' },
                { icon: Headphones, label: 'Listening + Cam MP3' },
                { icon: BookOpen, label: 'Reading + Evidence' },
                { icon: PenTool, label: 'Writing Strict Grader' },
                { icon: Mic, label: 'Speaking Mic Studio' },
              ].map((f) => (
                <div key={f.label} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <f.icon className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span className="font-semibold">{f.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing / Unlock Box */}
          <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-xl lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-200">Full Lifetime Access</span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                1 Device Lock
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold">{config.priceDa}</span>
              <span className="text-xl font-bold text-sky-200">DA</span>
            </div>
            <p dir="rtl" className="mt-1 font-ar text-xs text-slate-300">
              دفع مرة واحدة عبر <strong>BaridiMob</strong> — بعد التأكيد يفتحلك التطبيق وزر التثبيت مباشرة!
            </p>

            {/* Quick BaridiMob RIP Copy Preview */}
            <div className="mt-5 rounded-2xl border border-white/15 bg-slate-950/60 p-4">
              <div className="text-[11px] font-semibold uppercase text-slate-400">BaridiMob RIP</div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <code className="break-all font-mono text-sm font-extrabold tracking-wide text-emerald-300">
                  {config.rip}
                </code>
                <button
                  onClick={copyRip}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <div className="mt-2 text-[11px] text-slate-300">Holder: <strong>{config.holder}</strong></div>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.98]"
            >
              <Lock className="h-4 w-4" />
              {status === 'pending' ? 'Send Another / Update Receipt' : `Unlock App — ${config.priceDa} DA`}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-300">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span>Install disabled until approved · Anti-sharing enabled</span>
            </div>
          </div>
        </div>
      </main>

      {/* BaridiMob Contact & Receipt Upload Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-slate-900 p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Contact & Send Receipt (Relevé)</h2>
              <button onClick={() => setShowModal(false)} className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold">✕</button>
            </div>

            <div className="mt-3 rounded-2xl border border-sky-500/30 bg-sky-950/40 p-3.5 text-xs">
              <div dir="rtl" className="font-ar leading-relaxed text-sky-100">
                1. انسخ الـ <strong>RIP</strong> وأرسل مبلغ <strong>{config.priceDa} DA</strong> في BaridiMob.<br />
                2. ارفع صورة الوصل (<strong>Relevé / Screenshot</strong>) مع معلوماتك بالأسفل.<br />
                3. رح يوصلك الإشعار في زر 🔔 أول ما يتم التأكيد!
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-slate-950 px-3 py-2">
                <code className="font-mono text-xs font-bold text-emerald-300">{config.rip}</code>
                <button type="button" onClick={copyRip} className="rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
                  {copied ? 'Copied ✓' : 'Copy RIP'}
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">Full Name / الاسم الكامل *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Ahmed Benali"
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">Phone / رقم الهاتف *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05 / 06 / 07 ..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">Telegram / Email</label>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@username or email"
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">Note (optional)</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any message / transaction time..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">Payment Receipt Photo / PDF (max 4MB) *</label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-400/50 bg-slate-950/70 p-4 text-center hover:border-sky-400">
                  <Upload className="h-6 w-6 text-sky-300" />
                  <span className="mt-1 text-xs font-bold text-sky-200">{file ? file.name : 'Choose Relevé Screenshot / PDF'}</span>
                  <input type="file" accept="image/*,application/pdf" onChange={handleFile} className="hidden" />
                </label>
                {previewUrl && (
                  <img src={previewUrl} alt="Receipt preview" className="mt-2 max-h-40 w-full rounded-xl object-contain bg-slate-950" />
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
                {submitting ? 'Sending to Admin...' : 'إرسال الوصل (Envoyé)'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
