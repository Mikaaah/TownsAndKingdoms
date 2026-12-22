import { affixes, categories, rarities, tiers, rangeText, slots, fits, itemAllows, nativeAffinity, clash, types as labels, byAffix as byId } from './gear-rolls.mjs';
import { parts, synergies, synergyPart, pairFor, precision, rollMatches } from './gear-synergies.mjs';
import gear from '../data/gear-items.json';

const artwork = {
  melee_weapon:'weapons/minecraft/diamond_sword', bow:'weapons/minecraft/bow',
  trident:'weapons/minecraft/trident', breaker:'weapons/minecraft/diamond_pickaxe',
  shield:'weapons/legendary_monsters/frostbitten_shield', shears:'loot/tokens/unidentified_tool',
  spellbook:'quest-icons/bookopen', staff:'weapons/irons_spellbooks/ice_staff',
  potato_cannon:'weapons/create/potato_cannon', dart_shooter:'weapons/aether/golden_dart_shooter',
};
const melee = 'apotheosis:melee_weapon';
const accessory = 'tnkloot:accessory';
const fold = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/critical/g,'crit').replace(/[^a-z0-9]+/g,' ').trim();
const matches = (entry, terms) => terms.every(term => entry.includes(term));
const affixIndex = new Map(affixes.map(a => [a, fold([a.name,a.suffix,a.id,a.group,a.label,labels[a.type],pairFor(a)?.name,parts[synergyPart(a)],precision(a)?'Seal of Precision':''].join(' '))]));
const itemIndex = gear.map(i => ({item:i, name:fold(i.name), text:fold([i.name,i.id,i.kind,i.style].join(' '))}));
const element = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const action = (label, fn) => {
  const button = element('button',label);
  button.type = 'button';
  button.addEventListener('click',fn);
  return button;
};
const countText = (n, term) => n + ' ' + (n === 1 ? term : term === 'ability' ? 'abilities' : term + 's');
const none = 'apotheosis:none';
const gearName = id => id === none ? 'No affix pool' : categories[id] || 'All gear';
const canRoll = (a, cat, rank) => cat ? fits(a,cat,rank) : a.categories.some(id => fits(a,id,rank));

