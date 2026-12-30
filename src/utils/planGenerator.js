// Dynamic Personalized IELTS Study Plan Engine
// Builds a UNIQUE day-by-day schedule for EACH user based on:
// currentBand, targetBand, module (Academic/General), examDate, dailyMinutes,
// weakSkills, weakAreas, restDay, and available resources.

import { daysUntil } from './storage.js';

export const WEAK_AREA_OPTIONS = [
  { id: 'grammar', label: 'Grammar & Tenses', ar: 'القواعد والأزمنة', skill: 'Foundation', tab: 'foundation' },
  { id: 'vocab', label: 'Vocabulary & Collocations', ar: 'المفردات والتعابير', skill: 'Foundation', tab: 'foundation' },
  { id: 'spelling', label: 'Spelling Accuracy', ar: 'الإملاء (Spelling)', skill: 'Foundation', tab: 'foundation' },
  { id: 'l-distractors', label: 'Listening Distractors', ar: 'فخاخ الاستماع', skill: 'Listening', tab: 'listening' },
  { id: 'l-map', label: 'Listening Maps & Plans', ar: 'خرائط الاستماع', skill: 'Listening', tab: 'listening' },
  { id: 'l-numbers', label: 'Numbers, Dates & Names', ar: 'الأرقام والأسماء', skill: 'Listening', tab: 'listening' },
  { id: 'r-tfng', label: 'Reading T/F/NG & Y/N/NG', ar: 'صح/خطأ/غير مذكور', skill: 'Reading', tab: 'reading' },
  { id: 'r-headings', label: 'Matching Headings & Info', ar: 'مطابقة العناوين', skill: 'Reading', tab: 'reading' },
  { id: 'r-summary', label: 'Summary & Word Bank', ar: 'الملخص وبنك الكلمات', skill: 'Reading', tab: 'reading' },
  { id: 'r-timing', label: 'Reading Speed (Scanning)', ar: 'سرعة القراءة والوقت', skill: 'Reading', tab: 'strategy' },
  { id: 'w-task1', label: 'Writing Task 1 (Charts/Letters)', ar: 'المهمة الأولى (Task 1)', skill: 'Writing', tab: 'writing' },
  { id: 'w-task2', label: 'Writing Task 2 Structure', ar: 'هيكلة المقال (Task 2)', skill: 'Writing', tab: 'writing' },
  { id: 's-fluency', label: 'Speaking Fluency & Confidence', ar: 'الطلاقة والثقة بالكلام', skill: 'Speaking', tab: 'speaking' },
  { id: 's-part2', label: 'Speaking Part 2 (2-min Talk)', ar: 'تحدّث دقيقتين (Part 2)', skill: 'Speaking', tab: 'speaking' },
  { id: 's-part3', label: 'Speaking Part 3 Opinions', ar: 'النقاش المجرّد (Part 3)', skill: 'Speaking', tab: 'speaking' },
];

export const DIAGNOSTIC_QUIZ = [
  {
    q: 'She ___ to university by bus every morning.',
    options: ['go', 'goes', 'going', 'is go'],
    answer: 1,
    level: 'A2',
  },
  {
    q: 'Last year, I ___ my grandparents in the countryside.',
    options: ['have visited', 'visited', 'visit', 'was visit'],
    answer: 1,
    level: 'B1',
  },
  {
    q: 'If I ___ harder, I will reach my target IELTS band.',
    options: ['will study', 'study', 'studied', 'am study'],
    answer: 1,
    level: 'B1',
  },
  {
    q: '___ the high tuition fees, demand for university places stayed strong.',
    options: ['Although', 'Despite', 'Whereas', 'Because'],
    answer: 1,
    level: 'B2',
  },
  {
    q: 'By 2035, renewable energy is expected to ___ for over 60% of electricity.',
    options: ['account', 'make', 'depend', 'represent'],
    answer: 0,
    level: 'C1',
  },
];

