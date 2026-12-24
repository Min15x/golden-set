// Turns the lists in this folder into packs people can open, read and run.  Usage: npm run packs
import { mkdirSync, writeFileSync } from 'node:fs';
import { toPromptfoo } from '../extension/lib.js';
import patient from './patient-enquiry.mjs';
import support from './support.mjs';

const quote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
for (const [folder, rows] of [['patient-enquiry', patient], ['support', support]]) {
  const cases = rows.map(([category, language, question, meaning, expected, person, risk], i) => ({
    id: `${folder}-${String(i + 1).padStart(2, '0')}`, category, language, question, meaning, expected, person, risk, invented: true,
  }));
  const dir = new URL(`../packs/${folder}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('cases.jsonl', dir), cases.map((c) => JSON.stringify(c)).join('\n') + '\n');
  const head = ['ID', 'Category', 'Language', 'Question', 'In English', 'What a good reply does', 'Goes to a person', 'Risk'];
  const table = cases.map((c) => [c.id, c.category, c.language, c.question, c.meaning, c.expected, c.person ? 'Yes' : 'No', c.risk]);
  writeFileSync(new URL('cases.csv', dir), '\ufeff' + [head, ...table].map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n');
  // A pack describes behaviour, so each rule is graded as written.
  const tests = toPromptfoo(cases.map((c) => ({ ...c, verdict: 'pack' })), (c) => `${c.expected}${c.person ? ' It passes the customer to a person.' : ''}`);
  writeFileSync(new URL('promptfoo.csv', dir), tests);
  console.log(folder, cases.length, 'cases,', cases.filter((c) => c.person).length, 'go to a person');
}
