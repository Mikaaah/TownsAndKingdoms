const lookup = document.querySelector('#lookup');
const query = lookup.querySelector('#mob-query');
const filter = lookup.querySelector('#mob-filter');
const more = lookup.querySelector('#toggle-mobs');
const total = lookup.querySelector('#mob-count');
const normalize = text => text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const rows = Array.from(lookup.querySelectorAll('tbody tr'), row => ({
  row,
  terms: normalize(row.dataset.terms),
  note: normalize(row.querySelector('.note')?.textContent || ''),
}));
const limit = 6;
let expanded = false;

function showMatches() {
  const words = normalize(query.value).split(' ');
  const match = text => words.every(word => text.includes(word) ||
    (word.length > 3 && word.endsWith('s') && (' ' + text + ' ').includes(' ' + word.slice(0, -1) + ' ')));
  // Only fall back to notes for items such as a boss weapon. A reference to
  // Ignis in the Ignited Revenant's notes should never imply Ignis is farmable.
  const useNotes = !rows.some(({terms}) => match(terms));
  let count = 0;
  for (const {row, terms, note} of rows) {
    const status = row.dataset.status;
    const matches = filter.value === 'all' || filter.value === status ||
      (filter.value === 'ordinary' && status === 'excluded') ||
      (filter.value === 'eye' && row.hasAttribute('data-eye'));
    const hit = matches && match(useNotes ? terms + ' ' + note : terms);
    if (hit) count++;
    row.hidden = !hit || (!expanded && count > limit);
  }
  total.textContent = count > limit && !expanded ? 'Showing ' + limit + ' of ' + count + ' results'
    : count + (count === 1 ? ' result' : ' results');
  lookup.querySelector('.no-mobs').hidden = count !== 0;
  more.hidden = count <= limit;
  more.textContent = expanded ? 'Show fewer' : 'Show all ' + count;
  more.setAttribute('aria-expanded', String(expanded));
}

function resetList() {
  expanded = false;
  showMatches();
}

query.addEventListener('input', resetList);
filter.addEventListener('change', resetList);
lookup.querySelector('#clear-mobs').addEventListener('click', () => {
  query.value = '';
  filter.value = 'all';
  resetList();
  query.focus();
});
more.addEventListener('click', () => {
  expanded = !expanded;
  showMatches();
  if (!expanded) query.focus();
});
lookup.querySelector('.filters').hidden = false;
showMatches();

const calculator = document.querySelector('[data-gear-chance]');
const level = calculator.querySelector('#mob-level');
const cycles = calculator.querySelector('#cycles');
const chance = Number(calculator.dataset.gearChance);
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

function calculate() {
  const odds = JSON.parse(level.selectedOptions[0].dataset.odds);
  const count = Number(cycles.value);
  const mythic = chance * parseFloat(odds.Mythic) / 100;
  const probability = 100 * (1 - (1 - mythic) ** count);
  calculator.querySelector('#expected-gear').textContent = format.format(count * chance);
  calculator.querySelector('#expected-mythics').textContent = format.format(count * mythic);
  calculator.querySelector('#mythic-chance').textContent = probability >= 99.995 ? '>99.99%' : probability.toFixed(2) + '%';
  for (const row of calculator.querySelectorAll('[data-grade]')) {
    const percent = odds[row.dataset.grade];
    row.querySelector('.track span').style.width = percent;
    row.querySelector('strong').textContent = percent;
  }
}

for (const control of [level, cycles]) {
  control.disabled = false;
  control.addEventListener('change', calculate);
}
calculate();