export function estimateBandFromDiagnostic(answersMap) {
  let correct = 0;
  DIAGNOSTIC_QUIZ.forEach((q, idx) => {
    if (answersMap[idx] === q.answer) correct += 1;
  });
  if (correct === 0) return { score: 0, band: 3.5, cefr: 'A2 (Beginner)' };
  if (correct === 1) return { score: 1, band: 4.0, cefr: 'A2+ (Elementary)' };
  if (correct === 2) return { score: 2, band: 5.0, cefr: 'B1 (Intermediate)' };
  if (correct === 3) return { score: 3, band: 5.5, cefr: 'B1+ (Upper-Int)' };
  if (correct === 4) return { score: 4, band: 6.5, cefr: 'B2+ (Strong)' };
  return { score: 5, band: 7.5, cefr: 'C1 (Advanced)' };
}

export function evaluateFeasibility(profile) {
  const totalDays = Math.max(7, Math.min(120, daysUntil(profile.targetDate || defaultFutureDate(40)) || 40));
  const dailyMin = Math.max(15, Number(profile.dailyMinutes) || 120);
  const restDaysPerWeek = profile.restDay && profile.restDay !== 'none' ? 1 : 0;
  const activeDays = Math.max(5, Math.round(totalDays * ((7 - restDaysPerWeek) / 7)));
  const totalHours = Math.round((activeDays * dailyMin) / 60);
  const gap = Math.max(0, Number(profile.targetBand) - Number(profile.currentBand));
  const recommendedHours = Math.round(gap * 160); // Honest Cambridge-aligned guideline (~160-200h per band)

  let level = 'realistic';
  let label = 'Realistic & Achievable';
  let arLabel = 'واقعي وقابل للتحقيق';
  let color = 'emerald';
  let advice = 'Your timeline matches your target gap well if you stay consistent daily.';
  let arAdvice = 'الوقت تاعك مناسب جداً للهدف إذا التزمت يومياً بدون انقطاع.';

  if (gap <= 0.5) {
    label = 'Refinement & Polish';
    arLabel = 'تثبيت وتطوير خفيف';
    advice = 'Focus mainly on exam precision, timing, and eliminating silly mistakes.';
    arAdvice = 'ركّز خصوصاً على الدقة، الوقت، وتفادي الأخطاء الصغيرة.';
  } else if (totalHours < recommendedHours * 0.45) {
    level = 'very-tough';
    label = 'Very Tough — Needs Max Focus';
    arLabel = 'صعب جداً — يحتاج تركيز عالي أو هدف مرحلي';
    color = 'rose';
    advice = `Jumping +${gap.toFixed(1)} bands usually takes ~${recommendedHours}h; you have ~${totalHours}h. Consider setting an intermediate milestone (${Math.min(profile.targetBand, profile.currentBand + 1.5).toFixed(1)}) or increasing daily time.`;
    arAdvice = `الطلعة بـ +${gap.toFixed(1)} عادة تحتاج ~${recommendedHours} ساعة، وأنت عندك ~${totalHours} ساعة. خلي هدف مرحلي (${Math.min(profile.targetBand, profile.currentBand + 1.5).toFixed(1)}) أو زيد ساعاتك اليومية.`;
  } else if (totalHours < recommendedHours * 0.8) {
    level = 'ambitious';
    label = 'Ambitious — Zero Days Missed!';
    arLabel = 'طموح — ممنوع تضيع حتى يوم!';
    color = 'amber';
    advice = `You have ~${totalHours}h vs ~${recommendedHours}h typical. Cut passive scrolling and prioritize your weakest skills every single day.`;
    arAdvice = `عندك ~${totalHours} ساعة مقابل ~${recommendedHours} ساعة معتادة. استغل كل دقيقة وركّز على نقاط ضعفك يومياً.`;
  }

  return { totalDays, activeDays, totalHours, gap, recommendedHours, level, label, arLabel, color, advice, arAdvice };
}

export function defaultFutureDate(daysAhead = 40) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

