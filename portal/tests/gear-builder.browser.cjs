// Run against the built site, e.g. PORTAL_URL=http://127.0.0.1:4321/TownsAndKingdoms/gear/
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const p=await b.newPage({viewport:{width:1440,height:960}});
 const base=process.env.PORTAL_URL||'http://127.0.0.1:4321/TownsAndKingdoms/gear/';
 const errors=[];p.setDefaultTimeout(7000);
 p.on('pageerror',e=>errors.push(e.message)); p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(new URL(base).origin))errors.push(r.status()+' '+r.url());});
 const txt=async s=> (await p.locator(s).first().innerText()).replace(/\s+/g,' ');
 async function go(url){
  const resp=await p.goto(url);
  if(resp)assert.equal(resp.status(),200);
  await p.waitForSelector('#gb-set');
 }
try{
 await go(base);
 const act=(action,key)=>p.locator('[data-do="'+action+'"]'+(key?'[data-key="'+key+'"]':'')).first().click();
 const value=k=>p.locator('#gb-'+k).inputValue();
 const choose=(k,v)=>p.selectOption('#gb-'+k,v);
 const stat=k=>txt('[data-stat="'+k+'"] summary b');
 const armor='minecraft:generic.armor',crit='apothic_attributes:crit_damage';
 assert.equal(await value('set'),'frost');
 await p.locator('[data-stat="'+armor+'"] summary').click();
 assert.match(await txt('[data-stat="'+armor+'"]'),/Winterguard/);
 console.log('Initial armor',await stat(armor));
 await choose('corruption','glass_cannon');
 assert.equal(await stat(armor),'12.6');
 await act('slot','boots');await choose('corruption','reckless');
 console.log('Stacked armor',await txt('[data-stat="'+armor+'"]'));
 assert.equal(await stat(armor),'9.45');await act('view','bonuses');assert.match(await txt('#gb-stats'),/×0.45/);await act('view','totals');
 assert.match(await txt('#gb-pairs'),/Chain Lightning/);
 await act('slot','leggings');await choose('corruption','reckless');
 assert.match(await txt('#gb-active'),/Duplicate copies count once/);
 assert.equal(await stat(armor),'9.45');await act('view','bonuses');assert.match(await txt('#gb-stats'),/×0.45/);await act('view','totals');
 await act('slot','mainhand');await act('match');
 assert.match(await txt('#gb-active'),/4 \/ 6/);
 await act('undo');assert.match(await txt('#gb-active'),/Stormstrider/);
 const active=Number((await stat(crit)).replace('%',''));
 await choose('awakening','dormant');assert.equal(Number((await stat(crit)).replace('%','')),active-15);
 await choose('awakening','ascended');await choose('keystone','blood_pact');
 await choose('corruption','overcharged');assert.equal(await stat('irons_spellbooks:spell_power'),'150%');
 await p.locator('#gb-triggers summary').click();
 let values=p.locator('#gb-triggers input');
 await values.first().fill('11');await values.last().fill('6');
 console.log('Spell',await txt('#gb-triggers output'));
 assert.match(await txt('#gb-triggers output'),/0.9 HP/);
 await act('slot','chestplate');await choose('rarity','mythic');await choose('keystone','soul_harvest');
 assert.match(await txt('#gb-active'),/Inactive.*Blood Pact/);
 await act('slot','mainhand');await choose('rarity','uncommon');
 assert.match(await txt('#gb-active'),/Dormant until Mythic/);
 assert.match(await txt('#gb-triggers'),/Soul Harvest/);
 assert.equal(await value('set'),'frost');assert.equal(await value('awakening'),'ascended');
 await choose('rarity','mythic');assert.equal(await value('keystone'),'blood_pact');
 await act('view','bonuses');assert.match(await txt('#gb-stats'),/×0.75/);
 await act('view','totals');
 await p.fill('#gb-name','Test armory Δ');await act('save');
 await p.context().grantPermissions(['clipboard-write','clipboard-read'],{origin:new URL(base).origin});
 await act('share');await p.getByText('Build link copied.',{exact:true}).waitFor();
 const shared=await p.evaluate(()=>navigator.clipboard.readText());
 console.log('Share length',shared.length);assert.ok(shared.includes('#build='));
 await act('new');assert.equal(await stat(armor),'0');
 await act('load');await p.locator('#gb-results [data-do="select"]').filter({hasText:'Test armory Δ'}).first().click();
 assert.equal(await value('name'),'Test armory Δ');assert.match(await txt('#gb-active'),/Blood Pact/);
 await act('new');await go(shared);assert.equal(await value('awakening'),'ascended');
 await act('clear-traits');assert.equal(await value('set'),'');await act('undo');assert.equal(await value('set'),'frost');
 for(const [name,path] of [['Winterguard','Titan'],['Ashen Monarch','Eclipse'],['Stormstrider','Gale']]){
  await act('load');await p.locator('#gb-results [data-do="select"]').filter({hasText:'Six-piece example'}).filter({hasText:name}).first().click();
  assert.match(await txt('#gb-active'),/6 \/ 6/);assert.ok((await txt('#gb-active')).includes(path));
  console.log(name,path,await stat(armor));
 }
 await act('slot','offhand');await act('tab','affixes');await act('max');assert.match(await txt('#gb-quality'),/100%/);
 await act('tab','armory');await act('slot','boots');assert.equal(await p.locator('#gb-awakening').isDisabled(),true);
 await act('slot','mainhand');await choose('corruption','overcharged');
 await p.locator('#gb-triggers summary').click();
 for(let width of [320,390,800,1024,1190,1280,1366,1440,1920]){
  await p.setViewportSize({width,height:900});
  const sizes=await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.gb-panel')].map(e=>e.scrollWidth-e.clientWidth)]);
  assert.equal(sizes[0],width);assert.ok(sizes.slice(1).every(n=>n<3),width+' '+sizes);
 }
 console.log('Responsive layout OK');
 for(const id of ['ashen','frost','storm']){
  await go(base+'?example='+id);
  assert.equal(await value('set'),id);
  assert.match(await txt('#gb-active'),/6 \/ 6/);
  assert.match(await txt('#gb-pairs'),/Paired/);
 }
 assert.equal(errors.length,0);
}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;})
