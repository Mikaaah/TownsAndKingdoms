import {armoryEditor,armoryOverview,eligibleMatches,esc,renderStats,triggerInfo} from './gear-armory-view.js';
import {changeRarity,sets,traitCount} from './gear-armory.mjs';
import {buildPairs,parts,pairFor} from './gear-synergies.mjs';
import icons from '../data/gear-icons.json' with {type:'json'};
import {byAffix,byRarity,categories,nativeAffinity,quality,rarities,tiers,types,rangeText,roll} from './gear-rolls.mjs';
import {
  allowed,blank,blocked,armoryState,canChooseRarity,loadoutStats,setExample,byEnchant,byItem,canEnchant,cleanBuild,compatibleSlot,
  conflict,decodePlan,demo,eligibleAffixes,enchants,encodePlan,enchantMax,fillPiece,fixed,
  fromGuide,gemCapacity,gemsFor,grade,items,piece,slotKeys,slotName,warnings
} from './gear-builder.mjs';

const root=document.querySelector('[data-builder-base]');
const base=root.dataset.builderBase;
const el=id=>root.querySelector('#gb-'+id);
const control=name=>root.querySelector('[data-do="'+name+'"]');
const dialog=el('dialog'), search=el('search'), filter=el('filter');
const drafts='tnk3:gear:draft:1', saves='tnk3:gear:saved:1';
let build=blank(),key='mainhand',tab='affixes',stack=[],sliderStart,noticeTimer;
const current=()=>build.gear[key];
const curioKeys=()=>slotKeys.slice(fixed.length).filter(k=>build.gear[k]);
const nextCurio=()=>slotKeys.slice(fixed.length).find(k=>!build.gear[k]);
let view='totals';
const human=s=>s.replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase());
const tint=p=>byRarity.get(p?.rarity)?.color??(p?'#64eafa':'#938899');
const art=i=>i.icon?base+'media/weapons/'+i.id.replace(':','/')+'.png':
  icons[i.id]||base+'media/loot/tokens/unidentified_'+(i.slot==='mainhand'?'weapon':i.slot==='offhand'?'tool':i.slot)+'.png';