// Clean proportional block splitter so EVERY day adds up EXACTLY to dailyMinutes!
function splitMinutes(total, weights) {
  const sumW = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => Math.max(5, Math.round(((total * w) / sumW) / 5) * 5));
  let diff = total - raw.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (diff !== 0 && guard < 40) {
    const idx = guard % raw.length;
    if (diff > 0) {
      raw[idx] += 5;
      diff -= 5;
    } else if (raw[idx] > 5) {
      raw[idx] -= 5;
      diff += 5;
    }
    guard += 1;
  }
  return raw;
}

const SKILL_META = {
  Listening: {
    tab: 'listening',
    drills: [
      'Form/Note Completion & spelling check',
      'Part 1 & 2 distractors + transcript shadowing',
      'Map & Plan Labeling prepositions drill',
      'Multiple Choice & speaker attitude matching',
      'Part 3 & 4 academic note/summary sprint',
    ],
    arLabel: 'الاستماع (Listening)',
  },
  Reading: {
    tab: 'reading',
    drills: [
      'Scanning & Paraphrasing speed drill',
      'T/F/NG vs Y/N/NG evidence hunt',
      'Matching Headings & Matching Info',
      'Summary Completion (Word Bank) + grammar clues',
      'Full timed passage sprint (check word limits!)',
    ],
    arLabel: 'القراءة (Reading)',
  },
  Writing: {
    tab: 'writing',
    drills: [
      'Task 1 Intro + Overview + trend/change language',
      'Task 2 4-paragraph PEEL essay outline & body',
      'Full Task 1 timed practice (150+ words)',
      'Full Task 2 timed essay (250+ words) + strict check',
      'Rewrite weakest paragraph fixing ALL flagged errors',
    ],
    arLabel: 'الكتابة (Writing)',
  },
  Speaking: {
    tab: 'speaking',
    drills: [
      'Part 1 personal answers (A-R-E: 2–3 sentences)',
      'Part 2 Cue Card (1m prep + 2m uninterrupted talk)',
      'Part 3 abstract opinions with society examples',
      'Full 3-part mock + filler count ("um/uh/like")',
      'Replay audio & upgrade 5 basic words to B2',
    ],
    arLabel: 'المحادثة (Speaking)',
  },
};

