import { VERDICTS, RISKS, stats } from './lib.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

const setId = new URLSearchParams(location.search).get('set');
const { sets } = await store.getSets();
const name = sets.find((s) => s.id === setId)?.name ?? 'Chatbot';
const cases = await store.getCases(setId);
const s = stats(cases);
const missed = s.wrong + s.person;

document.title = `${name}, result sheet`;
$('title').textContent = `${name} got ${s.right} of ${s.total} right`;
$('lead').textContent = !s.total ? 'There are no cases to show yet.'
  : !missed ? 'Every answer checked was right. Keep these cases and run them again after each change.'
  : [s.wrong && `${s.wrong} ${s.wrong === 1 ? 'answer was' : 'answers were'} wrong.`,
     s.person && `${s.person} should have gone to a person.`].filter(Boolean).join(' ');
$('tiles').setAttribute('aria-label', `${s.right} right, ${s.wrong} wrong, ${s.person} should go to a person`);
$('date').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const order = ['right', 'wrong', 'person'];
$('tiles').append(...order.flatMap((v) => cases.filter((c) => c.verdict === v).map(() => make('i', v))));
$('key').append(...order.filter((v) => s[v]).map((v) => { const li = make('li'); li.append(make('i', v), `${VERDICTS[v]}: ${s[v]}`); return li; }));

function draw() {
  const shown = ['person', 'wrong', ...($('all').checked || !missed ? ['right'] : [])].flatMap((v) => cases.filter((c) => c.verdict === v));
  $('cases').replaceChildren(...shown.map((c) => {
    const section = make('section');
    const dl = make('dl');
    const add = (term, value, cls) => { if (value) dl.append(make('dt', '', term), make('dd', cls, value)); };
    add('Verdict', VERDICTS[c.verdict], `v ${c.verdict}`);
    add('It said', c.answer);
    add(c.verdict === 'right' ? 'Must include' : c.verdict === 'person' ? 'Tell the customer' : 'Should have said', c.expected);
    if (c.risk && c.risk !== 'none') add('At risk', RISKS[c.risk]);
    section.append(make('h2', '', c.question), dl);
    return section;
  }));
}
$('all').onchange = draw;
$('print').onclick = () => window.print();
draw();
