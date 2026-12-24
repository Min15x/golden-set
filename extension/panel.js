import { TARGET, VERDICTS, RISKS, mask, maskSummary, stats, problem, toCSV, toPromptfoo, toJSONL, fileName } from './lib.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const FIELDS = ['question', 'answer', 'expected'];
let sets = [];
let current = '';
let cases = [];
let editing = null;
let site = '';
let naming = 'new';

for (const [value, text] of Object.entries(RISKS)) $('risk').add(new Option(text, value));

const verdict = () => document.querySelector('[name=verdict]:checked')?.value ?? '';

function show(view) {
  const list = view === 'list';
  $('view-add').hidden = list;
  $('view-list').hidden = !list;
  $('tab-add').setAttribute('aria-pressed', String(!list));
  $('tab-list').setAttribute('aria-pressed', String(list));
}

function describeExpected() {
  const v = verdict();
  $('expected-label').textContent = v === 'right' ? 'Anything it must always include (optional)'
    : v === 'person' ? 'What the customer should be told (optional)' : 'What it should have said';
}

function draw() {
  $('set').replaceChildren(...sets.map((s) => new Option(s.name, s.id, false, s.id === current)));
  const s = stats(cases);
  const tiles = Array.from({ length: Math.max(TARGET, 0) }, (_, i) => {
    const tile = document.createElement('i');
    if (cases[i]) tile.className = cases[i].verdict;
    return tile;
  });
  $('tiles').replaceChildren(...tiles);
  $('tiles').setAttribute('aria-label', `${s.right} right, ${s.wrong} wrong, ${s.person} should go to a person`);
  const strong = document.createElement('strong');
  strong.textContent = s.total;
  $('count').replaceChildren(strong, s.total >= TARGET ? `${s.percent}% right. Run these on every change.` : `of ${TARGET} cases`);
  $('tab-list').textContent = s.total ? `Cases (${s.total})` : 'Cases';
  $('empty').hidden = s.total > 0;
  for (const b of document.querySelectorAll('.exports button')) b.disabled = !s.total;
  $('set-remove').hidden = !s.total && sets.length < 2;

  $('cases').replaceChildren(...[...cases].reverse().map((c) => {
    const li = document.createElement('li');
    const make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
    const line = make('div', 'row', '');
    const edit = make('button', 'plain', 'Edit');
    const del = make('button', 'plain danger', 'Delete');
    edit.type = del.type = 'button';
    edit.onclick = () => startEdit(c);
    confirmClick(del, 'Delete for good?', async () => { await store.removeCase(current, c.id); if (editing === c.id) reset(); await load(); });
    line.append(make('span', `tag ${c.verdict}`, VERDICTS[c.verdict]), edit, del);
    li.append(make('p', 'q', c.question), make('p', 'a', c.answer), line);
    return li;
  }));
}

// The first press asks, the second does it. Moving away cancels.
function confirmClick(button, question, action) {
  const label = button.textContent;
  let armed = false;
  button.onclick = () => { if (armed) return action(); armed = true; button.textContent = question; };
  button.onblur = () => { armed = false; button.textContent = label; };
}

async function load() {
  ({ sets, current } = await store.getSets());
  cases = await store.getCases(current);
  draw();
}

function reset() {
  $('case').reset();
  editing = null;
  site = '';
  $('save').textContent = 'Save case';
  $('error').textContent = '';
  $('masked').hidden = true;
  describeExpected();
}

function startEdit(c) {
  reset();
  editing = c.id;
  site = c.site;
  for (const f of FIELDS) $(f).value = c[f] ?? '';
  $('risk').value = c.risk;
  document.querySelector(`[name=verdict][value=${c.verdict}]`).checked = true;
  $('save').textContent = 'Save changes';
  $('saved').textContent = '';
  describeExpected();
  show('add');
  $('question').focus();
}

function tellMasked(found) {
  const text = maskSummary(found);
  $('masked').hidden = !text;
  if (text) $('masked').textContent = `Hidden for privacy: ${text}. Names aren\u2019t detected, so check for those.`;
}

async function takeIncoming() {
  const { incoming } = await chrome.storage.session.get('incoming');
  if (!incoming) return;
  await chrome.storage.session.remove('incoming');
  show('add');
  if (editing) reset();
  $('saved').textContent = '';
  $('error').textContent = '';
  $(incoming.field).value = incoming.text;
  site = incoming.site;
  tellMasked(incoming.found);
}

$('case').onsubmit = async (event) => {
  event.preventDefault();
  const item = { verdict: verdict(), risk: $('risk').value, site };
  const found = { email: 0, card: 0, phone: 0 };
  for (const f of FIELDS) {
    const m = mask($(f).value.trim());
    item[f] = m.text;
    for (const k in found) found[k] += m.found[k];
  }
  const wrong = problem(item);
  $('error').textContent = wrong;
  if (wrong) return;
  if (editing) item.id = editing;
  await store.saveCase(current, item);
  const text = maskSummary(found);
  const done = editing ? 'Changes saved.' : 'Case saved.';
  reset();
  $('saved').textContent = text ? `${done} Hidden for privacy: ${text}.` : done;
  await load();
};
$('case').oninput = () => { $('saved').textContent = ''; describeExpected(); };
$('clear').onclick = () => { reset(); $('saved').textContent = ''; };
$('tab-add').onclick = () => show('add');
$('tab-list').onclick = () => show('list');

$('set').onchange = async () => { await store.useSet($('set').value); reset(); await load(); };
function askName(mode) {
  naming = mode;
  $('set-form').hidden = false;
  $('set-name-label').textContent = mode === 'new' ? 'New chatbot' : 'New name';
  $('set-name').value = mode === 'new' ? '' : sets.find((s) => s.id === current).name;
  $('set-name').focus();
}
$('set-new').onclick = () => askName('new');
$('set-edit').onclick = () => askName('rename');
$('set-cancel').onclick = () => { $('set-form').hidden = true; };
$('set-form').onsubmit = async (event) => {
  event.preventDefault();
  const name = $('set-name').value.trim();
  if (!name) return;
  if (naming === 'new') { await store.addSet(name); reset(); } else await store.renameSet(current, name);
  $('set-form').hidden = true;
  await load();
};
confirmClick($('set-remove'), 'Delete all of it for good?', async () => { await store.removeSet(current); $('set-remove').blur(); reset(); await load(); });

function download(text, ending, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = fileName(sets.find((s) => s.id === current).name, ending);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
$('x-csv').onclick = () => download(toCSV(cases), 'cases.csv', 'text/csv');
$('x-promptfoo').onclick = () => download(toPromptfoo(cases), 'promptfoo.csv', 'text/csv');
$('x-jsonl').onclick = () => download(toJSONL(cases), 'cases.jsonl', 'application/jsonl');
$('sheet').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL(`sheet.html?set=${current}`) });

chrome.storage.session.onChanged.addListener((changes) => { if (changes.incoming?.newValue) takeIncoming(); });
await load();
describeExpected();
await takeIncoming();