for (const root of document.querySelectorAll('[data-affix-guide]')) {
  const $ = sel => root.querySelector(sel);
  const base = root.dataset.base;
  const category = $('[data-gear]'), tier = $('[data-tier]'), search = $('[data-search]');
  const pair = $('[data-pair]');
  const choices = [...root.querySelectorAll('[data-rarity]')];
  const rowTemplate = $('[data-row]').content.firstElementChild;
  const types = [...root.querySelectorAll('[data-type]')];
  const query = new URLSearchParams(location.search);
  const knownCategories = new Set([...category.options].map(o => o.value));
  const validCategory = id => knownCategories.has(id);
  if ([...pair.options].some(o=>o.value===query.get('pair'))) pair.value=query.get('pair');
  const initialAffix = byId.get(query.get('affix'));
  let item = gear.find(i => i.id === query.get('item') && validCategory(i.category));
  let rarity = rarities.find(r => r.id === query.get('rarity')) ?? rarities.at(-1);
  let type = Object.hasOwn(labels,query.get('type')) ? query.get('type') : '';
  const conditional = $('[data-conditional]');
  conditional.checked = query.has('conditional') || !!(item && initialAffix && !nativeAffinity(initialAffix,item));
  conditional.addEventListener('change',()=>render());
  let expanded = initialAffix?.id;
  category.value = item?.category ?? (validCategory(query.get('category')) ? query.get('category') : initialAffix?.categories[0] ?? (pair.value ? '' : melee));
  if (tiers.some(t => String(t.rank) === query.get('tier'))) tier.value = query.get('tier');
  if (initialAffix && !canRoll(initialAffix,category.value,rarity.id))
    rarity = rarities.find(r => canRoll(initialAffix,category.value,r.id)) ?? rarity;
  search.value = (query.get('q') || '').slice(0,100);
  root.querySelectorAll('.af-controls [disabled], .af-filters [disabled]').forEach(el => {el.disabled = false});

  function updateURL() {
    const params = new URLSearchParams({category:category.value, tier:tier.value, rarity:rarity.id});
    if (item) params.set('item',item.id);
    if (item && conditional.checked) params.set('conditional','1');
    if (type) params.set('type',type);
    if (pair.value) params.set('pair',pair.value);
    if (search.value) params.set('q',search.value);
    if (expanded) params.set('affix',expanded);
    history.replaceState(null,'','?' + params);
  }

  function buildLink(affix, target = item) {
    const id = target?.category || category.value || affix?.categories.find(c => fits(affix,c,rarity.id)) || '';
    const params = new URLSearchParams({category:id, rarity:rarity.id, tier:tier.value});
    if (affix) params.set('affix', affix.id);
    if (target) params.set('item', target.id);
    return base + 'gear/?' + params;
  }

  function chooseGear(id, selectedItem = null) {
    category.value = id;
    item = selectedItem;
    conditional.checked = false;
    type = '';
    expanded = null;
    search.value = '';
    render();
  }

  function pickRarity(id) {
    rarity = rarities.find(r => r.id === id);
    render();
  }

  function showItem() {
    const selected = $('[data-item]');
    selected.hidden = !item;
    selected.replaceChildren();
    for (const option of tier.options) {
      option.disabled = !!item?.tiers?.length && !item.tiers.includes(Number(option.value));
    }
    conditional.parentElement.hidden = !item || !affixes.some(a => a.school && itemAllows(a,item) && a.categories.includes(item.category) && !nativeAffinity(a,item));
    tier.disabled = item?.category === none;
    if (!item) return;
    if (item.tiers.length && !item.tiers.includes(Number(tier.value)))
      tier.value = String(Math.max(...item.tiers));
    const details = [item.style, item.grip, item.crafted && item.category !== none ? 'Reforge for affixes' : null,
      item.category !== none && item.tiers.length && (item.tiers.length === 1 ? 'Tier ' : 'Tiers ') + item.tiers.join(', ')].filter(Boolean);
    selected.append(element('strong',item.name),element('span',details.join(' · ')));
    if (item.id==='minecraft:elytra') selected.append(element('span','Elytra bypass identification and reforging.'));
    if (!item.crafted) {
      const link = element('a','Loot sources');
      link.href = base+'loot/pools/#item='+encodeURIComponent(item.id);
      selected.append(link);
    }
    selected.append(action('Clear item',() => { chooseGear(category.value); category.focus(); }));
  }

  function suggestItems(terms) {
    const wrap = $('[data-matches]');
    wrap.hidden = true;
    wrap.replaceChildren();
    if (terms.join('').length < 2) return;
    const phrase = terms.join(' ');
    const rank = name => name === phrase ? 0 : name.startsWith(phrase) ? 1 : matches(name,terms) ? 2 : 3;
    const hits = itemIndex.filter(e => validCategory(e.item.category) && matches(e.text,terms))
      .sort((a,b) => rank(a.name)-rank(b.name) || a.name.length-b.name.length || a.name.localeCompare(b.name))
      .map(e => e.item);
    if (!hits.length) return;
    wrap.hidden = false;
    wrap.append(element('span',hits.length > 6 ? 'Items · 6 of ' + hits.length : 'Items'));
    for (const i of hits.slice(0,6)) {
      const button = action(i.name,() => { chooseGear(i.category,i); category.focus(); });
      button.title = i.id;
      if (hits.some(other => other !== i && other.name === i.name))
        button.append(' · '+i.id.split(':')[0]);
      wrap.append(button);
    }
  }

  function showSlots() {
    const summary = $('[data-slots]');
    if (category.value === none) {
      summary.textContent = 'This gear has no TNK affix pool.';
      return;
    }
    const rules = category.value ? slots(category.value, rarity.id) : rarity;
    const curio = category.value === accessory;
    const [min,max] = rules.sockets;
    const parts = curio ? ['1 Curio stat', 'No rolled sockets'] : [
      countText(rules.stat,'stat'), rules.basic_effect && countText(rules.basic_effect,'effect'),
      rules.ability && countText(rules.ability,'ability'),
      max ? (min === max ? countText(max,'socket') : min+'–'+max+' sockets') : 'No rolled sockets',
    ].filter(Boolean);
    if (!category.value) parts.unshift('Standard gear');
    summary.replaceChildren(...parts.map(text => element('span',text)));
    const perfect = element('span');
    perfect.append(element('b','Perfect','af-perfect'), ' 1 in '+rarity.perfect.toLocaleString('en-US'));
    summary.append(perfect);
  }

  function fillBody(body, a) {
    body.replaceChildren();
    const blurb = element('div', undefined, 'af-details');
    const text = element('div');
    if (a.suffix) text.append(element('p','Suffix · '+a.suffix,'af-suffix'));
    if (a.note) text.append(element('p',a.note));
    if (a.type === 'curio') text.append(element('p','Identified accessories roll one bonus from this group.'));
    const match = pairFor(a);
    if (match) {
      const part = synergyPart(a), other = match.keys.find(k=>k!==part);
      const note = element('p',match.name+' · '+parts[part]+' + ');
      const partner = element('a',parts[other]);
      partner.href = '?'+new URLSearchParams({category:'',pair:other,rarity:rarity.id,tier:tier.value});
      note.append(partner);
      text.append(note);
    }
    if (precision(a)) text.append(element('p','Seal of Precision triples this roll’s selection weight on eligible drops. It does not increase the stat value.'));
    const eligible = a.categories.filter(id => fits(a,id,rarity.id));
    text.append(element('p','Rolls on '+eligible.map(gearName).join(' · ')));
    let target = item;
    if (a.type === 'boss' && !target) {
      const signature = a.id.split('/')[1];
      const drops = gear.filter(i => (!category.value || category.value === i.category)
        && eligible.includes(i.category) && i.boss?.includes(signature));
      target = drops.find(i => i.tiers.includes(Number(tier.value))) ?? drops[0];
      text.append(element('p',drops.length ? 'Matching drops include '+drops.slice(0,4).map(i => i.name).join(', ')+'.' :
        'The current loot tables list no matching drops for this selection.'));
    }
    const conflicts = affixes.filter(b => b !== a && clash(a,b) && eligible.some(id => fits(b,id,rarity.id))).map(b => b.name);
    if (conflicts.length) text.append(element('p','Cannot roll with '+[...new Set(conflicts)].join(', ')+'.','af-excludes'));
    blurb.append(text);
    if (a.type !== 'boss' || target) {
      const link = element('a','Plan this affix →','button');
      link.href = buildLink(a,target);
      blurb.append(link);
    }
    const list = element('dl',undefined,'af-levels');
    list.setAttribute('aria-label',rarity.name+' roll by tier');
    for (const t of tiers) {
      const box = element('div');
      if (t.rank === Number(tier.value)) box.setAttribute('aria-current','true');
      const available = !item?.tiers?.length || item.tiers.includes(t.rank);
      box.append(element('dt','T'+t.rank+' · '+t.name),element('dd',available ? rangeText(a,rarity.id,t.rank) : 'Unavailable'));
      list.append(box);
    }
    body.append(blurb,list);
  }

  function rowFor(a) {
    const row = rowTemplate.cloneNode(true);
    row.querySelector('strong').textContent = a.name;
    row.querySelector('small').textContent = [...new Set([a.group,labels[a.type]].filter(Boolean))].join(' · ');
    const label=row.querySelector('.af-label');
    label.textContent = a.label;
    const match=pairFor(a);
    if(match)label.append(element('small',match.name+' · '+parts[synergyPart(a)],'af-pair-label'));
    if (a.school && !nativeAffinity(a,item)) label.append(element('small',a.school==='Generic'?'Requires magic gear':'Requires '+a.school+' affinity'));
    if (a.kind==='imbued_spell_trigger') label.append(element('small','Requires an imbued spell'));
    row.querySelector('.af-roll').textContent = rangeText(a,rarity.id,Number(tier.value));
    const scale = row.querySelector('.af-scale');
    const available = rarities.filter(r => canRoll(a,category.value,r.id)).map(r => r.name).join(', ');
    scale.title = available;
    scale.append(element('span','Eligible rarities · '+available,'af-sr'));
    for (const r of rarities) {
      const active = canRoll(a,category.value,r.id);
      const mark = element('span', active ? r.name[0] : '·',active ? 'af-'+r.id : 'af-off');
      mark.setAttribute('aria-hidden','true');
      if (r.id === rarity.id) mark.classList.add('af-current');
      scale.append(mark);
    }
    const body = row.querySelector('.af-body');
    if (a.id === expanded) {
      row.open = true;
      fillBody(body,a);
    }
    row.addEventListener('toggle',() => {
      if (!row.isConnected) return;
      if (row.open) {
        if (!body.hasChildNodes()) fillBody(body,a);
        expanded = a.id;
      } else if (expanded === a.id) expanded = null;
      updateURL();
    });
    return row;
  }

  function render() {
    showItem();
    const cat = category.value;
    const key = cat.split(':').pop();
    const token = ['helmet','chestplate','leggings','boots','accessory'].includes(key) ? key : 'weapon';
    const art = item?.icon === true ? 'weapons/'+item.id.replace(':','/') : artwork[key] || 'loot/tokens/unidentified_'+token;
    const icon = $('[data-gear-art]');
    icon.src = base+'media/'+art+'.png';
    if (item && !item.icon) {
      const id = item.id;
      import('../data/gear-icons.json').then(({default: icons}) => {
        if (item?.id === id && icons[id]) icon.src = icons[id];
      });
    }
    $('[data-builder]').href = item || cat ? buildLink() : base+'gear/';
    for (const button of choices) button.setAttribute('aria-pressed',String(button.dataset.rarity === rarity.id));
    showSlots();
    const terms = fold(search.value).split(' ').filter(Boolean);
    suggestItems(terms);
    const hint = $('[data-pair-hint]');
    const match = synergies.find(s=>s.id===pair.value||s.keys.includes(pair.value));
    hint.hidden = !pair.value;
    hint.textContent = match ? match.keys.map(k=>parts[k]).join(' + ')+'. '+match.effect
      : pair.value==='precision' ? 'Triples the weight of eligible crit rolls for 30 minutes. The roll range stays the same.' : '';
    const searched = affixes.filter(a => rollMatches(a,pair.value) && matches(affixIndex.get(a),terms));
    const relevant = searched.filter(a => (!cat || a.categories.includes(cat)) &&
      itemAllows(a,item) && (!item || conditional.checked || nativeAffinity(a,item)));
    const pool = relevant.filter(a => canRoll(a,cat,rarity.id));
    if (!pool.some(a => a.type === type)) type = '';
    for (const btn of types) {
      const id = btn.dataset.type;
      const n = id ? pool.filter(a => a.type === id).length : pool.length;
      btn.hidden = !n && !!id;
      btn.setAttribute('aria-pressed',String(id === type));
      btn.querySelector('span').textContent = n;
    }
    const list = pool.filter(a => !type || type === a.type)
      .sort((a,b) => Object.keys(labels).indexOf(a.type)-Object.keys(labels).indexOf(b.type)
        || String(a.group || '').localeCompare(b.group || '') || a.name.localeCompare(b.name));
    if (!list.some(a => a.id === expanded)) expanded = null;
    $('[data-count]').textContent = list.length+' '+(list.length === 1 ? 'affix' : 'affixes')+' · '+(item?.name || gearName(cat));
    $('[data-range-title]').textContent = 'Tier '+tier.value+' roll';
    $('[data-list]').hidden = !list.length;
    $('[data-rows]').replaceChildren(...list.map(rowFor));
    const empty = $('[data-empty]');
    empty.hidden = !!list.length;
    if (!list.length) {
      empty.replaceChildren(element('strong',cat === none ? 'Choose another item to browse affixes.' : 'No matching affixes for this combination.'));
      if (cat === none) empty.append(action('Browse all gear',()=>chooseGear('')));
      else if (relevant.length) {
        const options = rarities.filter(r => relevant.some(a => canRoll(a,cat,r.id)));
        empty.append(element('div','Available at another rarity'));
        for (const r of options) empty.append(action(r.name,()=>pickRarity(r.id)));
      } else if (searched.length) {
        empty.append(action('Look across all gear',() => {category.value=''; item=null; render();}));
      } else if (search.value) empty.append(action('Clear search',()=>{search.value='';render();search.focus();}));
      if (pair.value) empty.append(action('Clear combination',()=>{pair.value='';render();}));
    }
    updateURL();
  }

  $('[data-reset]').addEventListener('click',() => {
    tier.value='7';
    pair.value='';
    rarity=rarities.at(-1);
    chooseGear(melee);
  });
  pair.addEventListener('change',()=>{type='';expanded=null;render();});
  category.addEventListener('change',() => {item=null;render();});
  tier.addEventListener('change',render);
  search.addEventListener('input',render);
  for (const btn of types) btn.addEventListener('click',() => {type=btn.dataset.type;render();});
  for (const btn of choices) btn.addEventListener('click',()=>pickRarity(btn.dataset.rarity));
  render();
  if (expanded) $('[data-rows] [open]')?.scrollIntoView({block:'center'});
}
