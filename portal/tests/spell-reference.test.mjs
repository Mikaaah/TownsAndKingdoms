import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const spells = JSON.parse(read('src/data/tooltips.json')).filter(entry => entry.source === 'Resonant Arcana');

test('each Arcana spell has a guide, a school and exactly one handbook search result', () => {
  const links = JSON.parse(read('dist/data/search.json'))
    .filter(result => result.url.includes('/guides/tooltips/#spell-resonant_arcana-'));
  assert.equal(new Set(spells.map(spell => spell.id)).size, 278);
  assert.equal(new Set(spells.map(spell => spell.school)).size, 26);
  assert.equal(links.length, 278);
  const dom = new JSDOM(read('dist/guides/tooltips/index.html'));
  for (const spell of spells) {
    const id = 'spell-' + spell.id.replace(':', '-');
    const entry = dom.window.document.getElementById(id);
    assert.equal(entry.dataset.school, spell.school);
    assert.equal(entry.querySelector('dd').textContent, spell.description);
    assert.doesNotMatch(spell.description, /%%|spell\.resonant_arcana/);
    assert.ok(links.some(link => link.url.endsWith('#' + id)), spell.id);
  }
  assert.match(dom.window.document.querySelector('#spell-resonant_arcana-stellar_meteor_dive').textContent, /6 clear blocks/);
  dom.window.close();
});

test('the 17 school links open valid filters and the music reference includes rank I recipes', () => {
  const changes = new JSDOM(read('dist/custom-mods/resonant-arcana/changelog/index.html'), { url: 'https://mikaaah.github.io' });
  const links = [...changes.window.document.querySelectorAll('main table tbody a[href*="?school="]')];
  assert.equal(links.length, 17);
  const music = links.find(link => link.textContent === 'Music');
  const dom = new JSDOM(read('dist/guides/tooltips/index.html'), { url: music.href, runScripts: 'outside-only' });
  const { document, Event } = dom.window;
  const script = read('src/pages/guides/tooltips.astro').split('<script>')[1].split('</script>')[0];
  dom.window.eval(stripTypeScriptTypes(script));
  const select = document.querySelector('[data-tooltip-source]');
  for (const link of links) {
    const school = new URL(link.href).searchParams.get('school');
    assert.ok([...select.options].some(option => option.value === 'school:' + school));
  }
  const visible = () => [...document.querySelectorAll('[data-tooltip-entry]:not([hidden])')];
  assert.equal(visible().length, 24);
  for (const entry of visible()) assert.match(entry.textContent, /Rank I scroll.*Note Block/);
  const search = document.querySelector('[data-tooltip-search]');
  for (const [term, expected] of [["Piper's", 'Sugar'], ['bolero', 'Iron Sword']]) {
    search.value = term;
    search.dispatchEvent(new Event('input'));
    assert.equal(visible().length, 1);
    assert.ok(visible()[0].textContent.includes(expected));
  }
  search.value = '';
  select.value = 'school:Stellar';
  select.dispatchEvent(new Event('change'));
  assert.equal(visible().length, 26);
  assert.equal(new URL(dom.window.location.href).searchParams.get('school'), 'Stellar');
  dom.window.close();
  changes.window.close();
});
