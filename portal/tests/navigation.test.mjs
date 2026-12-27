import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { JSDOM } from 'jsdom';

const root=resolve(import.meta.dirname,'..');
const route=name=>readFileSync(resolve(root,'dist',name?name+'/index.html':'index.html'),'utf8');
test('navigation exposes the feature, custom-mod and community routes',()=>{
 const dom=new JSDOM(route(''));
 const links=new Set(Array.from(dom.window.document.querySelectorAll('#site-sidebar a')).map(a=>a.getAttribute('href')));
 for(const page of ['features/','releases/','custom-mods/','servers/','guides/server-setup/','discord/','support/','faq/'])assert(links.has('/TownsAndKingdoms/'+page),page);
 const pagesByGroup = {
  Character: ['guides/epic-fight','weapons','loot','loot/affixes','mechanics'],
  Practical: ['recipes','mods','custom-mods','tutorials','guides/drygmy','guides/player-shops'],
  World: ['bosses','dungeons','dimensions'],
  Tools: ['skills','gear'],
 };
 for(const [group,pages] of Object.entries(pagesByGroup)){
  const nav=dom.window.document.querySelector(`#site-sidebar nav[aria-label="${group}"]`);
  assert.deepEqual([...nav.querySelectorAll('a')].map(link=>link.getAttribute('href')),pages.map(page=>`/TownsAndKingdoms/${page}/`));
 }
 const doc=dom.window.document;
 assert.ok(doc.querySelector('.brand img[src$="/quest-ui/home.png"]'));
 assert.ok(doc.querySelector('#theme-toggle img[src$="/quest-ui/settings.png"]'));
 assert.equal(doc.querySelector('#site-sidebar img[src*="/quest-ui/"], .version-switch img[src*="/quest-ui/"]'),null);
 const iconHashes = [...doc.querySelectorAll('#site-sidebar a')].map(link => {
  const icons = link.querySelectorAll('img');
  assert.equal(icons.length, 1, link.textContent.trim());
  const src = icons[0].getAttribute('src');
  assert.match(src, /^\/TownsAndKingdoms\/media\/quest-icons\//);
  assert.doesNotMatch(src, /mechanism/);
  const art = readFileSync(resolve(root, 'dist', src.replace('/TownsAndKingdoms/', '')));
  return createHash('sha256').update(art).digest('hex');
 });
 assert.equal(new Set(iconHashes).size, iconHashes.length, 'Each sidebar entry has distinct artwork');
 dom.window.close();
});
test('the dated Update Log and 1.0.1 patch notes link to each other', () => {
 const logUrl = 'https://mikaaah.github.io/TownsAndKingdoms/releases/';
 const updateLog = new JSDOM(route('releases'), { url: logUrl });
 const patch = new JSDOM(route('releases/1-0-1'), { url: `${logUrl}1-0-1/` });
 const doc = updateLog.window.document;
 assert.equal(doc.querySelector('main h1').textContent, 'Update Log');
 const dates = [...doc.querySelectorAll('main article time')].map(time => time.dateTime);
 assert.deepEqual(dates, dates.toSorted().reverse());
 assert.equal(doc.querySelector('#v1-0-1 time').dateTime, '2026-11-28');
 assert.equal(doc.querySelector('#v1-0-0 time').dateTime, '2026-11-27');
 assert.ok([...doc.querySelectorAll('#v1-0-1 a')].some(link => link.href === patch.window.location.href));
 assert.ok(doc.querySelector('#v1-0-0 a[href="https://www.curseforge.com/minecraft/modpacks/towns-kingdoms/files/9851328"]'));
 const backLink = patch.window.document.querySelector('main a.release-back');
 assert.equal(backLink.textContent.trim(), 'Back to Update Log');
 assert.equal(backLink.href, logUrl);
 assert.ok(backLink.compareDocumentPosition(patch.window.document.querySelector('h1')) & patch.window.Node.DOCUMENT_POSITION_FOLLOWING);
 assert.ok(patch.window.document.getElementById('teleport-cooldowns'));
 updateLog.window.close();
 patch.window.close();
});
test('mobile navigation opens, closes on Escape and closes after selecting a link',()=>{
 const dom=new JSDOM(route(''),{url:'https://mikaaah.github.io/TownsAndKingdoms/',runScripts:'outside-only'});
 const {window}=dom;
 Object.defineProperty(window,'innerWidth',{value:375,writable:true});
 const source=readFileSync(resolve(root,'src/scripts/global.ts'),'utf8').replaceAll('import.meta.env.BASE_URL',JSON.stringify('/TownsAndKingdoms/')).replaceAll('import.meta.url',JSON.stringify('https://mikaaah.github.io/TownsAndKingdoms/global.js'));
 window.eval(stripTypeScriptTypes(source,{mode:'strip'}).replace(/export\s*\{\s*\};?/g,''));
 const button=window.document.querySelector('#menu-toggle'),sidebar=window.document.querySelector('#site-sidebar');
 const backdrop=window.document.querySelector('#nav-backdrop');
 assert.equal(sidebar.inert,true);assert.equal(backdrop.hidden,true);
 button.click();assert.equal(button.getAttribute('aria-expanded'),'true');assert.equal(button.getAttribute('aria-label'),'Close navigation');assert(sidebar.classList.contains('is-open'));
 assert.equal(sidebar.inert,false);assert.equal(backdrop.hidden,false);
 assert.equal(window.document.activeElement,sidebar.querySelector('a'));
 window.document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 assert.equal(button.getAttribute('aria-expanded'),'false');assert(!sidebar.classList.contains('is-open'));
 assert.equal(sidebar.inert,true);assert.equal(backdrop.hidden,true);assert.equal(window.document.activeElement,button);
 button.click();
 const event=new window.MouseEvent('click',{bubbles:true,cancelable:true});sidebar.querySelector('a').addEventListener('click',e=>e.preventDefault(),{once:true});sidebar.querySelector('a').dispatchEvent(event);
 assert(!sidebar.classList.contains('is-open'));assert.equal(button.getAttribute('aria-label'),'Open navigation');
 const css=readFileSync(resolve(root,'src/styles/global.css'),'utf8');
 assert.match(css,/\.sidebar\.is-open\{[^}]*transform:translateX\(0\)/);
 assert(!css.includes('.sidebar.open{'));
 button.click();assert(sidebar.classList.contains('is-open'));window.innerWidth=1200;window.dispatchEvent(new window.Event('resize'));assert.equal(button.getAttribute('aria-expanded'),'false');assert(!sidebar.classList.contains('is-open'));
 assert.equal(sidebar.inert,false);assert.equal(backdrop.hidden,true);
 window.innerWidth=375;window.dispatchEvent(new window.Event('resize'));button.click();backdrop.click();
 assert.equal(sidebar.inert,true);assert.equal(button.getAttribute('aria-expanded'),'false');assert.equal(window.document.activeElement,button);
 button.click();button.focus();button.click();
 assert.equal(button.getAttribute('aria-expanded'),'false');
 button.click();
 const themeToggle=window.document.querySelector('#theme-toggle');themeToggle.focus();
 assert.equal(button.getAttribute('aria-expanded'),'false');assert.equal(window.document.activeElement,themeToggle);
 dom.window.close();
});
test('features use actual weapon and profession artwork, and custom mods match the installed manifest',()=>{
 const features=new JSDOM(route('features')),custom=new JSDOM(route('custom-mods'));
 const art=features.window.document.querySelectorAll('.feature-weapon-art img,.feature-professions img');
 assert(art.length>=12);
 for(const image of art){const path=image.getAttribute('src').replace('/TownsAndKingdoms/','');assert(existsSync(resolve(root,'public',path)),path);}
 const entries=custom.window.document.querySelectorAll('.custom-mod');assert.equal(entries.length,9);
 const installed=JSON.parse(readFileSync(resolve(root,'src/data/mods.json'),'utf8'));
 const official=new Set(installed.map(mod=>mod.url));
 for(const entry of entries){const link=Array.from(entry.querySelectorAll('a')).find(a=>a.href.includes('curseforge.com'));assert(link);assert(official.has(link.href));}
 features.window.close();custom.window.close();
});
test('Nether and End cards open their own exploration sections', () => {
 const dom = new JSDOM(route('dimensions'), { url: 'https://mikaaah.github.io/TownsAndKingdoms/dimensions/' });
 const doc = dom.window.document;
 const search = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
 const bosses = JSON.parse(readFileSync(resolve(root, 'dist/data/bosses.json'), 'utf8'));
 const bossIds = new Set(bosses.map(boss => boss.id));
 for (const [id, names] of [
  ['nether', ['Jaden', 'Ignis']],
  ['end', ['Enderscape', 'The Beyond', 'Ender Dragon']],
 ]) {
  const card = doc.querySelector(`.card-link[href="#${id}"]`);
  assert.ok(card, id);
  const section = doc.getElementById(id);
  assert.ok(section?.matches('section'), id);
  for (const name of names) assert.ok(section.textContent.includes(name), name);
  const encounters = [...section.querySelectorAll('a[href*="/bosses/#boss="]')];
  assert.ok(encounters.length >= 3, id);
  for (const link of encounters) {
   const encounter = new URLSearchParams(link.hash.slice(1)).get('boss');
   assert.ok(bossIds.has(encounter), encounter);
  }
  assert.ok(search.some(entry => entry.url === `/TownsAndKingdoms/dimensions/#${id}`), id);
 }
 dom.window.close();
});

test('release history starts with Capes, Concertos & Contraptions and links only verified files', () => {
  const versions = [
    ['1.2.1', '2026-12-22', '10528249', null],
    ['1.2.0', '2026-12-20', 'all', null],
    ['1.1.3', '2026-12-17', 'all', null],
    ['1.1.2', '2026-12-14', 'all', null],
    ['1.1.1', '2026-12-13', '10270980', null],
    ['1.1.0', '2026-12-11', '10225868', '10270254'],
    ['1.0.4', '2026-12-01', '9955710', '9963556'],
    ['1.0.3h1', '2026-11-30', '9938004', null],
    ['1.0.2', '2026-11-29', '9887299', null],
    ['1.0.1', '2026-11-28', '9876454', '9876644'],
    ['1.0.0', '2026-11-27', '9851328', '9851935'],
  ];
  const search = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
  const log = new JSDOM(route('releases'));
  const published = [...log.window.document.querySelectorAll('main article')];
  assert.equal(published.length, versions.length);
  for (const [index, [version, date, client, server]] of versions.entries()) {
    const article = published[index];
    assert.equal(article.id, 'v' + version.replaceAll('.', '-'));
    assert.equal(article.querySelector('time').dateTime, date);
    const [notes, ...files] = article.querySelectorAll('.release-links a');
    assert.deepEqual(files.map(a => a.href.split('/').pop()), [client, server].filter(Boolean));
    assert.ok(search.some(doc => doc.url === notes.href && doc.name.includes(version)), version);
    if (index >= 7) continue;
    const page = new JSDOM(route(notes.href.split('/TownsAndKingdoms/')[1].slice(0, -1)));
    const main = page.window.document.querySelector('main');
    assert.ok(main.querySelectorAll('section h2').length >= 3);
    assert.equal(main.querySelector('time').dateTime, date);
    if (client === 'all') {
      assert.equal(files[0].textContent, 'Browse CurseForge files');
      assert.equal(files[0].href, 'https://www.curseforge.com/minecraft/modpacks/towns-kingdoms/files/all');
      assert.equal(main.querySelector('.button-row a').textContent, files[0].textContent);
    }
    assert.deepEqual([...main.querySelectorAll('.button-row a')].map(a => a.href), files.map(a => a.href));
    page.window.close();
  }
  assert.match(published[0].querySelector('h2').textContent, /1\.2\.1 · Capes, Concertos & Contraptions/);
  assert.match(published[1].querySelector('h2').textContent, /1\.2\.0 · The Equipment Quality Update/);
  assert.match(published[2].querySelector('h2').textContent, /1\.1\.3 · Steam, Shells & Crimson Rites/);
  assert.match(published[3].querySelector('h2').textContent, /1\.1\.2 · The Dragon Returns/);
  assert.equal(search.filter(doc => doc.url.endsWith('/releases/1-1-2/')).length, 1);
  assert.doesNotMatch(JSON.stringify(search), /1\.1\.2 preview/i);
  for (const routeName of ['releases', 'releases/1-1-2', 'bosses', 'mechanics', 'guides/server-setup']) {
    const page = new JSDOM(route(routeName));
    assert.doesNotMatch(page.window.document.querySelector('main').textContent, /1\.1\.2 (?:R4 )?preview|in testing|preview the dragon returns/i);
    page.window.close();
  }
  assert.ok(search.some(doc => doc.url.endsWith('/bosses/#ender-dragon') && doc.description.includes('Sky Snare')));
  log.window.close();
});

test('1.2.1 is the current release and links every section', () => {
  const url = '/TownsAndKingdoms/releases/1-2-1/';
  const log = new JSDOM(route('releases'));
  const notes = new JSDOM(route('releases/1-2-1'));
  const main = notes.window.document.querySelector('main');
  assert.equal(log.window.document.querySelector('#v1-2-1 a').getAttribute('href'), url);
  assert.equal(log.window.document.querySelector('main article').id, 'v1-2-1');
  assert.equal(main.querySelector('.release-back').getAttribute('href'), '/TownsAndKingdoms/releases/');
  assert.match(main.querySelector('.eyebrow').textContent, /1\.2\.1 · 22 December 2026/);
  assert.doesNotMatch(notes.window.document.title + main.querySelector('.eyebrow').textContent, /preview/i);
  assert.doesNotMatch(log.window.document.querySelector('main').textContent, /1\.2\.1 preview/i);
  assert.match(main.querySelector('#scripts').textContent, /50 files/);
  assert.match(main.querySelector('#scripts').textContent, /45 missing JEI spell guides/);
  for (const link of main.querySelectorAll('a[href^="#"]')) {
    assert.ok(main.querySelector(link.hash), link.hash);
  }
  assert.equal(main.querySelectorAll('#capes details dt').length, 11);
  assert.equal(main.querySelectorAll('#music .score dt').length, 24);
  assert.equal(main.querySelectorAll('#scripts .file-list dt').length, 23);
  assert.match(main.querySelector('#mods').textContent, /CreativeCore/);
  assert.match(main.querySelector('#mods').textContent, /AstemirLib/);
  const search = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
  assert.deepEqual(search.filter(doc => doc.url === url).map(doc => doc.name), ['TNK3 1.2.1 release notes']);
  for (const page of ['releases', 'guides/server-setup', 'servers']) {
    const doc = new JSDOM(route(page));
    assert.ok(doc.window.document.querySelector(`main a[href="${url}"]`), page);
    doc.window.close();
  }
  log.window.close();
  notes.window.close();
});

test('1.2.0 remains available in the handbook and search', () => {
  const url = '/TownsAndKingdoms/releases/1-2-0/';
  const notes = new JSDOM(route('releases/1-2-0'));
  const main = notes.window.document.querySelector('main');
  assert.match(main.querySelector('.eyebrow').textContent, /1\.2\.0 · 20 December 2026/);
  assert.doesNotMatch(notes.window.document.title + main.textContent, /preview|planned changes/i);
  assert.equal(main.querySelector('.release-back').getAttribute('href'), '/TownsAndKingdoms/releases/');
  assert.match(main.querySelector('#quality').textContent, /Perfect/);
  assert.match(main.querySelector('#tooltips').textContent, /Shift/);
  assert.equal(main.querySelectorAll('#mods ul:first-of-type li').length, 2);
  assert.equal(main.querySelectorAll('#mods ul:last-of-type li').length, 6);
  assert.doesNotMatch(main.textContent, /Simply Tooltips/i);
  const search = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
  assert.deepEqual(search.filter(doc => doc.url === url).map(doc => doc.name), ['TNK3 1.2.0 release notes']);
  notes.window.close();
});

test('1.1.3 remains available in the handbook and search', () => {
  const url = '/TownsAndKingdoms/releases/1-1-3/';
  const notes = new JSDOM(route('releases/1-1-3'));
  const main = notes.window.document.querySelector('main');
  assert.match(main.querySelector('.eyebrow').textContent, /1\.1\.3 · 17 December 2026/);
  assert.doesNotMatch(notes.window.document.title + main.textContent, /preview|planned changes/i);
  assert.equal(main.querySelector('.release-back').getAttribute('href'), '/TownsAndKingdoms/releases/');
  const search = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
  assert.deepEqual(search.filter(doc => doc.url === url).map(doc => doc.name), ['TNK3 1.1.3 release notes']);
  notes.window.close();
});

test('searching an exact dotted pack version puts its own notes first', async () => {
  const docs = JSON.parse(readFileSync(resolve(root, 'dist/data/search.json'), 'utf8'));
  const client = { postMessage(response) { this.response = response; } };
  const globals = { self: globalThis.self, fetch: globalThis.fetch };
  try {
    globalThis.self = client;
    globalThis.fetch = async () => ({ ok: true, json: async () => docs });
    await import('../src/scripts/search.worker.js');
    await client.onmessage({ data: { type: 'init', base: '/TownsAndKingdoms/' } });
    assert.equal(client.response.type, 'ready');
    for (const version of ['1.0.0', '1.0.1', '1.0.2', '1.0.3h1', '1.0.4', '1.1.0', '1.1.1', '1.1.2', '1.1.3', '1.2.0', '1.2.1']) {
      await client.onmessage({ data: { type: 'search', query: version } });
      assert.ok(client.response.items[0].name.startsWith('TNK3 ' + version + ' '), version);
    }
  } finally {
    Object.assign(globalThis, globals);
    if (globals.self === undefined) delete globalThis.self;
  }
});

test('Story caps show the previous and current milestones', () => {
  const { document } = new JSDOM(route('mechanics')).window;
  const rows = [...document.querySelectorAll('#campaign-ceilings tbody tr')];
  const column = i => rows.map(row => row.cells[i].textContent);
  assert.deepEqual(column(0), 'Start I II III IV V VI VII VIII IX X'.split(' '));
  assert.deepEqual(column(1), '10 30 30 50 50 70 80 80 94 94 105'.split(' '));
  assert.deepEqual(column(2), '10 20 30 50 60 70 80 85 90 95 105'.split(' '));
  for (const page of ['releases/1-1-2', 'guides/server-setup', 'faq']) {
    assert.ok(route(page).includes('mechanics/#campaign-ceilings'), page);
  }
});
