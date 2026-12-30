// Official-style IELTS raw-to-band conversion, word-limit checks,
// strict rule-based Writing & Speaking diagnostics (no inflated scores!).

export function listeningRawToBand(raw) {
  if (raw >= 39) return 9.0;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8.0;
  if (raw >= 32) return 7.5;
  if (raw >= 30) return 7.0;
  if (raw >= 26) return 6.5;
  if (raw >= 23) return 6.0;
  if (raw >= 18) return 5.5;
  if (raw >= 16) return 5.0;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4.0;
  if (raw >= 8) return 3.5;
  if (raw >= 6) return 3.0;
  if (raw >= 4) return 2.5;
  return raw > 0 ? 2.0 : 0;
}

export function academicReadingRawToBand(raw) {
  if (raw >= 39) return 9.0;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8.0;
  if (raw >= 33) return 7.5;
  if (raw >= 30) return 7.0;
  if (raw >= 27) return 6.5;
  if (raw >= 23) return 6.0;
  if (raw >= 19) return 5.5;
  if (raw >= 15) return 5.0;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4.0;
  if (raw >= 8) return 3.5;
  if (raw >= 6) return 3.0;
  if (raw >= 4) return 2.5;
  return raw > 0 ? 2.0 : 0;
}

export function sectionRawToScaledBand(raw, total, skill = 'reading') {
  if (!total || total <= 0) return 0;
  const scaled = Math.round((raw / total) * 40);
  return skill === 'listening' ? listeningRawToBand(scaled) : academicReadingRawToBand(scaled);
}

export function roundIeltsOverall(scores) {
  const valid = scores.filter((s) => typeof s === 'number' && s > 0);
  if (valid.length === 0) return 0;
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  const floor = Math.floor(avg);
  const frac = avg - floor;
  if (frac < 0.25) return floor;
  if (frac < 0.75) return floor + 0.5;
  return floor + 1.0;
}

export function normalizeAnswer(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'()\[\]]/g, '')
    .replace(/\s+/g, ' ');
}

