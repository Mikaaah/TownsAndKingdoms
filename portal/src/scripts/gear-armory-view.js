import {spellPayment,armoryAllowed,awakeningText,canRollTrait,corruptions,fields,keystones,paths,sets,stages,traitCount} from './gear-armory.mjs';
import {eligibility} from './armory-eligibility.mjs';
import {bonuses,byItem,slotName} from './gear-builder.mjs';
import {byRarity,pretty,signed} from './gear-rolls.mjs';

export const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const qty=n=>pretty(+n.toFixed(4));
const formatted=(n,unit)=>qty(n)+unit;
const change=(n,unit)=>signed(+n.toFixed(4))+unit;
function modifier(s){
  if(s.operation==='add_multiplied_total')return '×'+qty(1+s.value/100);
  return change(s.value,s.unit)+(s.operation==='add_multiplied_base'?' base':'');
}
const line=(name,value)=>`<div class="gb-line"><span>${esc(name)}</span><b>${esc(value)}</b></div>`;
const tag=name=>`<span class="gb-tag">${esc(name)}</span>`;
const slotList=slots=>slots.map(slotName).join(' · ');
const foot=(label,text)=>`<div class="gb-effect"><strong>${esc(label)}</strong><small>${esc(text)}</small></div>`;

export function eligibleMatches(build,set){
  return Object.values(build.gear).filter(p=>canRollTrait(p.rarity,'set')&&
    eligibility(byItem.get(p.id)).traits&&p.armory?.set!==set);
}

function setProgress(group,all=false){
  const n=group.slots.length;
  const steps=group.steps.map(({text},i)=>{
    const goal=(i+1)*2,active=n>=goal;
    if(!all&&!active&&n<goal-2)return '';
    return `<li class="${active?'is-on':''}"><b>${goal} pc</b> <span>${active?'':'Next · '}${esc(text)}</span></li>`;
  }).join('');
  return `<div class="gb-set">
    <div class="gb-line"><strong>${esc(group.name)}</strong>${tag(n+' / 6')}</div>
    <div class="gb-track" aria-hidden="true">${Array.from({length:6},(_,j)=>`<i class="${j<n?'is-on':''}"></i>`).join('')}</div>
    <small>${esc(slotList(group.slots))}</small><ul>${steps}</ul>
  </div>`;
}
function keyStatus(k,active){
  if(k.dormant)return 'Dormant until Mythic';
  if(k===active)return 'Active';
  return 'Inactive · '+active.name+' in '+slotName(active.slot).toLowerCase()+' takes priority';
}
export function armoryOverview(state){
  const {sets,curses,keys,activeKey,awakenings}=state;
  if(!sets.length&&!curses.length&&!keys.length&&!awakenings.length)return '';
  const group=(title,body)=>body?`<h3>${title}</h3>${body}`:'';
  return `<div class="gb-line"><h2>Equipped traits</h2><a href="#armory">Guide ↗</a></div>`+
    sets.map(s=>setProgress(s)).join('')+
    group('Corruption',curses.map(c=>foot(c.name+' · '+slotList(c.slots),c.text+(c.slots.length>1?' Duplicate copies count once.':''))).join(''))+
    group('Awakening',awakenings.map(a=>foot(a.name+' · '+slotName(a.slot),a.text)).join(''))+
    group('Keystones',keys.map(k=>foot(k.name+' · '+slotName(k.slot),keyStatus(k,activeKey)+(k===activeKey?' · '+k.text:''))).join(''));
}