const img=i=>`<img src="${art(i)}" alt="" loading="lazy">`;
const kind=i=>[i.style||human(i.curio||i.kind),i.grip].filter(Boolean).join(' · ');
const source=i=>i.id.split(':')[0];
const rarityName=p=>byRarity.get(p.rarity)?.name??'Unaffixed';
const option=(v,text,selected=false)=>`<option value="${esc(v)}" ${selected?'selected':''}>${esc(text)}</option>`;
const remove=(act,n,label)=>`<button class="gb-x" data-do="${act}" data-n="${n}" title="Remove ${esc(label)}" aria-label="Remove ${esc(label)}">×</button>`;
const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||n;
function notify(msg){
  clearTimeout(noticeTimer);
  el('message').textContent=msg;
  noticeTimer=setTimeout(()=>{el('message').textContent=''},4000);
}
function read(name,fallback){
  try{return JSON.parse(localStorage.getItem(name))??fallback}catch{return fallback}
}
function persist(name,data){
  try{localStorage.setItem(name,JSON.stringify(data));return true}
  catch{notify('Browser storage is unavailable or full. Use Copy link to keep this build.');return false}
}
function remember(){
  if(location.hash||location.search) history.replaceState(null,'',location.pathname);
  persist(drafts,build);
  control('undo').disabled=!stack.length;
}
function snapshot(){return {build:structuredClone(build),key,tab}}
function push(state){
  stack.push(state);
  if(stack.length>50)stack.shift();
}
function edit(fn){
  push(snapshot());
  fn(current());
  build=cleanBuild(build);
  remember();
  render();
}
function replace(b,newKey='mainhand',newTab='affixes'){
  edit(()=>{build=b;key=newKey;tab=newTab});
}
function slot(k){
  const p=build.gear[k], i=byItem.get(p?.id);
  const meta=p?'T'+p.tier+' · '+rarityName(p):'';
  const setName=sets[p?.armory?.set]?.name;
  const title=[slotName(k),i?.name||'Empty',meta,setName].filter(Boolean).join(' · ');
  return `<button data-do="slot" data-key="${k}" class="gb-slot" style="--tint:${tint(p)}"
    title="${esc(title)}" aria-label="${esc(title)}" aria-pressed="${key===k}">
    <span class="gb-sprite" aria-hidden="true">${i?img(i):'+'}${p?.enchants.length?'<span>✦</span>':''}</span>
    <span class="gb-label"><small>${slotName(k)}</small>${esc(i?.name||'Choose item')}${setName?`<small class="gb-set-label">${setName}</small>`:''}</span>
    ${p?`<small class="gb-rank">${meta}</small>`:''}
  </button>`;
}
function renderEquipment(){
  el('slots').innerHTML=[...fixed.slice(4),...fixed.slice(0,4)].map(slot).join('');
  el('curios').innerHTML=curioKeys().map(slot).join('')||'<small>No accessories equipped</small>';
  control('accessory').disabled=!nextCurio();
  el('alerts').innerHTML=warnings(build).map(n=>`<p>${esc(n)}</p>`).join('');
}
function updatePairs(){
  const pairs=buildPairs(build);
  el('pairs').innerHTML = !pairs.length ? '' : '<h3>Affix synergies</h3>'+pairs.map(s=>{
    const present=s.keys.filter(k=>k!==s.missing).map(k=>parts[k]).join(' + ');
    return `<div class="gb-pair"><strong>${s.name}</strong> · ${s.missing?'Needs a partner':'Paired'}
      <small>${present}</small>${s.missing?
        `<a href="${base}loot/affixes/?pair=${s.missing}">Find ${parts[s.missing].toLowerCase()} →</a>`:
        `<p>${s.effect}</p>`}</div>`;
  }).join('');
}
function rollLabel(r){
  return r.share===null ? 'Unscored' : quality([r.share])+'% quality';
}
function updateScores(state=armoryState(build)){
  const result=loadoutStats(build,state);
  renderStats(el('stats'),build,result,view);
  triggerInfo(el('triggers'),result,buildPairs(build));
  const p=current();
  if(!p||!el('quality'))return;
  const g=grade(p);
  el('quality').textContent=g.perfect?'✦ Perfect · 100%':g.percent==null?'No scored rolls':(g.complete?'Quality ':'Partial quality ')+g.percent+'%';
  el('quality').style.setProperty('--score',(g.percent??0)+'%');
  el('item-name').classList.toggle('gb-perfect',g.perfect);
  el('item-name').textContent=(g.perfect?'Perfect ':'')+byItem.get(p.id).name;
}
function render(){
  sliderStart=null;
  el('name').value=build.name;
  renderEquipment();
  updatePairs();
  const state=armoryState(build);
  const overview=armoryOverview(state);
  el('active').innerHTML=overview;
  el('active').hidden=!overview;
  const p=current(), i=byItem.get(p?.id);
  if(!p){
    el('editor').innerHTML=`<div class="gb-empty"><h2>${slotName(key)}</h2><p>Select equipment for this slot.</p><button class="gb-primary" data-do="change">Choose item</button></div>`;
    updateScores(state);
    return;
  }
  const opts=eligibleAffixes(p), limits=allowed(p);
  const count=Object.keys(types).reduce((sum,t)=>sum+(opts.some(a=>a.type===t)?limits[t]:0),0);
  const sections=[
    ['affixes','Affixes',p.affixes.length+'/'+count],
    ['armory','Armory',traitCount(p)],
    ['enchants','Enchants',p.enchants.length],
    ['gems','Sockets',p.gems.filter(Boolean).length+'/'+p.gems.length]
  ];
  el('editor').innerHTML=`
  <div class="gb-piece" style="--tint:${tint(p)}">
    <div class="gb-icon">${img(i)}</div>
    <div><small>${slotName(key)} · ${esc(kind(i))}</small><h2 id="gb-item-name">${esc(i.name)}</h2></div>
    <div class="gb-actions"><button data-do="change">Change</button>${remove('unequip',0,i.name)}</div>
  </div>
  <div class="gb-fields">
    <label>Loot tier<select id="gb-tier">${i.tiers.map(t=>option(t,`T${t} · ${tiers[t].name}`,t===p.tier)).join('')}</select></label>
    <label>Rarity<select id="gb-rarity" ${canChooseRarity(i)?'':'disabled'} style="--tint:${tint(p)}">
      ${option('plain','Unaffixed',p.rarity==='plain')}
      ${canChooseRarity(i)?rarities.map(r=>option(r.id,r.name,r.id===p.rarity)).join(''):''}</select></label>
    <output id="gb-quality" title="Average of scored rolls at this tier. Complete the available affix slots to earn Perfect."></output>
  </div>
  <div class="gb-tabs" role="group" aria-label="Item options">
    ${sections.map(([id,label,n])=>`<button data-do="tab" data-key="${id}" aria-pressed="${tab===id}">${label} <small>${n}</small></button>`).join('')}
  </div>
  <div class="gb-body">${tab==='armory'?armoryEditor(p,i,key,build,state):tab==='affixes'?renderAffixes(p,i,opts,limits):tab==='enchants'?renderEnchants(p,i):renderGems(p,limits)}</div>`;
  updateScores(state);
}
function renderAffixes(p,i,opts,limits){
  if(!categories[i.category]&&canChooseRarity(i))return '<p>This item has no compatible affix pool. Choose <strong>Armory</strong> to plan its traits.</p>';
  if(p.rarity==='plain')return `<p>${categories[i.category]?'Choose a rarity to plan affix slots on this item.':'This item has no compatible affix pool.'}</p>`;
  let rows='',open=false;
  for(const [type,label] of Object.entries(types)){
    if(!limits[type]||!opts.some(a=>a.type===type))continue;
    let used=0;
    p.affixes.forEach(([id,n],idx)=>{
      const a=byAffix.get(id);
      if(a.type!==type)return;
      used++;
      const r=roll(a,p.rarity,p.tier,n);
      const range=rangeText(a,p.rarity,p.tier);
      rows+=`<div class="gb-row">
        <button class="gb-pick" data-do="affix" data-key="${type}" data-n="${idx}" title="Change affix">
          <small>${label} · ${esc(a.name)}</small><strong>${esc(a.label)}</strong>
        </button>
        <div class="gb-range">
          <output id="gb-value-${idx}">${esc(r.text)}</output>
          <small id="gb-share-${idx}">${rollLabel(r)}</small>
          ${r.share!==null||range.includes(' – ')?`<input type="range" min="0" max="100" step="1" value="${n}" data-roll="${idx}" aria-label="${esc(a.label)} roll" aria-valuetext="${esc(r.text)}, ${rollLabel(r)}" title="${esc(range)}">`:''}
        </div>
        ${remove('unroll',idx,a.name)}
        ${a.note?`<small class="gb-note">${esc(a.note)}</small>`:''}
      </div>`;
    });
    const canAdd=opts.some(a=>a.type===type&&!blocked(p,a));
    if(used<limits[type]&&canAdd&&type!=='boss')open=true;
    for(let n=used;n<limits[type];n++)rows+=`<button class="gb-add" data-do="affix" data-key="${type}" data-n="-1" ${canAdd?'':'disabled'}>+ ${label}${type==='stat'?' '+(n+1):type==='boss'?' · matching drops only':''}</button>`;
  }
  const qs=new URLSearchParams({item:i.id,category:i.category,rarity:p.rarity,tier:p.tier});
  if(p.affixes.some(([id])=>!nativeAffinity(byAffix.get(id),i)))qs.set('conditional','1');
  return `<div class="gb-line gb-subtools"><a href="${base}loot/affixes/?${esc(qs)}">See roll ranges ↗</a>
    <div class="gb-actions">
    ${open?'<button data-do="fill" title="Sample compatible affixes without weighting drop odds">Fill slots</button>':''}
    <button data-do="max" ${p.affixes.length?'':'disabled'}>Max rolls</button></div></div>
    ${rows||'<p>No affixes available at this rarity.</p>'}
    <p>Sliders set the roll within its tier range. Quality averages the scores of eligible rolls. Each slider shows its own score. Changing rarity removes incompatible rolls and excess sockets.</p>`;
}

