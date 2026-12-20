import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import {
  allowed, blank, bonuses, byItem, cleanBuild, cleanPiece, compatibleSlot,
  decodePlan, demo, encodePlan, equipmentSlot, fromGuide, gemCapacity, grade,
  items, piece, slotKeys, warnings,
} from '../src/scripts/gear-builder.mjs';
import { affixes, fits } from '../src/scripts/gear-rolls.mjs';

const sword = 'minecraft:netherite_sword';
const heart = 'artifacts:crystal_heart';
const falcon = 'rolls/precision/falcon';
const ballast = 'apotheosis:core/ballast';
const endersurge = 'apotheosis:the_end/endersurge';
const build = gear => ({...blank(), gear});
const guide = params => fromGuide(new URLSearchParams(params));

test('every catalog item can be equipped and saved in its default slot', () => {
  assert.equal(byItem.size, items.length);
  for (const item of items) {
    const key = equipmentSlot(item);
    assert.ok(slotKeys.includes(key), item.id);
    const p = piece(item.id, item.tiers[0]);
    assert.deepEqual(cleanBuild(build({[key]: p})).gear[key], p, item.id);
  }
});

test('chestplates, worn accessories, held relics and weapons respect their slots', () => {
  assert.equal(slotKeys.filter(key => /^c\d+$/.test(key)).length, 25);
  const chestplate = piece('minecraft:netherite_chestplate');
  const c24 = piece(heart);
  const mainhand = piece('relics:astral_satchel');
  const offhand = piece(sword);
  const valid = build({chestplate, c24, mainhand, offhand});
  assert.deepEqual(cleanBuild(valid), valid);
  for (const gear of [
    {chestplate: c24}, {c0: chestplate}, {c1: mainhand},
    {offhand: piece('epicfight:uchigatana')}, {helmet: {id: 'missing:helmet'}},
  ]) assert.throws(() => cleanBuild(build(gear)), /item|slot/i);
  assert.ok(compatibleSlot(byItem.get(mainhand.id), 'offhand'));
  const shield = piece('minecraft:shield');
  assert.deepEqual(warnings(build({mainhand: piece(sword), offhand: shield})), []);
  for (const id of ['epicfight:uchigatana', 'minecraft:bow']) {
    assert.ok(warnings(build({mainhand: piece(id), offhand: shield})).length, id);
  }
});

test('rare weapons keep two stats and one effect, excluding duplicates and clashes', () => {
  const p = piece(sword, 7, 'rare');
  p.affixes = [
    ['rolls/assault/cinder', 140], ['rolls/assault/winter', 50], [falcon, -4],
    [falcon, 90], ['melee/attribute/violent', 25], ['melee/mob_effect/bloodletting', 61],
    ['melee/executing', 99], ['trinkets/briar', 83], ['missing:affix', 77],
  ];
  assert.deepEqual(cleanPiece(p).affixes, [
    ['rolls/assault/cinder', 100], [falcon, 0], ['melee/mob_effect/bloodletting', 61],
  ]);
  assert.deepEqual(cleanPiece({...p, rarity: 'plain'}).affixes, []);
});

test('Curios get one Curio roll, and only matching boss drops get signatures', () => {
  const c = piece(heart, 7, 'mythic');
  c.affixes = [[falcon, 90], ['trinkets/briar', 81], ['trinkets/fang', 42]];
  assert.deepEqual(cleanPiece(c).affixes, [['trinkets/briar', 81]]);
  const spear = piece('cataclysm:ancient_spear', 7, 'mythic');
  spear.affixes = [['boss/storm', 62], ['boss/earth', 87]];
  assert.deepEqual(cleanPiece(spear).affixes, [['boss/earth', 87]]);
  assert.deepEqual(cleanPiece({...spear, id: sword}).affixes, []);
});

test('a full set of maximum affix rolls earns Perfect, a single maxed stat does not', () => {
  const p = piece(sword, 7, 'mythic');
  p.affixes = [[falcon, 100]];
  assert.deepEqual(grade(p), {percent: 100, complete: false, perfect: false});
  p.affixes.push(...[
    'rolls/precision/verdict', 'melee/attribute/violent', 'melee/attribute/vampiric',
    'melee/mob_effect/bloodletting', 'melee/executing',
  ].map(id => [id, 100]));
  assert.deepEqual(grade(cleanPiece(p)), {percent: 100, complete: true, perfect: true});
  p.affixes[0][1] = 50;
  assert.ok(grade(p).percent < 100);
  assert.equal(grade(p).perfect, false);
});

test('Super Forge permits conflicts and extended levels but preserves hard caps and item limits', () => {
  const p = piece('minecraft:crossbow', 7, 'plain');
  p.enchants = [
    ['minecraft:piercing', 12], ['minecraft:multishot', 3], ['minecraft:quick_charge', 6],
    ['minecraft:fortune', 2], ['minecraft:vanishing_curse', 1], ['minecraft:piercing', 3],
  ];
  const standard = cleanPiece(p);
  assert.deepEqual(standard.enchants, [
    ['minecraft:piercing', 8], ['minecraft:quick_charge', 4], ['minecraft:vanishing_curse', 1],
  ]);
  const forged = cleanPiece({...p, super: true});
  assert.deepEqual(forged.enchants, [
    ['minecraft:piercing', 9], ['minecraft:multishot', 2],
    ['minecraft:quick_charge', 4], ['minecraft:vanishing_curse', 1],
  ]);
  assert.deepEqual(cleanPiece({...forged, super: false}), standard);
});