export function armoryEditor(p,item,key,build,state){
  const rules=eligibility(item);
  if(!rules.traits){
    const why=item.slot==='accessory'?'Accessories and held Curios use their own pool.':
      item.id==='minecraft:elytra'?'Elytra bypass identification.':item.crafted?'This item only appears as crafted gear in the catalog.':'This item cannot roll Armory traits.';
    return `<p>${why} Choose an eligible identified weapon, shield or armor piece. <a href="#gear-quality">See eligibility</a>.</p>`;
  }
  const a=p.armory??{};
  const row=field=>{
    const {label,min,choices}=fields[field],value=a[field],canUse=armoryAllowed(rules,field);
    const unlocked=canUse&&canRollTrait(p.rarity,field);
    const why=!canUse?'No path for this item':byRarity.get(min).name+(min==='mythic'?' only':' or higher');
    const path=paths[rules.path];
    const labelText=field==='awakening'&&path?label+' · '+path.name:label;
    const options=Object.entries(choices).filter(([id])=>unlocked||id===value).map(([id,desc])=>{
      const name=desc.name??desc;
      return `<option value="${id}" ${id===value?'selected':''}>${esc(name)}</option>`;
    }).join('');
    const select=`<label>${esc(labelText)}
      <select id="gb-${field}" data-trait="${field}" ${!unlocked&&!value?'disabled':''}>
        <option value="">${unlocked||value?'None':why}</option>${options}
      </select></label>`;
    let hint='';
    if(!unlocked&&!value)hint=canUse?'Choose '+why+' to plan this trait.':'Only supported weapons can awaken.';
    else if(field==='set'){
      if(value){
        const g=state.sets.find(s=>s.id===value);
        const n=g.slots.length,goal=n===6?6:2*(Math.floor(n/2)+1);
        hint=n+' of 6 equipped. '+(n===6?'All bonuses active.':'Next at '+goal+' pieces · '+g.steps[goal/2-1].text);
      }else hint='Bonuses unlock at 2, 4 and 6 pieces.';
    }else if(field==='corruption'){
      const duplicate=state.curses.some(c=>c.id===value&&c.slots.length>1);
      hint=value?corruptions[value].text+(duplicate?' Already active on another piece. Counts once.':''):'Each distinct corruption applies once.';
    }else if(field==='awakening'){
      hint=value?awakeningText(path,value,key):'The weapon determines its path. Stirring unlocks '+path.passive+'.';
    }else if(field==='keystone'){
      hint=value?keyStatus(state.keys.find(k=>k.slot===key),state.activeKey)+'. '+keystones[value].text:'Only one keystone can be active. Main hand has first priority.';
    }
    if(!unlocked&&value)hint+=' Kept after reforging. Clearing it requires a higher rarity to add it again.';
    return `<div class="gb-trait">${select}<small>${esc(hint)}</small></div>`;
  };
  const n=a.set?eligibleMatches(build,a.set).length:0;
  return `<div class="gb-armory-fields">${Object.keys(fields).map(row).join('')}</div>
    <div class="gb-line gb-subtools gb-armory-tools">
      ${n?`<button data-do="match" title="Replace the set on all other eligible pieces. Undo restores the previous sets.">Apply ${sets[a.set].name} to ${n} more</button>`:'<a href="#sets">Set bonuses ↗</a>'}
      <button data-do="clear-traits" ${traitCount(p)?'':'disabled'}>Clear traits</button>
    </div>
    <p>These are possible drops. Changing rarity models a reforge and keeps existing traits. Unaffixed clears them.</p>`;
}