export function countWords(str) {
  const cleaned = String(str || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function checkWordLimit(answer, maxWords, allowNumber = true) {
  if (!maxWords) return { ok: true, words: countWords(answer), numbers: 0 };
  const tokens = String(answer || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let words = 0;
  let numbers = 0;
  tokens.forEach((tok) => {
    const clean = tok.replace(/[.,!?;:"'()£$%€]/g, '');
    if (/^\d+([.,/-]\d+)*$/.test(clean)) numbers += 1;
    else if (clean.length > 0) words += 1;
  });
  if (words > maxWords) {
    return {
      ok: false,
      words,
      numbers,
      reason: `Exceeds limit: ${words} word(s) used (max ${maxWords}${allowNumber ? ' + a number' : ''}).`,
    };
  }
  if (!allowNumber && numbers > 0) {
    return {
      ok: false,
      words,
      numbers,
      reason: `Numbers are not allowed for this question (WORDS ONLY).`,
    };
  }
  if (allowNumber && numbers > 1) {
    return {
      ok: false,
      words,
      numbers,
      reason: `More than one number used (${numbers}). Limit allows at most a number.`,
    };
  }
  return { ok: true, words, numbers };
}

export function gradeObjectiveQuestion(q, userAnswer) {
  const raw = String(userAnswer || '').trim();
  if (!raw) return { correct: false, empty: true, limitError: null };

  if (q.maxWords) {
    const limit = checkWordLimit(raw, q.maxWords, q.allowNumber !== false);
    if (!limit.ok) {
      return { correct: false, empty: false, limitError: limit.reason };
    }
  }

  const normUser = normalizeAnswer(raw);
  const accepted = Array.isArray(q.answer) ? q.answer : [q.answer];
  const isCorrect = accepted.some((acc) => normalizeAnswer(acc) === normUser);

  // Detect close spelling typo (useful coaching signal!)
  let nearMiss = false;
  if (!isCorrect) {
    nearMiss = accepted.some((acc) => {
      const a = normalizeAnswer(acc);
      return a.length >= 4 && levenshtein(a, normUser) <= 2;
    });
  }

  return { correct: isCorrect, empty: false, limitError: null, nearMiss };
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

// Common IELTS spelling mistakes dictionary (for Writing & Spelling checks)
export const COMMON_MISSPELLINGS = {
  enviroment: 'environment',
  goverment: 'government',
  neccessary: 'necessary',
  necesary: 'necessary',
  accomodation: 'accommodation',
  acommodation: 'accommodation',
  recieve: 'receive',
  beleive: 'believe',
  seperate: 'separate',
  definately: 'definitely',
  definatly: 'definitely',
  occured: 'occurred',
  begining: 'beginning',
  becuase: 'because',
  beacuse: 'because',
  wich: 'which',
  alot: 'a lot',
  untill: 'until',
  sucess: 'success',
  succesful: 'successful',
  diffrent: 'different',
  importent: 'important',
  educaton: 'education',
  teh: 'the',
  thier: 'their',
  collegue: 'colleague',
  temprature: 'temperature',
  febuary: 'February',
  wendsday: 'Wednesday',
  libary: 'library',
  questionaire: 'questionnaire',
  garantee: 'guarantee',
  shedule: 'schedule',
  recommand: 'recommend',
  exersize: 'exercise',
  advantag: 'advantage',
  disadvantag: 'disadvantage',
  polition: 'pollution',
  polution: 'pollution',
  sociaty: 'society',
  nowdays: 'nowadays',
  peopel: 'people',
  childrens: 'children',
  informations: 'information',
  advices: 'advice',
  equipments: 'equipment',
  knowledges: 'knowledge',
  researches: 'research',
};

const GRAMMAR_PATTERNS = [
  { regex: /\bi am agree\b/gi, issue: '"I am agree"', fix: '"I agree" (agree is already a verb, no "am")' },
  { regex: /\bi am disagree\b/gi, issue: '"I am disagree"', fix: '"I disagree"' },
  { regex: /\bi didn'?t went\b/gi, issue: '"didn\'t went"', fix: '"didn\'t go" (base verb after did/didn\'t)' },
  { regex: /\bmore better\b/gi, issue: '"more better"', fix: '"better" (double comparative error)' },
  { regex: /\bmore easier\b/gi, issue: '"more easier"', fix: '"easier" (double comparative error)' },
  { regex: /\bmore faster\b/gi, issue: '"more faster"', fix: '"faster"' },
  { regex: /\bpeople is\b/gi, issue: '"people is"', fix: '"people are" ("people" is plural)' },
  { regex: /\bpeople has\b/gi, issue: '"people has"', fix: '"people have"' },
  { regex: /\bthere are a lot of [a-z]+ is\b/gi, issue: 'Plural/singular mismatch', fix: 'Check subject-verb agreement' },
  { regex: /\beveryday\s+(people|we|i|they)\b/gi, issue: '"everyday" vs "every day"', fix: 'Use "every day" (two words) for frequency' },
  { regex: /\bincreased dramatic\b/gi, issue: '"increased dramatic"', fix: '"increased dramatically" (need an adverb after a verb)' },
  { regex: /\bdecreased dramatic\b/gi, issue: '"decreased dramatic"', fix: '"decreased dramatically"' },
  { regex: /\bincreased sharp\b/gi, issue: '"increased sharp"', fix: '"increased sharply"' },
  { regex: /\bincreased significant\b/gi, issue: '"increased significant"', fix: '"increased significantly"' },
  { regex: /\bdiscuss about\b/gi, issue: '"discuss about"', fix: '"discuss" (no preposition "about")' },
  { regex: /\bexplain about\b/gi, issue: '"explain about"', fix: '"explain" (usually no "about")' },
  { regex: /\bdepend of\b/gi, issue: '"depend of"', fix: '"depend on"' },
  { regex: /\binstead to\b/gi, issue: '"instead to"', fix: '"instead of + -ing/noun"' },
  { regex: /\binternet is play\b/gi, issue: '"is play"', fix: '"plays" (remove "is")' },
  { regex: /\bcan to\b/gi, issue: '"can to"', fix: '"can + base verb" (no "to")' },
  { regex: /\bmust to\b/gi, issue: '"must to"', fix: '"must + base verb" (no "to")' },
  { regex: /\bshould to\b/gi, issue: '"should to"', fix: '"should + base verb" (no "to")' },
  { regex: /\bwill to\b/gi, issue: '"will to"', fix: '"will + base verb"' },
  { regex: /\bfor make\b/gi, issue: '"for make"', fix: '"to make" or "for making"' },
  { regex: /\bfor improve\b/gi, issue: '"for improve"', fix: '"to improve" or "for improving"' },
  { regex: /\bif i will\b/gi, issue: '"if I will"', fix: '"if I [present simple], I will..." (1st Conditional rule)' },
  { regex: /\bif people will\b/gi, issue: '"if people will"', fix: '"if people [present simple], ... will..."' },
  { regex: /\bin my point of view\b/gi, issue: '"in my point of view"', fix: '"from my point of view" OR "in my view"' },
  { regex: /\baccording to me\b/gi, issue: '"according to me"', fix: '"in my opinion" / "from my perspective"' },
  { regex: /\bmake a research\b/gi, issue: '"make a research"', fix: '"conduct/do research" (uncountable)' },
  { regex: /\bdo a mistake\b/gi, issue: '"do a mistake"', fix: '"make a mistake"' },
  { regex: /\bnow a days\b/gi, issue: '"now a days"', fix: '"nowadays" (one word)' },
  { regex: /\b(?!I\b)(?<![.?!]\s)i\b/g, issue: 'Lowercase "i"', fix: 'Always capitalize pronoun "I"' },
  { regex: /\binformations\b/gi, issue: '"informations"', fix: '"information" (uncountable)' },
  { regex: /\badvices\b/gi, issue: '"advices"', fix: '"advice" (uncountable)' },
  { regex: /\bequipments\b/gi, issue: '"equipments"', fix: '"equipment" (uncountable)' },
  { regex: /\bchildrens\b/gi, issue: '"childrens"', fix: '"children" (already plural)' },
  { regex: /\bwomens\b/gi, issue: '"womens"', fix: '"women"' },
  { regex: /\bmens\b/gi, issue: '"mens"', fix: '"men"' },
  { regex: /\bdoesn'?t\s+(goes|makes|has|plays|works|takes|gives|uses|needs|wants)\b/gi, issue: 'Verb form after doesn\'t', fix: 'Use base verb after "doesn\'t" (e.g., "doesn\'t go")' },
  { regex: /\bit\s+is\s+logic\b/gi, issue: '"it is logic"', fix: '"it is logical" (need adjective "logical")' },
  { regex: /\bin\s+the\s+other\s+hand\b/gi, issue: '"in the other hand"', fix: '"on the other hand"' },
  { regex: /\bthe\s+society\b/gi, issue: '"the society" (general)', fix: 'Usually "society" (no "the") when speaking generally' },
  { regex: /\bthe\s+education\s+is\b/gi, issue: '"the education is" (general)', fix: 'Usually "education is" (no "the") when speaking generally' },
];

const LINKERS = [
  'however', 'moreover', 'furthermore', 'therefore', 'consequently', 'nevertheless',
  'although', 'though', 'whereas', 'while', 'despite', 'in spite of', 'because',
  'since', 'for example', 'for instance', 'in contrast', 'on the other hand',
  'in addition', 'as a result', 'overall', 'in conclusion', 'to conclude',
  'firstly', 'secondly', 'finally', 'meanwhile', 'subsequently', 'similarly',
  'specifically', 'particularly', 'compared to', 'in comparison', 'not only',
];

const TREND_VERBS = [
  'increase', 'increased', 'rise', 'rose', 'grow', 'grew', 'climb', 'climbed',
  'surge', 'surged', 'peak', 'peaked', 'decrease', 'decreased', 'decline', 'declined',
  'drop', 'dropped', 'fall', 'fell', 'fluctuate', 'fluctuated', 'stabilise', 'stabilize',
  'remained', 'accounted', 'represented', 'comprised', 'outnumbered', 'exceeded',
  'dramatically', 'significantly', 'sharply', 'gradually', 'steadily', 'slightly',
  'roughly', 'approximately', 'respectively', 'overall',
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'of', 'to', 'in', 'on',
  'at', 'for', 'with', 'by', 'from', 'as', 'that', 'this', 'these', 'those', 'and', 'or', 'but',
  'it', 'its', 'they', 'them', 'their', 'we', 'our', 'you', 'your', 'he', 'she', 'his', 'her',
  'can', 'will', 'would', 'should', 'could', 'may', 'might', 'have', 'has', 'had', 'do', 'does',
  'did', 'not', 'very', 'more', 'most', 'some', 'many', 'much', 'also', 'into', 'about', 'than',
  'there', 'which', 'who', 'what', 'when', 'where', 'how', 'if', 'so', 'such', 'all', 'one', 'two',
]);

export function analyzeWriting(text, taskType = 'task2', chartType = '') {
  const trimmed = String(text || '').trim();
  const minWords = taskType === 'task1' ? 150 : 250;
  const wordsArr = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = wordsArr.length;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : [];
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 2)
    : [];

  const lower = trimmed.toLowerCase();

  // Grammar findings
  const grammarIssues = [];
  GRAMMAR_PATTERNS.forEach((p) => {
    const matches = trimmed.match(p.regex);
    if (matches && matches.length > 0) {
      grammarIssues.push({
        issue: p.issue,
        fix: p.fix,
        count: matches.length,
        sample: matches[0],
      });
    }
  });

  // Spelling findings
  const spellingIssues = [];
  const seenSpell = new Set();
  wordsArr.forEach((raw) => {
    const clean = raw.toLowerCase().replace(/[^a-z']/g, '');
    if (clean && COMMON_MISSPELLINGS[clean] && COMMON_MISSPELLINGS[clean].toLowerCase() !== clean && !seenSpell.has(clean)) {
      seenSpell.add(clean);
      spellingIssues.push({ wrong: raw.replace(/[^a-zA-Z']/g, ''), right: COMMON_MISSPELLINGS[clean] });
    }
  });

  // Linkers used
  const linkersUsed = LINKERS.filter((l) => {
    const re = new RegExp(`\\b${l.replace(/\s+/g, '\\s+')}\\b`, 'i');
    return re.test(lower);
  });

  // Task 1 specific checks
  const hasOverview = /\b(overall|in general|to summarise|to summarize|broadly speaking)\b/i.test(lower);
  const trendTermsUsed = TREND_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(lower));
  const hasPassive = /\b(is|are|was|were|been|being)\s+\w+(ed|en|built|made|sold|produced|removed|replaced|constructed|converted|transformed|expanded|demolished|added)\b/i.test(lower);
  const hasNumbers = /\d+/.test(trimmed);

  // Task 2 specific checks
  const hasPosition = /\b(i (strongly |completely |partly )?(agree|disagree|believe)|in my (opinion|view)|my view is|this essay (will )?(argue|discuss|examine)|outweigh)\b/i.test(lower);
  const hasExample = /\b(for example|for instance|such as|specifically|a clear example|in particular)\b/i.test(lower);
  const hasConclusion = /\b(in conclusion|to conclude|to sum up|in summary)\b/i.test(lower);

  // Lexical stats & repetition
  const contentWords = wordsArr
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const freq = {};
  contentWords.forEach((w) => {
    freq[w] = (freq[w] || 0) + 1;
  });
  const repeatedWords = Object.entries(freq)
    .filter(([, c]) => c >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const uniqueRatio = contentWords.length ? new Set(contentWords).size / contentWords.length : 0;

  // Sentence length variety
  const avgSentLen = sentences.length
    ? Math.round(wordCount / sentences.length)
    : 0;
  const complexMarkers = (lower.match(/\b(which|who|where|whose|although|even though|whereas|while|because|since|unless|if|when|before|after|that)\b/g) || []).length;

  // STRICT non-inflated diagnostic band estimates (rule-based, capped honestly!)
  let taScore = 4.0;
  if (wordCount === 0) taScore = 0;
  else {
    const ratio = wordCount / minWords;
    if (ratio >= 1.0) taScore = 6.0;
    else if (ratio >= 0.85) taScore = 5.5;
    else if (ratio >= 0.65) taScore = 4.5;
    else if (ratio >= 0.4) taScore = 3.5;
    else taScore = 3.0;

    if (taskType === 'task1') {
      if (hasOverview) taScore += 0.5;
      else taScore -= 0.5; // Major IELTS penalty for missing overview!
      if (chartType === 'Process Diagram' && hasPassive) taScore += 0.5;
      if (chartType !== 'Process Diagram' && chartType !== 'Map' && hasNumbers) taScore += 0.5;
      if (chartType !== 'Process Diagram' && !hasNumbers && chartType !== 'Map') taScore -= 0.5;
    } else {
      if (hasPosition) taScore += 0.5;
      if (hasExample) taScore += 0.5;
      if (!hasConclusion && wordCount >= 180) taScore -= 0.5;
    }
    taScore = clampBand(taScore, 2.5, 7.5);
  }

  let ccScore = 4.0;
  if (wordCount === 0) ccScore = 0;
  else {
    if (paragraphs.length >= 4) ccScore = 6.5;
    else if (paragraphs.length === 3) ccScore = 6.0;
    else if (paragraphs.length === 2) ccScore = 5.0;
    else ccScore = 4.0;

    if (linkersUsed.length >= 5) ccScore += 0.5;
    else if (linkersUsed.length <= 1) ccScore -= 0.5;
    if (wordCount < minWords * 0.6) ccScore = Math.min(ccScore, 4.5);
    ccScore = clampBand(ccScore, 2.5, 7.5);
  }

  let lrScore = 4.0;
  if (wordCount === 0) lrScore = 0;
  else {
    if (uniqueRatio >= 0.76 && wordCount >= minWords * 0.8) lrScore = 6.5;
    else if (uniqueRatio >= 0.66) lrScore = 6.0;
    else if (uniqueRatio >= 0.55) lrScore = 5.5;
    else lrScore = 4.5;

    if (spellingIssues.length >= 4) lrScore -= 1.0;
    else if (spellingIssues.length >= 2) lrScore -= 0.5;
    if (repeatedWords.length >= 3) lrScore -= 0.5;
    if (taskType === 'task1' && trendTermsUsed.length >= 4) lrScore += 0.5;
    lrScore = clampBand(lrScore, 2.5, 7.5);
  }

  let graScore = 4.0;
  if (wordCount === 0) graScore = 0;
  else {
    graScore = 6.0;
    const errTotal = grammarIssues.reduce((s, g) => s + g.count, 0);
    if (errTotal === 0 && complexMarkers >= 4 && avgSentLen >= 12 && avgSentLen <= 26) graScore = 7.0;
    else if (errTotal <= 1 && complexMarkers >= 2) graScore = 6.0;
    else if (errTotal <= 3) graScore = 5.0;
    else if (errTotal <= 6) graScore = 4.5;
    else graScore = 3.5;

    if (avgSentLen > 0 && avgSentLen < 9) graScore -= 0.5;
    if (avgSentLen > 32) graScore -= 0.5;
    if (wordCount < 60) graScore = Math.min(graScore, 4.0);
    graScore = clampBand(graScore, 2.5, 7.5);
  }

  const overall = roundIeltsOverall([taScore, ccScore, lrScore, graScore]);

  // Top 1 rule to fix immediately (priority order)
  let topRule = 'Write regularly and check every sentence for subject + verb agreement.';
  if (wordCount < minWords) {
    topRule = `UNDER WORD COUNT (${wordCount}/${minWords}): Never submit below ${minWords} words (${taskType === 'task1' ? 'Task 1' : 'Task 2'}). Add one clear supporting idea + example.`;
  } else if (taskType === 'task1' && !hasOverview) {
    topRule = 'MISSING OVERVIEW: In Task 1, an Overview paragraph ("Overall, ...") is mandatory to get Band 6.0+ in Task Achievement.';
  } else if (paragraphs.length < (taskType === 'task1' ? 3 : 4)) {
    topRule = `PARAGRAPHING: Separate your response clearly with blank lines (${taskType === 'task1' ? 'Intro + Overview + 2 Body paragraphs' : 'Intro + Body 1 + Body 2 + Conclusion'}).`;
  } else if (grammarIssues.length > 0) {
    topRule = `FIX GRAMMAR RULE #1: ${grammarIssues[0].issue} → ${grammarIssues[0].fix}`;
  } else if (spellingIssues.length > 0) {
    topRule = `FIX SPELLING #1: "${spellingIssues[0].wrong}" → "${spellingIssues[0].right}"`;
  } else if (taskType === 'task2' && !hasExample) {
    topRule = 'ADD SPECIFIC EXAMPLES: Use "For example, ..." or "For instance, ..." with a concrete situation in each body paragraph.';
  } else if (repeatedWords.length > 0) {
    topRule = `REDUCE REPETITION: "${repeatedWords[0][0]}" was repeated ${repeatedWords[0][1]} times. Paraphrase it with synonyms or pronouns.`;
  } else {
    topRule = 'Good foundation! Now upgrade sentence variety (one complex sentence with although/whereas/which per paragraph) and paste your essay into an AI Examiner for deep logic grading.';
  }

  return {
    wordCount,
    minWords,
    paragraphs: paragraphs.length,
    sentences: sentences.length,
    avgSentLen,
    complexMarkers,
    uniqueRatio: Math.round(uniqueRatio * 100),
    linkersUsed,
    trendTermsUsed,
    hasOverview,
    hasPassive,
    hasNumbers,
    hasPosition,
    hasExample,
    hasConclusion,
    grammarIssues,
    spellingIssues,
    repeatedWords,
    scores: { ta: taScore, cc: ccScore, lr: lrScore, gra: graScore, overall },
    topRule,
  };
}

export function analyzeSpeakingTranscript(part1Answers = [], part2Text = '', part2Seconds = 0, part3Answers = []) {
  const combined = [...part1Answers.map((a) => a.text), part2Text, ...part3Answers.map((a) => a.text)]
    .filter(Boolean)
    .join(' ');
  const wordsArr = combined.trim() ? combined.trim().split(/\s+/).filter(Boolean) : [];
  const wordCount = wordsArr.length;

  const fillerMatches = combined.match(/\b(um+|uh+|er+|ah+|hmm+|like|you know|actually|basically)\b/gi) || [];
  const fillerCount = fillerMatches.length;

  const shortPart1 = part1Answers.filter((a) => countWords(a.text) > 0 && countWords(a.text) < 10);
  const p2Words = countWords(part2Text);
  const p2Wpm = part2Seconds >= 10 ? Math.round((p2Words / part2Seconds) * 60) : 0;

  const grammarIssues = [];
  GRAMMAR_PATTERNS.forEach((p) => {
    const m = combined.match(p.regex);
    if (m && m.length) grammarIssues.push({ issue: p.issue, fix: p.fix, count: m.length });
  });

  const contentWords = wordsArr
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const uniqueRatio = contentWords.length ? Math.round((new Set(contentWords).size / contentWords.length) * 100) : 0;

  const linkersUsed = LINKERS.filter((l) => new RegExp(`\\b${l.replace(/\s+/g, '\\s+')}\\b`, 'i').test(combined.toLowerCase()));

  // Strict automated estimates (Pronunciation is NOT auto-scored without acoustic analysis!)
  let fluency = 4.0;
  if (wordCount === 0) fluency = 0;
  else {
    fluency = 5.5;
    if (p2Words >= 160) fluency += 0.5;
    if (p2Words < 90 && part2Text) fluency -= 1.0;
    if (shortPart1.length >= 3) fluency -= 0.5;
    if (fillerCount >= 8) fluency -= 1.0;
    else if (fillerCount >= 4) fluency -= 0.5;
    if (linkersUsed.length >= 4) fluency += 0.5;
    fluency = clampBand(fluency, 2.5, 7.5);
  }

  let vocab = 4.0;
  if (wordCount === 0) vocab = 0;
  else {
    vocab = uniqueRatio >= 72 ? 6.5 : uniqueRatio >= 60 ? 5.5 : 4.5;
    if (wordCount < 100) vocab = Math.min(vocab, 4.5);
    vocab = clampBand(vocab, 2.5, 7.5);
  }

  let grammar = 4.0;
  if (wordCount === 0) grammar = 0;
  else {
    const errTotal = grammarIssues.reduce((s, g) => s + g.count, 0);
    grammar = errTotal === 0 && wordCount >= 120 ? 6.5 : errTotal <= 2 ? 5.5 : errTotal <= 5 ? 4.5 : 3.5;
    grammar = clampBand(grammar, 2.5, 7.5);
  }

  return {
    wordCount,
    p2Words,
    p2Wpm,
    fillerCount,
    shortPart1Count: shortPart1.length,
    uniqueRatio,
    linkersUsed,
    grammarIssues,
    scores: {
      fluency,
      vocab,
      grammar,
      pronunciation: null, // Honest: browser cannot judge accent/intonation strictly
      overallPartial: roundIeltsOverall([fluency, vocab, grammar]),
    },
  };
}

function clampBand(val, min, max) {
  const rounded = Math.round(val * 2) / 2;
  return Math.max(min, Math.min(max, rounded));
}

export function buildExaminerPromptWriting(taskType, chartOrEssayType, promptText, essayText) {
  return `You are my official, strict IELTS Examiner (NO inflated scores, NO sugarcoating).
Grade my ${taskType === 'task1' ? 'Academic Writing Task 1' : 'Writing Task 2'} (${chartOrEssayType}) strictly using the official IELTS Band Descriptors (${taskType === 'task1' ? 'TA' : 'TR'}, CC, LR, GRA).

PROMPT:
${promptText}

MY RESPONSE (${countWords(essayText)} words):
${essayText}

Please give me:
1. Exact Band score for each criterion (${taskType === 'task1' ? 'TA' : 'TR'}, CC, LR, GRA) + Overall Band.
2. Line-by-line error corrections (Original -> Corrected -> Exact Rule).
3. One Band 7.5+ rewrite of my weakest paragraph.
4. One concrete rule I must fix immediately before my next essay.
5. Keep feedback direct, honest, and explain key mistakes briefly in Arabic if helpful.`;
}

export function buildExaminerPromptSpeaking(part1, cueCard, part2Text, part3) {
  const p1 = part1.map((x, i) => `Q${i + 1}: ${x.question}\nA: ${x.text || '(skipped)'}`).join('\n\n');
  const p3 = part3.map((x, i) => `Q${i + 1}: ${x.question}\nA: ${x.text || '(skipped)'}`).join('\n\n');
  return `You are my official, strict IELTS Speaking Examiner (NO inflated scores, NO sugarcoating).
Grade this full IELTS Speaking transcript strictly on Fluency & Coherence, Lexical Resource, and Grammatical Range & Accuracy (note: audio pronunciation must be self-checked separately).

--- PART 1 ---
${p1}

--- PART 2 CUE CARD ---
${cueCard.title}
${cueCard.bullets.map((b) => `- ${b}`).join('\n')}
My Talk:
${part2Text || '(skipped)'}

--- PART 3 ---
${p3}

Please give me:
1. Strict Band scores for FC, LR, GRA + estimated band.
2. Exact repeated mistakes with natural B2/C1 fixes.
3. One Band 7.5+ upgraded version of my Part 2 talk.
4. Top 2 priorities to improve before my next mock test.`;
}