export function generatePersonalizedPlan(profile) {
  const totalDays = Math.max(7, Math.min(90, daysUntil(profile.targetDate || defaultFutureDate(40)) || 40));
  const dailyMin = Math.max(15, Number(profile.dailyMinutes) || 120);
  const currentBand = Number(profile.currentBand) || 5.0;
  const targetBand = Number(profile.targetBand) || 7.0;
  const isGeneral = profile.module === 'General';
  const weakSkills = (profile.weakSkills && profile.weakSkills.length > 0)
    ? profile.weakSkills
    : ['Writing', 'Reading', 'Listening', 'Speaking'];
  const weakAreas = profile.weakAreas || [];
  const hasGrammarGap = currentBand <= 5.5 || weakAreas.includes('grammar');
  const hasVocabGap = currentBand <= 6.0 || weakAreas.includes('vocab');
  const hasSpellingGap = weakAreas.includes('spelling');
  const resourceLabel = profile.resources === 'cambridge'
    ? 'Cambridge 15–20 (local) + App Labs'
    : profile.resources === 'videos'
      ? 'Course Videos + Built-in App Labs'
      : 'Built-in App Labs (Audio + PDFs + Drills)';

  // Compute dynamic phase lengths based on user's starting level & totalDays!
  const p1Ratio = currentBand <= 4.5 ? 0.30 : currentBand <= 5.5 ? 0.24 : 0.16;
  const p2Ratio = 0.28;
  const p3Ratio = 0.24;

  const p1End = Math.max(2, Math.round(totalDays * p1Ratio));
  const p2End = Math.max(p1End + 2, p1End + Math.round(totalDays * p2Ratio));
  const p3End = Math.max(p2End + 2, p2End + Math.round(totalDays * p3Ratio));

  const phases = [
    {
      id: 1,
      range: `Days 1–${p1End}`,
      title: hasGrammarGap ? 'English Foundation & Diagnostics' : 'Diagnostics & Precision Rules',
      arTitle: hasGrammarGap ? 'بناء أساس اللغة والتشخيص' : 'التشخيص وضبط القواعد الدقيقة',
      color: 'from-sky-500 to-indigo-600',
    },
    {
      id: 2,
      range: `Days ${p1End + 1}–${p2End}`,
      title: `Priority Mechanics (${weakSkills.slice(0, 2).join(' + ')})`,
      arTitle: `إتقان المهارات الأضعف (${weakSkills.slice(0, 2).join(' + ')})`,
      color: 'from-indigo-500 to-purple-600',
    },
    {
      id: 3,
      range: `Days ${p2End + 1}–${p3End}`,
      title: 'Timed Execution & Error Elimination',
      arTitle: 'السرعة بالوقت وتصفية الأخطاء',
      color: 'from-amber-500 to-orange-600',
    },
    {
      id: 4,
      range: `Days ${p3End + 1}–${totalDays}`,
      title: `Full Mocks & Band ${targetBand.toFixed(1)} Calibration`,
      arTitle: `امتحانات كاملة وتثبيت هدف ${targetBand.toFixed(1)}`,
      color: 'from-emerald-500 to-teal-600',
    },
  ];

  // Rotate weak skills heavily (2x weight for selected weak skills!)
  const allSkills = ['Listening', 'Reading', 'Writing', 'Speaking'];
  const weightedPool = [
    ...weakSkills,
    ...weakSkills.slice(0, 2),
    ...allSkills.filter((s) => !weakSkills.includes(s)),
  ];

  const startDayOfWeek = new Date().getDay(); // 0=Sun..6=Sat
  const restDowMap = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const targetRestDow = restDowMap[profile.restDay];

  const days = [];
  for (let day = 1; day <= totalDays; day += 1) {
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() + (day - 1));
    const dateStr = dateObj.toISOString().slice(0, 10);
    const dow = (startDayOfWeek + (day - 1)) % 7;

    const phase =
      day <= p1End ? 1 : day <= p2End ? 2 : day <= p3End ? 3 : 4;

    const isFinalDay = day === totalDays;
    const isRestDay = !isFinalDay && day > 1 && targetRestDow !== undefined && dow === targetRestDow;

    if (isRestDay) {
      const mins = splitMinutes(Math.min(dailyMin, 45), [1, 1, 1]);
      days.push({
        day,
        dateStr,
        phase,
        isRest: true,
        totalMin: mins.reduce((a, b) => a + b, 0),
        focus: 'Active Rest & Light Review',
        arFocus: 'راحة خفيفة ومراجعة الأخطاء والكلمات',
        resource: 'Error Log + Flashcards',
        blocks: [
          { min: mins[0], label: 'Review 5 mistakes in Error Log (no pressure)', tab: 'tracker' },
          { min: mins[1], label: 'Flashcards: Review learned collocations', tab: 'foundation' },
          { min: mins[2], label: 'Easy English audio warm-up (5–15m)', tab: 'listening' },
        ],
        deliverable: 'Rest your brain! Review 3 tricky spellings and prepare for tomorrow.',
        maintenance: '10 min: Light flashcard review only.',
        targetTab: 'tracker',
        weakTag: 'Review',
      });
      continue;
    }

    if (day === 1) {
      const mins = splitMinutes(dailyMin, [1, 1.2, 1.2, 1]);
      days.push({
        day,
        dateStr,
        phase: 1,
        isRest: false,
        totalMin: dailyMin,
        focus: `Personalized Baseline Diagnostic (${profile.module})`,
        arFocus: `تشخيص مستواك الحقيقي + خطة مخصصة لهدف ${targetBand.toFixed(1)}`,
        resource: resourceLabel,
        blocks: [
          { min: mins[0], label: `Foundation: Grammar Lesson 1 (${currentBand <= 5 ? 'Core Tenses' : 'Accuracy Check'})`, tab: 'foundation' },
          { min: mins[1], label: 'Listening: Diagnostic Part 1 (Form & Distractors)', tab: 'listening' },
          { min: mins[2], label: isGeneral ? 'Reading: Scanning workplace/general text' : 'Reading: Diagnostic Passage 1 (Scanning)', tab: 'reading' },
          { min: mins[3], label: `Writing: 100-word ${isGeneral ? 'letter/opinion' : 'opinion'} sample + analyzer`, tab: 'writing' },
        ],
        deliverable: `Log your Day 1 baseline scores in Tracker and run the strict Writing Analyzer for ${profile.name || 'yourself'}.`,
        maintenance: '15 min: Grammar Lesson 1 quiz + 5 spelling dictation words.',
        targetTab: 'foundation',
        weakTag: 'Diagnostic',
      });
      continue;
    }

    if (isFinalDay) {
      const mins = splitMinutes(Math.min(dailyMin, 30), [1, 1, 1]);
      days.push({
        day,
        dateStr,
        phase: 4,
        isRest: false,
        totalMin: mins.reduce((a, b) => a + b, 0),
        focus: `Exam-Day Warm-Up — Target Band ${targetBand.toFixed(1)}!`,
        arFocus: 'إحماء خفيف قبل الامتحان — ثق في تحضيرك!',
        resource: 'Strategy Checklist',
        blocks: [
          { min: mins[0], label: 'Light English ear warm-up (easy audio)', tab: 'listening' },
          { min: mins[1], label: 'Skim Writing templates (overview/thesis/linkers)', tab: 'strategy' },
          { min: mins[2], label: 'Checklist: word limits, plural -s, never leave blanks!', tab: 'tracker' },
        ],
        deliverable: 'Stay calm, manage your timer strictly, and execute the habits you practiced!',
        maintenance: '15 min: Calm warm-up + early rest.',
        targetTab: 'strategy',
        weakTag: 'Exam Day',
      });
      continue;
    }

    // Regular personalized day!
    const primarySkill = weightedPool[(day - 2) % weightedPool.length];
    const secondarySkill = weightedPool[(day + 1) % weightedPool.length];
    const pMeta = SKILL_META[primarySkill];
    const sMeta = SKILL_META[secondarySkill];
    const drillIdx = (day + phase) % 5;

    // Pick a targeted weakArea focus for this day
    const customWeak = weakAreas.length
      ? WEAK_AREA_OPTIONS.find((w) => w.id === weakAreas[(day - 1) % weakAreas.length])
      : null;

    const blocks = [];
    if (dailyMin <= 45) {
      // Short daily budget (30-45m): sharp 2-block focus!
      const mins = splitMinutes(dailyMin, [1.5, 1]);
      blocks.push({ min: mins[0], label: `${primarySkill}: ${pMeta.drills[drillIdx]}`, tab: pMeta.tab });
      blocks.push({
        min: mins[1],
        label: hasSpellingGap && day % 2 === 0
          ? 'Spelling Dictation (8 tricky words)'
          : hasGrammarGap && phase === 1
            ? `Grammar Lesson ${((day - 1) % 10) + 1} + Quiz`
            : 'Vocab Collocations (6 words) + Error Log',
        tab: hasGrammarGap || hasVocabGap || hasSpellingGap ? 'foundation' : 'tracker',
      });
    } else if (phase === 1) {
      const mins = splitMinutes(dailyMin, [1.2, 1.3, 1.0, 0.8]);
      blocks.push({ min: mins[0], label: `Grammar Lesson ${((day - 1) % 10) + 1} + Quiz`, tab: 'foundation' });
      blocks.push({ min: mins[1], label: `${primarySkill}: ${pMeta.drills[drillIdx]}`, tab: pMeta.tab });
      blocks.push({ min: mins[2], label: hasSpellingGap ? 'Spelling Audio Dictation (10 words)' : 'Vocab Collocations + Flashcards', tab: 'foundation' });
      blocks.push({ min: mins[3], label: customWeak ? `Target Weak Area: ${customWeak.label}` : `Light ${secondarySkill} warm-up`, tab: customWeak?.tab || sMeta.tab });
    } else if (phase === 2) {
      const mins = splitMinutes(dailyMin, [0.9, 1.5, 1.2, 0.8]);
      blocks.push({ min: mins[0], label: `Strategy Review: ${customWeak ? customWeak.label : `${primarySkill} question types`}`, tab: 'strategy' });
      blocks.push({ min: mins[1], label: `${primarySkill}: ${pMeta.drills[drillIdx]}${isGeneral && primarySkill === 'Writing' ? ' (General letter focus)' : ''}`, tab: pMeta.tab });
      blocks.push({ min: mins[2], label: `${secondarySkill}: ${sMeta.drills[(drillIdx + 2) % 5]}`, tab: sMeta.tab });
      blocks.push({ min: mins[3], label: 'Vocab/Spelling + Log mistakes in Error Log', tab: day % 2 === 0 ? 'foundation' : 'tracker' });
    } else if (phase === 3) {
      const mins = splitMinutes(dailyMin, [1.7, 1.3, 1.0]);
      blocks.push({ min: mins[0], label: `TIMED ${primarySkill}: ${pMeta.drills[drillIdx]} (strict clock!)`, tab: pMeta.tab });
      blocks.push({ min: mins[1], label: `TIMED ${secondarySkill}: Exam-speed drill`, tab: sMeta.tab });
      blocks.push({ min: mins[2], label: 'Deep Error Analysis + Fix #1 recurring trap', tab: 'tracker' });
    } else {
      // Phase 4: Full Mock cycles
      const isLR = day % 2 === 0;
      if (isLR) {
        const mins = splitMinutes(dailyMin, [1.1, 1.8, 1.0]);
        blocks.push({ min: mins[0], label: 'MOCK Listening (exam conditions, no pause!)', tab: 'listening' });
        blocks.push({ min: mins[1], label: 'MOCK Reading (strict timer, zero blanks!)', tab: 'reading' });
        blocks.push({ min: mins[2], label: 'Convert /40 → Band & audit every mistake', tab: 'tracker' });
      } else {
        const mins = splitMinutes(dailyMin, [1.8, 1.0, 1.1]);
        blocks.push({ min: mins[0], label: 'MOCK Writing: Task 1 + Task 2 (strict clock)', tab: 'writing' });
        blocks.push({ min: mins[1], label: 'MOCK Speaking: Full 3-part simulation', tab: 'speaking' });
        blocks.push({ min: mins[2], label: 'Strict Examiner review + upgrade 1 paragraph', tab: 'writing' });
      }
    }

    const focusTitle =
      phase === 4
        ? (day % 2 === 0 ? 'Full Mock Cycle: Listening + Reading' : 'Full Mock Cycle: Writing + Speaking')
        : `${primarySkill} Focus${customWeak ? ` · ${customWeak.label}` : ` + ${secondarySkill}`}`;

    days.push({
      day,
      dateStr,
      phase,
      isRest: false,
      totalMin: blocks.reduce((a, b) => a + b.min, 0),
      focus: focusTitle,
      arFocus:
        phase === 4
          ? (day % 2 === 0 ? 'امتحان تجريبي كامل: الاستماع + القراءة' : 'امتحان تجريبي كامل: الكتابة + المحادثة')
          : `تركيز على ${pMeta.arLabel}${customWeak ? ` — ${customWeak.ar}` : ''}`,
      resource: resourceLabel,
      blocks,
      deliverable: `Complete ${blocks.length} timed blocks (${dailyMin}m total) and log at least 1 score or mistake in Tracker.`,
      maintenance: `15 min: ${primarySkill} micro-drill + ${hasSpellingGap ? '5 spelling words' : '5 collocations'}.`,
      targetTab: pMeta.tab,
      weakTag: weakSkills.includes(primarySkill) ? `Weak: ${primarySkill}` : primarySkill,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    totalDays,
    dailyMin,
    phases,
    days,
    feasibility: evaluateFeasibility(profile),
  };
}