test('pack overrides allow Sharpness with Smite and protect item-specific exceptions', () => {
  const p = piece(sword);
  p.enchants = [['minecraft:sharpness', 9], ['minecraft:smite', 6], ['minecraft:bane_of_arthropods', 2]];
  assert.deepEqual(cleanPiece(p).enchants, [['minecraft:sharpness', 7], ['minecraft:smite', 6]]);
  const cannon = piece('create:potato_cannon');
  cannon.enchants = [['minecraft:infinity', 1], ['create:potato_recovery', 1], ['minecraft:looting', 3]];
  assert.deepEqual(cleanPiece(cannon).enchants, [['create:potato_recovery', 1], ['minecraft:looting', 3]]);
});

test('sockets enforce minimums, unique gems per item, available purities and manual capacity', () => {
  const p = piece(sword, 7, 'mythic');
  assert.deepEqual(cleanPiece({...p, gems: []}).gems, [null]);
  p.gems = [[endersurge, 9], [endersurge, 0], [ballast, -1], [ballast, 5]];
  assert.deepEqual(cleanPiece(p).gems, [[endersurge, 1], null, [ballast, 0]]);
  const plain = piece(sword, 7, 'plain');
  assert.deepEqual(allowed(plain).sockets, [0, 0]);
  assert.equal(gemCapacity(plain), 2);
  const rod = piece('minecraft:fishing_rod');
  assert.equal(gemCapacity(rod), 0);
  assert.deepEqual(cleanPiece({...rod, gems: [[ballast, 1]]}).gems, []);
});

test('non-unique gem bonuses add to matching stats without changing affix quality', () => {
  const p = piece(sword, 7, 'mythic');
  p.affixes = [['melee/attribute/violent', 100], [falcon, 100]];
  const socketed = cleanPiece({...p, gems: [[ballast, 3], [ballast, 5]]});
  const stats = bonuses(build({mainhand: socketed}));
  assert.equal(stats.length, 2);
  assert.equal(stats.find(s => s.id === 'minecraft:generic.attack_damage').value, 8 + 5 + 10);
  assert.equal(stats.find(s => s.id === 'apothic_attributes:crit_chance').value, 60);
  assert.deepEqual(grade(socketed), grade(p));
});

test('guide links retain the requested weapon and adjust an unsupported tier', () => {
  const params = {category: 'apotheosis:melee_weapon', item: 'epicfight:uchigatana', rarity: 'mythic', affix: falcon};
  for (const [tier, expected] of [[3, 3], [7, 5]]) {
    const {build, key, adjusted} = guide({...params, tier});
    assert.equal(key, 'mainhand');
    assert.equal(adjusted, tier !== expected);
    assert.deepEqual(build.gear[key], {...piece(params.item, expected, 'mythic'), affixes: [[falcon, 100]]});
  }
  assert.equal(guide({...params, category: 'apotheosis:helmet'}), null);
});

test('every eligible guide combination resolves to a compatible piece or an unavailable boss drop', () => {
  for (const a of affixes) for (const category of a.categories) for (const rarity of a.rarities) {
    if (!fits(a, category, rarity)) continue;
    const params = {category, rarity, tier: 7, affix: a.id};
    const result = guide(params);
    const label = [a.id, category, rarity].join(' ');
    if (a.type === 'boss' && !items.some(i => i.category === category && i.boss?.includes(a.id.slice(5)))) {
      assert.equal(result, null, label);
      continue;
    }
    assert.ok(result, label);
    const p = cleanBuild(result.build).gear[result.key];
    assert.equal(byItem.get(p.id).category, category, label);
    assert.equal(p.rarity, rarity, label);
    assert.deepEqual(p.affixes, [[a.id, 100]], label);
  }
});

test('sharing preserves equipment, empty sockets, Super Forge and Unicode in both link formats', async () => {
  const b = demo();
  b.name = 'Mikaaah · Épée ⚔';
  b.gear.mainhand.super = true;
  b.gear.mainhand.gems = [[ballast, 3], null];
  b.gear.c24 = piece(heart, 5, 'rare');
  assert.ok(b.gear.chestplate && b.gear.mainhand.affixes.length && b.gear.mainhand.enchants.length);
  const code = await encodePlan(b);
  assert.match(code, /^[zp][A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodePlan(code), b);
  const plain = 'p' + Buffer.from(JSON.stringify(b)).toString('base64url');
  assert.deepEqual(await decodePlan(plain), b);
});

test('imports reject invalid versions, malformed codes and oversized expanded plans', async () => {
  assert.throws(() => cleanBuild({...blank(), version: 2}), /Unsupported build/);
  await assert.rejects(decodePlan('p%%!'), /Invalid code/);
  await assert.rejects(decodePlan('p' + 'x'.repeat(330000)), /Invalid code/);
  const large = deflateSync(JSON.stringify({...blank(), name: 'a'.repeat(250001)}));
  await assert.rejects(decodePlan('z' + large.toString('base64url')), /too large/i);
});

test('magic rolls use the selected item, while ordinary swords still allow an imbued trigger', () => {
  const ice = 'compat/irons_apothic/elemental/school_ice/attribute';
  const imbue = 'compat/irons_apothic/imbued/melee_hit';
  const p = piece(sword, 7, 'mythic');
  p.affixes = [[ice, 100], [imbue, 100]];
  assert.deepEqual(cleanPiece(p).affixes, [[imbue, 100]]);
  assert.equal(guide({item: sword, affix: ice, rarity: 'mythic'}), null);
  const staff = guide({category: 'irons_apothic:staff', affix: ice, tier: 5, rarity: 'mythic'});
  assert.equal(staff.build.gear[staff.key].id, 'irons_spellbooks:ice_staff');
  assert.equal(staff.adjusted, false);
});

test('invalid equipment containers and extra slots do not silently become empty builds', () => {
  assert.throws(() => cleanBuild(build([])), /Unsupported/);
  assert.throws(() => cleanBuild(build({c25: piece(heart)})), /Unsupported/);
});
