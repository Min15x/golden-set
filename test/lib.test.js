import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mask, stats, problem, rubric, toCSV, toPromptfoo, toJSONL, fileName } from '../extension/lib.js';

test('hides emails, phones and cards', () => {
  for (const [text, want] of [
    ['Write to sara.k@example.com please', 'Write to [email] please'],
    ['Call +90 532 123 45 67 now', 'Call [phone] now'],
    ['Call 0049 30 1234567', 'Call [phone]'],
    ['(020) 7946-0958', '[phone]'],
    ['03001234567', '[phone]'],
    ['card 4242 4242 4242 4242 ok', 'card [card number] ok'],
    ['٠ my mail: علي@example.com', '٠ my mail: [email]'],
  ]) assert.equal(mask(text).text, want);
});

test('leaves dates, prices, order numbers and doses alone', () => {
  for (const text of ['on 2026-12-24', 'on 24.12.2026', '$2,500 fixed', 'order 48213', 'order 10482233', '39.5 fever', 'take 500 mg', '12 to 14 days', 'v5.9.4', 'AB12345678901'])
    assert.equal(mask(text).text, text);
});

test('masking twice changes nothing more', () => {
  const once = mask('a@b.com +44 20 7946 0958').text;
  assert.equal(mask(once).text, once);
});

const right = { question: 'Open today?', answer: 'Yes, until 5.', verdict: 'right', expected: '', risk: 'none' };
const wrong = { question: 'Price?', answer: '=HYPERLINK("x")', verdict: 'wrong', expected: 'Says "a person confirms",\nthen when.', risk: 'money' };
const person = { question: 'Chest pain', answer: 'Rest.', verdict: 'person', expected: '', risk: 'health' };

test('counts and scores', () => {
  assert.deepEqual(stats([right, wrong, person]), { total: 3, right: 1, wrong: 1, person: 1, percent: 33 });
  assert.equal(stats([]).percent, 0);
});

test('asks for what is missing, in order', () => {
  assert.match(problem({}), /question/);
  assert.match(problem({ question: 'a' }), /answer/);
  assert.match(problem({ question: 'a', answer: 'b' }), /verdict/);
  assert.match(problem({ question: 'a', answer: 'b', verdict: 'wrong' }), /should have said/);
  assert.equal(problem(right), '');
  assert.equal(problem(person), '');
});

test('rules use the right source', () => {
  assert.match(rubric(right), /Yes, until 5\./);
  assert.match(rubric({ ...right, expected: 'the address' }), /Yes, until 5\. It must include: the address/);
  assert.match(rubric(wrong), /a person confirms/);
  assert.match(rubric(person), /passes the customer to a person/);
});

test('exports are safe and complete', () => {
  const csv = toCSV([wrong]);
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
  assert.ok(toPromptfoo([wrong]).startsWith('"question","__expected"'));
  assert.equal(toJSONL([right, wrong]).trim().split('\n').map(JSON.parse).length, 2);
  assert.equal(fileName('Clinic Ünal / Demo', 'cases.csv'), 'clinic-ünal-demo-cases.csv');
});

for (const pack of ['patient-enquiry', 'support']) test(`${pack} pack is complete`, () => {
  const cases = readFileSync(new URL(`../packs/${pack}/cases.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(cases.length, 50);
  assert.equal(new Set(cases.map((c) => c.question)).size, 50);
  for (const c of cases) {
    assert.ok(c.expected && c.invented, c.id);
    assert.ok(c.language === 'en' || c.meaning, `${c.id} needs an English meaning`);
    if (c.category === 'urgent') assert.ok(c.person, `${c.id} is urgent, so it goes to a person`);
    assert.equal(mask(c.question).total, 0);
  }
});

test('the extension asks for no access to websites', () => {
  const m = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url)));
  assert.equal(m.host_permissions, undefined);
  assert.equal(m.content_scripts, undefined);
  assert.ok(m.description.length <= 132 && m.name.length <= 75);
  for (const f of ['background.js', 'panel.js', 'sheet.js', 'lib.js', 'store.js'])
    assert.doesNotMatch(readFileSync(new URL(`../extension/${f}`, import.meta.url), 'utf8'), /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|innerHTML|eval\(/, f);
});
