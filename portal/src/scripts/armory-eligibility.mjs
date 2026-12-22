// Unidentified Loot 1.3.0.4, Armory.roll and ArmoryRules.path. A catalogue
// entry represents its identified form unless only crafted gear is available.
// Rarity is checked separately so a reforge can keep previously rolled traits.
const categories = new Set([
  'apotheosis:helmet', 'apotheosis:chestplate', 'apotheosis:leggings', 'apotheosis:boots',
  'apotheosis:shield', 'apotheosis:melee_weapon', 'apotheosis:bow', 'apotheosis:trident',
  'apothic_compats:dart_shooter', 'irons_apothic:staff'
]);

// The 1.2.1 equipment audit lists these weapons even though Apotheosis
// classifies them as breakers or untyped. Brontes and Void Forge also
// qualify through Cataclysm's minecraft:swords tag.
const otherWeapons = new Set([
  'aether:cloud_staff', 'aether:lightning_knife', 'alexscaves:dreadbow',
  'alexscaves:galena_gauntlet', 'alexscaves:sea_staff', 'alexscaves:sugar_staff',
  'ars_elemental:spell_horn', 'ars_nouveau:novice_spell_book',
  'cataclysm:brontes', 'cataclysm:cursed_bow', 'cataclysm:void_forge',
  'cataclysm:wither_assault_shoulder_weapon', 'legendary_monsters:mossy_hammer',
  'legendary_monsters:wand_of_clouds', 'mowziesmobs:ice_crystal', 'mowziesmobs:sculptor_staff',
  'twilightforest:fortification_scepter', 'twilightforest:lifedrain_scepter',
  'twilightforest:stale_bread', 'twilightforest:twilight_scepter',
  'twilightforest:zombie_scepter', 'wom:ender_blaster'
]);

// The builder uses "sword" for many melee profiles. These melee items
// neither extend SwordItem nor carry minecraft:swords. Gesetz is a shield.
const nonSwords = new Set([
  'alexscaves:frostmint_spear', 'block_factorys_bosses:sandworm_gauntlet',
  'block_factorys_bosses:undying_tentacle', 'cataclysm:coral_bardiche', 'cataclysm:coral_spear',
  'farmersdelight:diamond_knife', 'farmersdelight:flint_knife', 'farmersdelight:iron_knife',
  'farmersdelight:netherite_knife', 'minecraft:copper_spear', 'minecraft:diamond_spear',
  'minecraft:iron_spear', 'minecraft:netherite_spear', 'minecraft:stone_spear',
  'minecraft:wooden_spear', 'mowziesmobs:naga_fang_dagger', 'mowziesmobs:spear',
  'witchery:death_sickle', 'witchery:huntsman_spear', 'wom:celerity_bracelet',
  'wom:demon_bracelet', 'wom:gesetz', 'wom:obsidian_bracelet'
]);
const extraSwords = new Set([
  'cataclysm:brontes', 'cataclysm:void_forge', 'twilightforest:stale_bread', 'wom:ender_blaster'
]);

function pathFor({id, category, kind, slot}) {
  if (slot !== 'mainhand') return null;
  const path = id.split(':')[1];
  // Every entry in the pack's bow category extends BowItem or CrossbowItem,
  // including the two cannons, Mowzie's Blowgun and Rainfall Serenity.
  if (category === 'apotheosis:bow' || path.endsWith('bow')) return 'gale';
  if (kind === 'axe' || kind === 'mace' || id === 'celestisynth:poltergeist' ||
      id === 'legendary_monsters:fiery_jaw' || /greatsword|colossal|hammer|halberd|greataxe|claymore/.test(path)) return 'titan';
  if (extraSwords.has(id) || (category === 'apotheosis:melee_weapon' && !nonSwords.has(id))) return 'eclipse';
  return null;
}

export function eligibility(item) {
  const traits = !!item && !item.crafted && item.slot !== 'accessory' &&
    (categories.has(item.category) || otherWeapons.has(item.id));
  return {traits, path: traits ? pathFor(item) : null, keystone: traits};
}
