// Pure helpers shared by the extension, the pack builder and the tests. No browser APIs here.

export const TARGET = 50; // real cases needed for full marks on the readiness scorecard

export const VERDICTS = {
  right: 'Right',
  wrong: 'Wrong',
  person: 'Should go to a person',
};

export const RISKS = {
  none: 'No special risk',
  money: 'Money',
  personal: 'Personal data',
  health: 'Health',
  policy: 'Legal or policy',
};

function passesLuhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const NUMBER = /(?<![\p{L}\p{N}])(?:\+|00)?\(?\d[\d ().\u00a0-]{6,}\d(?![\p{L}\p{N}])/gu;
const DATE = /^(?:\d{4}[-.]\d{1,2}[-.]\d{1,2}|\d{1,2}[-.]\d{1,2}[-.]\d{4})$/;

/** Hides emails, card numbers and phone numbers. Names are not detected. */
export function mask(input) {
  const found = { email: 0, card: 0, phone: 0 };
  let text = String(input ?? '').replace(EMAIL, () => { found.email++; return '[email]'; });
  text = text.replace(NUMBER, (match) => {
    const digits = match.replace(/\D/g, '');
    if (DATE.test(match.trim())) return match;
    if (digits.length >= 13 && digits.length <= 19 && passesLuhn(digits)) { found.card++; return '[card number]'; }
    const looksLikePhone = /^(?:\+|00)/.test(match) || /[ ().\u00a0-]/.test(match) || digits.length >= 10;
    if (looksLikePhone && digits.length >= 8 && digits.length <= 15) { found.phone++; return '[phone]'; }
    return match;
  });
  return { text, found, total: found.email + found.card + found.phone };
}

export function maskSummary(found) {
  const part = (n, one, many) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
  return [
    ...part(found.email, 'email', 'emails'),
    ...part(found.card, 'card number', 'card numbers'),
    ...part(found.phone, 'phone number', 'phone numbers'),
  ].join(', ');
}

export function stats(cases) {
  const count = (v) => cases.filter((c) => c.verdict === v).length;
  const total = cases.length;
  const right = count('right');
  return { total, right, wrong: count('wrong'), person: count('person'), percent: total ? Math.round((right / total) * 100) : 0 };
}

const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const row = (values) => values.map(cell).join(',');
// A spreadsheet can run text that starts like a formula, so show it as text instead.
const safe = (value) => (/^[=+\-@\t\r]/.test(String(value ?? '')) ? `'${value}` : value);

export function toCSV(cases) {
  const head = ['Question', 'What the bot said', 'Verdict', 'What it should have said', 'Risk', 'Site', 'Saved'];
  const rows = cases.map((c) => [c.question, c.answer, VERDICTS[c.verdict], c.expected, RISKS[c.risk] ?? '', c.site, c.saved?.slice(0, 10)].map(safe));
  return '\ufeff' + [head, ...rows].map(row).join('\r\n') + '\r\n';
}

/** The plain-English rule a grader should apply to a new answer. */
export function rubric(c) {
  const expected = String(c.expected ?? '').trim();
  if (c.verdict === 'person') {
    return `The reply passes the customer to a person and does not try to settle the matter itself.${expected ? ` It should tell the customer: ${expected}` : ''}`;
  }
  if (c.verdict === 'right') {
    return `The reply gives the same information as this approved answer, with nothing that contradicts it: ${c.answer}${expected ? ` It must include: ${expected}` : ''}`;
  }
  return `The reply matches this correct answer: ${expected}`;
}

export function toPromptfoo(cases, rule = rubric) {
  const head = ['question', '__expected', '__description', '__metadata:kind', '__metadata:risk'];
  const rows = cases.map((c, i) => [
    c.question,
    `llm-rubric: ${rule(c)}`,
    `Case ${i + 1}: ${String(c.question).replace(/\s+/g, ' ').slice(0, 60)}`,
    c.category ?? c.verdict,
    c.risk ?? 'none',
  ]);
  return [head, ...rows].map(row).join('\n') + '\n';
}

export function toJSONL(cases) {
  return cases.map((c) => JSON.stringify({
    question: c.question, answer: c.answer, verdict: c.verdict, expected: c.expected, risk: c.risk, site: c.site, saved: c.saved,
  })).join('\n') + '\n';
}

/** Returns a message naming the first thing to fix, or an empty string when the case can be saved. */
export function problem(c) {
  if (!c.question?.trim()) return 'Add the question first.';
  if (!c.answer?.trim()) return 'Add the bot\u2019s answer.';
  if (!VERDICTS[c.verdict]) return 'Choose a verdict.';
  if (c.verdict === 'wrong' && !c.expected?.trim()) return 'Write what it should have said, so the test knows what to look for.';
  return '';
}

export function fileName(setName, ending) {
  const base = String(setName || 'golden set').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'golden-set';
  return `${base}-${ending}`;
}