function renderEnchants(p,i){
  const valid=enchants.some(e=>canEnchant(i,e));
  if(!valid)return '<p>This item has no compatible enchantments in the pack data.</p>';
  const list=p.enchants.map(([id,n],idx)=>{
    const e=byEnchant.get(id), max=enchantMax(p,e);
    return `<div class="gb-row">
      <div><small>${esc(source(e))}${e.curse?' · Curse':''}</small><strong>${esc(e.name)}</strong></div>
      <select aria-label="${esc(e.name)} level" data-enchant="${idx}">${Array.from({length:max},(_,j)=>option(j+1,roman(j+1),n===j+1)).join('')}</select>
      ${remove('unench',idx,e.name)}
      ${e.note?`<small class="gb-note">${esc(e.note)}</small>`:''}
    </div>`;
  }).join('');
  return `<div class="gb-line gb-subtools"><label><input id="gb-super" type="checkbox" ${p.super?'checked':''}> Super Forge</label>
    <button class="gb-primary" data-do="enchant">+ Enchant</button></div>
    ${list||'<p>Add an enchantment, then select its level.</p>'}
    <p>${p.super?'Super Forging permits conflicts at extra XP cost and can raise some level caps. Turning it off removes conflicts and reduces excess levels.':'Standard book rules apply. Super Forging allows conflicting books and higher levels on some enchantments.'}</p>
    <p>Compatible books may have different enchanting table limits or no effect in this slot.</p>`;
}
function renderGems(p,limits){
  const opts=gemsFor(p), cap=gemCapacity(p);
  if(!cap)return '<p>No compatible sockets for this item.</p>';
  const [min,max]=limits.sockets;
  const list=p.gems.map((pair,n)=>{
    const gem=pair&&opts.find(q=>q.id===pair[0]);
    return `<div class="gb-row">
      <button class="gb-pick" data-do="gem" data-n="${n}">
        <small>Socket ${n+1}${gem?.unique?' · Unique':''}</small><strong>${gem?esc(gem.name):'+ Choose gem'}</strong>
      </button>
      ${gem?`<select aria-label="${esc(gem.name)} purity" data-gem="${n}">${gem.levels.map((l,j)=>option(j,l.name,j===pair[1])).join('')}</select>
        ${remove('ungem',n,gem.name)}<small class="gb-note">${esc(gem.levels[pair[1]].description)}</small>`:
        `<span>Empty</span>${p.gems.length>min?remove('unsocket',n,'socket'):''}`}
    </div>`;
  }).join('');
  return `<div class="gb-line gb-subtools"><span>Natural sockets · ${min===max?min:min+'–'+max}</span>
    <button data-do="socket" ${p.gems.length>=cap?'disabled':''}>+ Socket</button></div>
    ${list||'<p>Add a socket to choose a compatible gem.</p>'}
    <p>A Sigil of Socketing can bring gear up to two sockets. Higher counts require a natural roll. Unique gems can be used once per item.</p>`;
}

