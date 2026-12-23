'use strict';
const byId = id => document.getElementById(id);
const query = byId('query');
const sort = byId('sort');
const statusLine = byId('status');
const results = byId('results');
const more = byId('more');
const params = new URLSearchParams(location.search);
const data = {};
let mode = 'words';
let term = '';
let matches = [];
let shown = 0;

const theme = byId('theme');
function setLight(light) {
  document.documentElement.classList.toggle('light', light);
  theme.title = light ? 'Mörkt läge' : 'Ljust läge';
  theme.setAttribute('aria-label', theme.title);
}
let lightMode = false;
try { lightMode = localStorage.getItem('sv-cv-theme') === 'light'; } catch {}
setLight(lightMode);
theme.onclick = () => {
  lightMode = !lightMode;
  setLight(lightMode);
  try { localStorage.setItem('sv-cv-theme', lightMode ? 'light' : 'dark'); } catch {}
};

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
}

for (const button of document.querySelectorAll('[data-open]')) {
  button.onclick = () => byId(button.dataset.open).showModal();
}

function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

// Legacy notes contain Latin lookalikes inside Cyrillic words.
const cyrillic = {ă:'ӑ', ĕ:'ӗ', ç:'ҫ', Ă:'Ӑ', Ĕ:'Ӗ', Ç:'Ҫ'};
function displayText(value) {
  return value.normalize('NFC').replace(/[а-яёӑӗҫӳăĕç]+/giu, word =>
    /[а-яёӑӗҫӳ]/iu.test(word) ? word.replace(/[ăĕç]/giu, c => cyrillic[c]) : word);
}

function fold(value) {
  return displayText(value).toLowerCase();
}

function marked(value, lang) {
  const node = element('span');
  if (lang) node.lang = lang;
  const text = displayText(value);
  const lower = fold(text);
  let start = 0;
  while (term) {
    const index = lower.indexOf(term, start);
    if (index < 0) break;
    node.append(text.slice(start, index), element('mark', text.slice(index, index + term.length)));
    start = index + term.length;
  }
  node.append(text.slice(start));
  return node;
}

function entry(row) {
  const first = sort.value;
  const second = first === 'sv' ? 'cv' : 'sv';
  const notes = [row.body, row.comment, row.words, row.source].filter(Boolean);
  const extra = notes.length > 0;
  const card = element(extra ? 'details' : 'div');
  card.className = 'card';
  const pair = element(extra ? 'summary' : 'div');
  pair.className = 'pair';
  for (const lang of [first, second]) pair.append(marked(row[lang] || '—', lang));
  card.append(pair);
  for (const value of notes) {
    const p = element('p');
    if (value === row.source) p.append('Källa: ');
    if (value === row.words) p.append('Ord: ');
    p.append(marked(value));
    card.append(p);
    if (p.querySelector('mark')) card.open = true;
  }
  return card;
}

function appendPage() {
  const page = matches.slice(shown, shown + 40);
  results.append(...page.map(entry));
  shown += page.length;
  more.hidden = shown >= matches.length;
}

function refresh() {
  if (!data.sentences || !data.words) return;
  term = fold(query.value.trim());
  const lang = sort.value;
  const compare = new Intl.Collator(lang, {sensitivity:'accent'}).compare;
  for (const key of ['words', 'sentences']) {
    const filtered = data[key].filter(row => row.search.includes(term));
    byId(key).querySelector('span').textContent = filtered.length.toLocaleString('sv');
    byId(key).setAttribute('aria-pressed', key === mode);
    if (key === mode) matches = filtered;
  }
  // Put direct matches in either language ahead of hits in notes.
  const rank = row => {
    if (!term) return row[lang] ? 0 : 1;
    const pair = [row.sv, row.cv].filter(Boolean).map(value => fold(value.trim()));
    if (pair.includes(term)) return 0;
    if (pair.some(value => value.startsWith(term))) return 1;
    return pair.some(value => value.includes(term)) ? 2 : 3;
  };
  matches.sort((a,b) => rank(a)-rank(b) || compare(a[lang]?.trim() || '', b[lang]?.trim() || ''));
  statusLine.className = matches.length ? 'sr' : '';
  statusLine.textContent = matches.length ? matches.length + (mode === 'words' ? ' ord' : ' meningar') :
    'Inga träffar här. Prova den andra fliken eller ändra sökningen.';
  results.replaceChildren();
  shown = 0;
  appendPage();
}

function setupSearch() {
  for (const letter of 'ӑӗҫӳåäö') {
    const button = element('button', letter);
    button.lang = 'ӑӗҫӳ'.includes(letter) ? 'cv' : 'sv';
    button.onclick = () => {
      query.setRangeText(letter, query.selectionStart, query.selectionEnd, 'end');
      query.focus();
      refresh();
    };
    byId('letters').append(button);
  }
  for (const key of ['words','sentences']) {
    byId(key).onclick = () => { mode = key; refresh(); };
  }
  query.oninput = sort.onchange = refresh;
  more.onclick = () => {
    const firstNew = shown;
    appendPage();
    const card = results.children[firstNew];
    card.tabIndex = -1;
    card.focus({preventScroll:true});
  };
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey &&
        event.target !== query && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      query.focus();
    }
  });
  refresh();
}

function kiosk() {
  byId('dictionary').hidden = true;
  byId('kiosk').hidden = false;
  const delay = Math.min(2147483, Math.max(1, Number(params.get('interval')) || 600)) * 1000;
  const pause = byId('pause');
  let timer, current, paused = false;
  function schedule() {
    clearTimeout(timer);
    if (!paused) timer = setTimeout(next, delay);
  }
  function next() {
    const words = data.words;
    let index = Math.floor(Math.random() * words.length);
    if (index === current) index = (index + 1) % words.length;
    current = index;
    const card = entry(words[index]);
    card.open = true;
    byId('slide').replaceChildren(card);
    schedule();
  }
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? 'Fortsätt' : 'Pausa';
    schedule();
  };
  byId('next').onclick = next;
  next();
}

async function load(key) {
  const response = await fetch('data/' + key + '.jsonl');
  if (!response.ok) throw Error(key);
  data[key] = (await response.text()).trim().split(/\r?\n/).map(line => {
    const row = JSON.parse(line);
    row.search = fold([row.sv,row.cv,row.body,row.comment,row.words,row.source].join('\n'));
    return row;
  });
}
Promise.all(['words','sentences'].map(load)).then(() => {
  if (params.get('kiosk')) kiosk();
  else setupSearch();
}).catch(error => {
  console.error(error);
  statusLine.textContent = 'Kunde inte läsa ordboken. Ladda om sidan för att försöka igen.';
});
