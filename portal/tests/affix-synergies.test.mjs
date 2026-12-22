import test from 'node:test';
import assert from 'node:assert/strict';
import {affixes,byAffix} from '../src/scripts/gear-rolls.mjs';
import {synergyPart, pairFor, rollMatches, buildPairs, synergies} from '../src/scripts/gear-synergies.mjs';
import {buildSearchDocuments} from '../src/lib/search-documents.js';

test('armory pairs use the effect first, and Precision can favor Curio rolls',()=>{
  const storm=byAffix.get('boss/storm');
  assert.equal(synergyPart(storm),'lightning');
  assert.equal(rollMatches(storm,'wildfire'),false);
  assert.equal(pairFor(storm).name,'Chain Lightning');
  const lynx=byAffix.get('trinkets/lynx');
  assert.equal(rollMatches(lynx,'precision'),true);
  assert.equal(rollMatches(lynx,'shatter'),false);
  assert.equal(affixes.filter(a=>rollMatches(a,'precision')).length,10);
  assert.equal(affixes.filter(a=>pairFor(a)).length,33);
  for(const s of synergies){
    for(const k of s.keys) assert.ok(affixes.some(a=>rollMatches(a,s.id)&&rollMatches(a,k)),k);
  }
});
test('unrelated stats and duplicate affixes never supply a missing partner',()=>{
  const weapon={affixes:[['rolls/assault/winter',80]],gems:[['rolls/precision/falcon',99]]};
  const crit={affixes:[['rolls/precision/falcon',90]]};
  const gear={mainhand:weapon,offhand:weapon,curio:crit};
  assert.deepEqual(buildPairs({gear}).map(s=>s.missing),['crit']);
  gear.offhand=crit;
  assert.deepEqual(buildPairs({gear}).map(s=>[s.id,s.missing]),[['shatter',null]]);
  assert.deepEqual(buildPairs({gear:{}}),[]);
});
test('each synergy and its individual partners are searchable',()=>{
  const docs=buildSearchDocuments({},'/TownsAndKingdoms/');
  for (const pair of synergies){
    assert.equal(docs.filter(d=>d.url==='/TownsAndKingdoms/loot/affixes/?pair='+pair.id).length,1);
    for(const a of affixes.filter(a=>pairFor(a)===pair)){
      assert.ok(docs.find(d=>d.category==='Affixes'&&d.id===a.id).description.includes(pair.name));
    }
  }
});