let choices=[],choose,limit=60;
const normalize=s=>s.toLowerCase().replace(/[-_:]/g,' ').replace(/\s+/g,' ').trim();
function showChoices(title,rows,onChoose,groups=''){
  el('title').textContent=title;
  el('find').hidden=false;
  search.value='';
  filter.hidden=!groups;
  filter.innerHTML=option('',groups)+[...new Set(rows.map(r=>r.group).filter(Boolean))].sort().map(g=>option(g,g)).join('');
  choices=rows.map((r,n)=>({...r,n,terms:normalize([r.name,r.desc,r.group,r.extra].join(' '))}));
  choose=onChoose;
  listChoices();
  dialog.showModal();
  search.focus();
}
function listChoices(more=false){
  if(!more)limit=60;
  const query=normalize(search.value), terms=query.split(' ');
  function priority(r){
    const name=normalize(r.name);
    if(name===query)return 0;
    if(name.startsWith(query))return 1;
    if(name.includes(query))return 2;
    return 3;
  }
  const hits=choices.filter(r=>(!filter.value||r.group===filter.value)&&terms.every(w=>r.terms.includes(w)));
  if(query)hits.sort((a,b)=>priority(a)-priority(b));
  el('count').textContent=hits.length+' '+(hits.length===1?'choice':'choices');
  el('results').innerHTML=hits.slice(0,limit).map(r=>`<button data-do="select" data-n="${r.n}" ${r.reason?'disabled':''}>
    ${r.i?img(r.i):''}<div><strong>${esc(r.name)}</strong><small>${esc(r.desc)}</small>
    ${r.reason?`<small class="gb-reason">${esc(r.reason)}</small>`:''}</div>
    ${r.val?`<b>${esc(r.val)}</b>`:''}</button>`).join('')+
    (hits.length>limit?'<button data-do="more">Show more</button>':'')+
    (hits.length?'':'<p>No matches. Try a different name or filter.</p>');
  if(!more)el('results').scrollTop=0;
}
function pickItem(k){
  const rows=items.filter(i=>compatibleSlot(i,k)).map(i=>({
    i,name:i.name,group:categories[i.category]||'Other',extra:i.id,
    desc:[kind(i),source(i),i.crafted?'Crafted':null,i.boss?.length?'Boss pool':null].filter(Boolean).join(' · '),
    val:'T'+i.tiers.join(', ')
  }));
  showChoices('Choose '+slotName(k).toLowerCase(),rows,({i})=>{
    if(build.gear[k]?.id!==i.id)edit(()=>{
      const old=build.gear[k];
      key=k;tab=tab==='armory'?'armory':'affixes';
      build.gear[k]=piece(i.id,old?.tier,i.crafted?'plain':old?.rarity==='plain'?'rare':old?.rarity);
    });
    else{key=k;render()}
    showEditor();
  },'All types');
}
function pickAffix(p,type,index){
  const i=byItem.get(p.id);
  const rows=eligibleAffixes(p).filter(a=>a.type===type).map(a=>({
    a,name:a.name+' · '+a.label,group:nativeAffinity(a,i)?a.group:'Conditional spell rolls',
    desc:a.note||a.suffix,extra:[a.suffix,a.id,pairFor(a)?.name].join(' '),
    val:rangeText(a,p.rarity,p.tier),reason:blocked(p,a,index)
  })).sort((x,y)=>Number(nativeAffinity(y.a,i))-Number(nativeAffinity(x.a,i)));
  showChoices('Choose '+types[type].toLowerCase(),rows,({a})=>edit(v=>{
    if(index<0)v.affixes.push([a.id,100]);
    else v.affixes[index]=[a.id,v.affixes[index][1]];
  }),'All groups');
}
function pickEnchant(p){
  const i=byItem.get(p.id);
  const rows=enchants.filter(e=>canEnchant(i,e)).map(e=>{
    const other=conflict(p,e);
    const reason=p.enchants.some(([id])=>id===e.id)?'Already selected':
      !p.super&&other?'Conflicts with '+byEnchant.get(other[0]).name:'';
    return {e,name:e.name,group:source(e),val:'Max '+roman(enchantMax(p,e)),
      desc:[source(e),e.curse?'Curse':null,e.note].filter(Boolean).join(' · '),reason,extra:e.id};
  });
  showChoices('Add enchantment',rows,({e})=>edit(v=>v.enchants.push([e.id,enchantMax(v,e)])),'All mods');
}
function pickGem(p,n){
  const rows=gemsFor(p).map(g=>({
    g,name:g.name,desc:g.levels.at(-1).description,val:g.levels.at(-1).name,
    reason:g.unique&&p.gems.some((q,j)=>n!==j&&q?.[0]===g.id)?'Unique gem already in use':'',
    extra:g.id
  }));
  showChoices('Choose gem',rows,({g})=>edit(v=>{v.gems[n]=[g.id,g.levels.length-1]}));
}
function loadBuild(){
  const local=read(saves,[]);
  const rows=[{name:'Netherite duelist',desc:'Example · Winterguard and Stormstrider',b:demo(),example:true},
    ...Object.keys(sets).map(id=>({name:sets[id].name,desc:'Six-piece example · Ascended weapon',b:setExample(id),example:true}))];
  const draft=read(drafts,null);
  if(draft)rows.unshift({name:draft.name,desc:'Last edit on this device',b:draft});
  for(const b of local)rows.push({name:b.name,desc:Object.keys(b.gear).length+' equipped · Saved on this device',b});
  showChoices('Load build',rows,({b,example})=>{
    try{replace(cleanBuild(b),b.gear.mainhand?'mainhand':Object.keys(b.gear)[0]||'mainhand',example||b.gear.mainhand?.armory?'armory':'affixes')}
    catch{notify('Unable to load this build.')}
  });
}
function saveBuild(){
  const local=read(saves,[]);
  const b=structuredClone(build);
  b.name=b.name.trim()||'My loadout';
  const baseName=b.name;
  let number=1;
  while(local.some(q=>q.name===b.name))b.name=baseName.slice(0,48)+' ('+(++number)+')';
  if(persist(saves,[b,...local]))notify('Saved “'+b.name+'” on this device.');
}
async function share(){
  const url=location.origin+location.pathname+'#build='+await encodePlan(build);
  try{
    await navigator.clipboard.writeText(url);
    notify('Build link copied.');
  }catch{
    el('title').textContent='Copy build link';
    el('find').hidden=true;
    el('count').textContent='Copy the selected link to share your equipment.';
    el('results').innerHTML='<input aria-label="Build link" readonly>';
    const field=el('results').firstElementChild;
    field.value=url;
    dialog.showModal();
    field.select();
  }
}
function showEditor(){
  if(el('editor').getBoundingClientRect().top>window.innerHeight*.55)el('editor').scrollIntoView({block:'start'});
}
function selectSlot(k){
  if(!build.gear[k])return pickItem(k);
  key=k;tab=tab==='armory'?'armory':'affixes';render();showEditor();
}
search.addEventListener('input',()=>listChoices());
filter.addEventListener('change',()=>listChoices());
root.addEventListener('click',event=>{
  const btn=event.target.closest('button[data-do]');
  if(!btn||btn.disabled)return;
  const {do:act,key:k}=btn.dataset;
  const n=Number(btn.dataset.n),p=current();
  switch(act){
    case 'new':replace(blank());break;
    case 'load':loadBuild();break;
    case 'save':saveBuild();break;
    case 'share':share().catch(()=>notify('Unable to create a share link.'));break;
    case 'undo':if(stack.length){({build,key,tab}=stack.pop());remember();render()}break;
    case 'slot':selectSlot(k);break;
    case 'front':break;
    case 'change':pickItem(key);break;
    case 'accessory':pickItem(nextCurio());break;
    case 'unequip':edit(()=>{delete build.gear[key];if(!fixed.includes(key))key='mainhand';tab='affixes'});break;
    case 'tab':tab=k;render();controlForTab(k)?.focus({preventScroll:true});break;
    case 'view':
      view=k;
      for(const button of root.querySelectorAll('[data-do="view"]'))button.setAttribute('aria-pressed',String(button===btn));
      updateScores();
      break;
    case 'clear-traits':edit(v=>{delete v.armory});controlForTab('armory')?.focus({preventScroll:true});break;
    case 'match':
      edit(v=>{
        for(const other of eligibleMatches(build,v.armory.set))
          other.armory={...other.armory,set:v.armory.set};
      });
      el('set')?.focus({preventScroll:true});
      notify('Matched eligible pieces. Undo restores their previous sets.');
      break;
    case 'fill':edit(v=>{build.gear[key]=fillPiece(v)});break;
    case 'max':edit(v=>v.affixes.forEach(pair=>{pair[1]=100}));break;
    case 'affix':pickAffix(p,k,n);break;
    case 'unroll':edit(v=>v.affixes.splice(n,1));break;
    case 'enchant':pickEnchant(p);break;
    case 'unench':edit(v=>v.enchants.splice(n,1));break;
    case 'socket':edit(v=>v.gems.push(null));break;
    case 'gem':pickGem(p,n);break;
    case 'ungem':edit(v=>{v.gems[n]=null});break;
    case 'unsocket':edit(v=>v.gems.splice(n,1));break;
    case 'select':dialog.close();choose(choices[n]);break;
    case 'more':limit+=60;listChoices(true);break;
    case 'close':dialog.close();break;
  }
});
function controlForTab(k){return root.querySelector('[data-do="tab"][data-key="'+k+'"]')}
root.addEventListener('input',({target:t})=>{
  if(t===el('name')){build.name=t.value;remember();return}
  if(!t.hasAttribute('data-roll'))return;
  sliderStart??=snapshot();
  const index=Number(t.dataset.roll), p=current(), pair=p.affixes[index];
  pair[1]=Number(t.value);
  const r=roll(byAffix.get(pair[0]),p.rarity,p.tier,pair[1]);
  el('value-'+index).textContent=r.text;
  el('share-'+index).textContent=rollLabel(r);
  t.setAttribute('aria-valuetext',r.text+', '+rollLabel(r));
  updateScores();
});
root.addEventListener('change',({target:t})=>{
  if(t.hasAttribute('data-roll')){
    if(sliderStart){push(sliderStart);sliderStart=null;remember()}
    return;
  }
  if(t===el('tier'))edit(p=>{p.tier=Number(t.value)});
  else if(t===el('rarity'))edit(p=>changeRarity(p,t.value));
  else if(t.hasAttribute('data-trait'))edit(p=>{p.armory={...p.armory,[t.dataset.trait]:t.value}});
  else if(t===el('super'))edit(p=>{p.super=t.checked});
  else if(t.hasAttribute('data-enchant'))edit(p=>{p.enchants[t.dataset.enchant][1]=Number(t.value)});
  else if(t.hasAttribute('data-gem'))edit(p=>{p.gems[t.dataset.gem][1]=Number(t.value)});
  else return;
  if(t.id)root.querySelector('#'+t.id)?.focus({preventScroll:true});
});
async function start(){
  const params=new URLSearchParams(location.search);
  const code=new URLSearchParams(location.hash.slice(1)).get('build');
  try{
    if(code)build=await decodePlan(code);
    else if(params.has('example')&&Object.hasOwn(sets,params.get('example')))build=setExample(params.get('example'));
    else if(params.has('category')||params.has('item')||params.has('affix')){
      const seed=fromGuide(params);
      if(!seed)throw new Error('No matching gear');
      ({build,key}=seed);
      if(seed.adjusted)notify('Adjusted the tier to match this item’s loot pool.');
    }else{
      const draft=read(drafts,null);
      build=draft?cleanBuild(draft):demo();
    }
  }catch{
    build=demo();
    notify('Couldn’t open this build. Showing the example instead.');
  }
  if(!build.gear[key])key=Object.keys(build.gear)[0]||'mainhand';
  tab=build.gear[key]?.armory?'armory':'affixes';
  render();
}
window.addEventListener('hashchange',()=>{
  if (!new URLSearchParams(location.hash.slice(1)).has('build')) return;
  key='mainhand';
  start();
});
start();
