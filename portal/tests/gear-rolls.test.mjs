import test from 'node:test';
import assert from 'node:assert/strict';
import {affixes, bounds, byAffix, clash, fits, pool, quality, rangeText, roll, slots, tiers}
  from '../src/scripts/gear-rolls.mjs';

const get = id => byAffix.get(id);
const iron = id => get('compat/irons_apothic/'+id);
const compat = id => get('compat/apothic_compats/'+id);

test('a category override can remove an ability at just one rarity', () => {
  const firebreak = get('technique/tools/firebreak');
  assert.ok(fits(firebreak,'apotheosis:breaker','mythic'));
  assert.ok(fits(firebreak,'apotheosis:shears','legendary'));
  assert.ok(!fits(firebreak,'apotheosis:shears','mythic'));
  assert.ok(!pool('apotheosis:shears','mythic').includes(firebreak));
  assert.deepEqual(slots('irons_apothic:staff','mythic').sockets,[1,4]);
  assert.deepEqual(slots('irons_apothic:spellbook','mythic').sockets,[1,3]);
  assert.equal(slots('apotheosis:melee_weapon','plain').stat,0);
});

test('spell triggers follow the gear and rarity, with affinity required only when specified', () => {
  const strike = iron('melee/spell/flaming_strike');
  assert.ok(fits(strike,'apotheosis:melee_weapon','legendary'));
  assert.ok(!fits(strike,'apotheosis:melee_weapon','epic'));
  assert.ok(!fits(strike,'apotheosis:bow','legendary'));
  assert.doesNotMatch(strike.note,/affinity/);
  assert.match(iron('elemental/school_blood/necromancers').note,/Blood affinity/);
  assert.match(iron('imbued/shield_block').note,/Any shield/);
  const echo = iron('magic_weapons/spell/echoing');
  assert.ok(fits(echo,'irons_apothic:staff','rare'));
  assert.equal(rangeText(echo,'rare',4),'Lv. 2 – Lv. 3 · 8s cooldown');
});

test('duplicates, mutual exclusions and boss conditions are preserved', () => {
  const execute = get('melee/executing'), titan = get('rolls/assault/titan');
  assert.ok(clash(execute,execute));
  assert.ok(clash(execute,titan) && clash(titan,execute));
  assert.ok(!clash(execute,get('rolls/precision/falcon')));
  const frost = get('boss/frost');
  assert.match(frost.note,/Main-hand hits apply Slowness II for 3s/);
  assert.match(frost.note,/armor, taking damage grants Resistance I/);
  assert.match(frost.note,/share a cooldown of 8s/);
});

test('Mythic crit can roll the full span, while ordinary stats start at the rarity floor', () => {
  const falcon = get('rolls/precision/falcon');
  assert.deepEqual(bounds(falcon,'mythic',7),[0,1]);
  assert.equal(rangeText(falcon,'mythic',7),'+40% – +60%');
  const crit = roll(falcon,'mythic',7,76);
  assert.equal(crit.text,'+55.2%');
  assert.equal(crit.stat.value,55.2);
  assert.equal(quality([crit.share]),76);
  const graceful = get('melee/attribute/graceful');
  assert.deepEqual(bounds(graceful,'mythic',7),[0.978,1]);
  assert.equal(rangeText(graceful,'mythic',6),'+78.25% – +80.5%');
});

test('each Curio has one roll from zero to the tier cap, snapped to hundredths', () => {
  const curio = 'tnkloot:accessory';
  assert.equal(pool(curio,'mythic').length,8);
  assert.deepEqual(slots(curio,'mythic'),{stat:0,basic_effect:0,ability:0,boss:0,curio:1,sockets:[0,0]});
  const briar = get('trinkets/briar');
  assert.deepEqual(bounds(briar,'mythic',1),[0,0.25]);
  assert.equal(rangeText(briar,'mythic',1),'+0.16 – +0.22');
  // 58% of 25 is 14.5 steps, rounded up to 15. The score is 15/25.
  const health = roll(briar,'mythic',1,58);
  assert.equal(health.text,'+0.196');
  assert.equal(quality([health.share]),60);
  const lynx = roll(get('trinkets/lynx'),'common',0,50);
  assert.equal(lynx.text,'+0.05525%');
  assert.equal(lynx.share,7/13);
  assert.equal(quality([lynx.share]),54);
});

test('effect scores use integer duration and potency, skipping unchanged components', () => {
  const swift = get('breaker/mob_effect/swift');
  const low = roll(swift,'epic',6,0);
  assert.equal(low.text,'I · 16s · 30s cooldown');
  assert.equal(low.share,(6/7+0)/2);
  assert.equal(roll(swift,'epic',4,0).share,4/5);
  assert.equal(roll(get('armor/mob_effect/revitalizing'),'legendary',4).share,null);
  const area = get('breaker/effect/radial');
  assert.equal(roll(area,'mythic',0).share,null);
  assert.equal(roll(area,'mythic',7).text,'5 × 5');
});

test('compat affixes use the raw roll even when the displayed effect is fixed', () => {
  const scored = [
    iron('melee/spell/flaming_strike'), iron('imbued/shield_block'),
    iron('magic_weapons/mob_effect/elusive'), iron('elemental/school_blood/necromancers'),
    iron('elemental/school_blood/mana_cost'), iron('festive'),
    compat('dart_shooter/magical'), compat('potato_cannon/magical'),
    compat('dart_shooter/enchantment/prosperous')
  ];
  for(const a of scored){
    const low = roll(a,'legendary',4,0);
    assert.equal(low.share,Math.fround(0.55)/Math.fround(0.60),a.id);
    assert.equal(quality([low.share]),92);
    assert.equal(roll(a,'legendary',4,100).share,1);
  }
  assert.equal(rangeText(iron('festive'),'legendary',4),'4.5% – 5% · 20 rolls');
  assert.equal(roll(compat('dart_shooter/enchantment/prosperous'),'mythic',7).text,'+10');
  assert.equal(roll(get('ranged/magical'),'legendary',4).share,null);
  assert.equal(roll(get('technique/utility/recall'),'legendary',4).share,null);
});

test('quality averages unrounded scores, reserving 100% for fully capped rolls', () => {
  assert.equal(quality([null,NaN,-1]),null);
  assert.equal(quality([null,0,1]),50);
  assert.equal(quality([0.994,0.996]),99);
  assert.equal(quality([1,1,null]),100);
  assert.equal(quality([0.504,0.504,0.508]),51);
  // Java computes the mean before multiplying by 100.
  assert.equal(quality([0.21,0,0,0,0,0]),3);
});

test('every published affix has a valid range and nondecreasing score in each tier', () => {
  for(const a of affixes)for(const r of a.rarities){
    assert.ok(a.categories.some(c=>fits(a,c,r)),a.id+' '+r);
    for(const {rank} of tiers){
      const context = a.id+' '+r+' tier '+rank;
      assert.doesNotMatch(rangeText(a,r,rank),/NaN|undefined|Infinity|—/,context);
      const shares = [0,25,50,75,100].map(p=>roll(a,r,rank,p).share);
      if(shares.every(x=>x===null))continue;
      assert.ok(shares.every((x,i)=>Number.isFinite(x) && x>=0 && (!i||x>=shares[i-1])),context);
      assert.equal(shares.at(-1),1,context);
    }
  }
});