function statRow(s,open){
  const val=formatted(s.value,s.unit);
  const delta=Math.abs(s.delta)>1e-8?change(s.delta,s.unit):'';
  const difference=delta?`<small class="${s.delta<0?'is-down':'is-up'}">${delta}</small>`:'';
  const amounts=s.sources.map(m=>line(m.source,modifier(m))).join('');
  const math=qty(s.base+s.flat)+(s.plusBase?' × '+qty(1+s.plusBase):'')+
    (s.multiplier!==1?' × '+qty(s.multiplier):'');
  return `<details data-stat="${esc(s.id)}" ${open?'open':''}>
    <summary><span>${esc(s.name)}${s.capped?tag('Limit'):''}</span>${difference}<b>${val}</b></summary>
    <div class="gb-breakdown">${line('Player base',formatted(s.base,s.unit))}${amounts}
      ${s.sources.length?line('Calculation',math+' = '+qty(s.raw)):''}
      ${s.capped?line('After limit',val):''}
      ${s.id==='minecraft:generic.movement_speed'?line('Relative to walking speed',qty(100*s.value/s.base)+'%'):''}
    </div></details>`;
}
export function renderStats(target,build,result,mode){
  const open=new Set([...target.querySelectorAll('details[open]')].map(e=>e.dataset.stat));
  if(mode==='bonuses'){
    const list=bonuses(build,result.mods);
    target.innerHTML='<small>Affixes, gems and passive traits</small>'+
      (list.map(s=>line(s.name,modifier(s))).join('')||'<p>No modifiers selected.</p>');
  }else{
    target.innerHTML=`<div class="gb-stat-header"><span>Attribute</span><span>Change</span><span>Total</span></div>`+
      result.totals.map(s=>statRow(s,open.has(s.id))).join('');
  }
  const extra=target.parentElement.querySelector('#gb-other');
  const alreadyOpen=extra.querySelector('details')?.open;
  const other=result.effects.map(e=>foot(e.name+' · '+slotName(e.slot),e.text)).join('');
  extra.innerHTML=(result.missing.length?`<p>Missing native values for ${esc(result.missing.join(', '))}.</p>`:'')+
    result.unknown.map(m=>line(m.name+' · bonus only',modifier(m))).join('')+
    (other?`<details class="gb-method" ${alreadyOpen?'open':''}><summary>Other effects &amp; enchants (${result.effects.length})</summary>${other}</details>`:'');
}

export function triggerInfo(target,result,pairs){
  const {activeKey,curses}=result.armory;
  const value=id=>result.totals.find(t=>t.id===id).value;
  const hp=value('minecraft:generic.max_health'),mana=value('irons_spellbooks:max_mana');
  const hasCost=curses.some(c=>c.id==='overcharged')||activeKey?.id==='blood_pact';
  let rows='';
  if(activeKey?.id==='second_wind')rows+=line('Second Wind · after rescue',qty(Math.max(1,hp/4))+' HP');
  if(activeKey?.id==='soul_harvest')rows+=line('Soul Harvest · per kill',qty(mana/20)+' mana');
  if(pairs.some(pair=>pair.id==='blood-ward'&&!pair.missing))rows+=line('Blood Ward · absorption cap',qty(Math.min(8,hp/5))+' HP');
  if(curses.some(c=>c.id==='overcharged'))rows+=line('Overcharged · mana cost','×1.35');
  if(!rows&&!hasCost){target.replaceChildren();return}
  let info=target.querySelector('.gb-derived');
  if(!info){
    info=document.createElement('div');
    info.className='gb-derived';
    target.append(info);
  }
  info.innerHTML=rows;
  let calc=target.querySelector('details');
  if(!hasCost){calc?.remove();return}
  if(!calc){
    calc=document.createElement('details');
    calc.className='gb-method';
    calc.innerHTML=`<summary>Check a spell cost</summary>
      <p>Enter the cost after discounts. Assumes full health and a single cast.</p>
      <div class="gb-fields">
        <label>Mana cost<input type="number" min="0" max="2147483647" value="100" step="1"></label>
        <label>Mana available<input type="number" min="0" step="any"></label>
      </div><output aria-live="polite"></output>`;
    target.append(calc);
  }
  const [cost,available]=calc.querySelectorAll('input');
  available.placeholder=qty(mana);
  const summary=calc.querySelector('output');
  calc.oninput=()=>{
    if(!cost.value||!cost.validity.valid||!available.validity.valid){
      summary.textContent='Use a whole mana cost and non-negative mana.';return;
    }
    const current=available.value===''?mana:available.valueAsNumber;
    const {required,shortage,price,allowed}=spellPayment(result.armory,cost.valueAsNumber,current,hp);
    const status=!allowed?'Cannot cast. Short by '+qty(shortage)+' mana.':
      price?'Blood Pact spends '+qty(price)+' HP. '+qty(hp-price)+' HP left.':qty(current-required)+' mana left.';
    summary.textContent=qty(required)+' mana required. '+status;
  };
  calc.oninput();
}
