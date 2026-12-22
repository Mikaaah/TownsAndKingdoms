"""Project the pack's Unidentified Loot rules into the handbook catalog."""
from __future__ import annotations

import json
import re
from pathlib import Path

# ProgressionMath.rollTier in TNK Progression 1.1.16, called by LevelTierRoll.
LEVEL_GROUPS = (
    (1, 10, ((0, 20), (1, 80))),
    (11, 20, ((1, 55), (2, 45))),
    (21, 30, ((2, 70), (3, 30))),
    (31, 50, ((3, 60), (4, 40))),
    (51, 70, ((3, 25), (4, 55), (5, 20))),
    (71, 80, ((4, 40), (5, 50), (6, 10))),
    (81, 94, ((4, 15), (5, 55), (6, 30))),
    (95, 100, ((5, 60), (6, 35), (7, 5))),
)
# TNK Loot 1.3.0.4 normalizes older weapon entries in ConfigCategoryMixin.
HELD_RELICS = {'relics:chorus_staff', 'reliquified_ars_nouveau:architects_staff'}
# LootRuleSet and NativeElytra exclude these after reading the tier ranges.
RESERVED = {
    'minecraft:elytra', 'ars_nouveau:apprentice_spell_book', 'ars_nouveau:archmage_spell_book', 'ars_nouveau:summon_focus',
    'cataclysm:astrape', 'cataclysm:bulwark_of_the_flame', 'cataclysm:ceraunus',
    'cataclysm:ignitium_elytra_chestplate', 'cataclysm:meat_shredder', 'cataclysm:the_annihilator',
    'cataclysm:the_immolator', 'cataclysm:unbreakable_skull', 'legendary_monsters:anchor_handle',
    'legendary_monsters:buckler_of_annihilation',
}
MINIMUM_TIER = {
    'artifacts:crystal_heart': 4, 'artifacts:vampiric_glove': 5,
    'celestisynth:celestial_spell_book': 6, 'witchery:death_protection_poppet': 6, 'witchery:death_sickle': 6,
}
# The level groups above already limit tiers 1 and 2 to levels below 21 and 31.
FIXED_TIERS = {
    f'{prefix}_{part}': rank
    for rank, prefix, parts in (
        (1, 'minecraft:copper', 'axe boots chestplate helmet hoe leggings pickaxe shovel spear sword'),
        (2, 'minecraft:iron', 'axe boots chestplate helmet leggings pickaxe shovel spear sword'),
        (2, 'epicfight:iron', 'dagger greatsword longsword spear tachi'),
        (2, 'farmersdelight:iron', 'knife'),
        (2, 'simplyswords:iron', 'chakram claymore cutlass glaive greataxe greathammer halberd katana longsword rapier sai scythe spear twinblade warglaive'),
        (2, 'wom:iron', 'greataxe staff'),
    ) for part in parts.split()
}
REQUIRED_ORIGIN = {
    'knavesneeds:twilightforest/': 'twilightforest:twilight_forest',
    'knavesneeds:deeperdarker/': 'deeperdarker:otherside',
}
# BossRewards.token excludes these from new tokens when the pool has other items.
CRAFT_ONLY_BOOKS = {
    'cataclysm_spellbooks:ignis_spell_book', 'cataclysm_spellbooks:abyss_spell_book',
    'cataclysm_spellbooks:codex_of_malice_spell_book',
}
DIMENSION_NAMES = {
    'aether:the_aether': 'Aether',
    'twilightforest:twilight_forest': 'Twilight Forest',
    'minecraft:the_nether': 'Nether',
    'minecraft:the_end': 'End',
    'deeperdarker:otherside': 'Otherside',
}
ITEM_TRANSLATION = re.compile(r'(?:item|block)\.([^.]+)\.(.+)')


def read(path: Path):
    return json.loads(path.read_text())


def catalog(pack: Path, metadata_path: Path, tiers_config: dict, boss_config: dict, dimensions: dict):
    names = read(metadata_path)['names']
    for path in sorted((pack / 'kubejs/assets').glob('*/lang/en_us.json')):
        for key, name in read(path).items():
            match = ITEM_TRANSLATION.fullmatch(key)
            if match and isinstance(name, str):
                namespace, item_path = match.groups()
                names[f'{namespace}:{item_path.replace(".", "/")}'] = name

    def name_of(item):
        return names.get(item) or re.sub(r'[/_]+', ' ', item.split(':', 1)[1]).title()

    item_policy = read(pack / 'kubejs/pack_data/pack_catalog.json')
    excluded = set(item_policy['fullyDisabledItems']) | set(item_policy['infiniteFoods'])
    dedicated = {
        row['item'] for pool in boss_config['pools'] for row in pool['items']
    } | {'mowziesmobs:earthrend_gauntlet'}
    dimension_routes = dimensions['routes'] if dimensions['enabled'] else []
    equipment = []
    for row in tiers_config['weapons']:
        item = row['item']
        if item in excluded or item in dedicated or not row.get('enabled', True) or row['weight'] <= 0:
            continue
        if item in RESERVED or item.startswith('cataclysm_spellbooks:'):
            continue
        low = max(row['min_tier'], MINIMUM_TIER.get(item, 0), FIXED_TIERS.get(item, 0))
        high = min(row['max_tier'], FIXED_TIERS.get(item, 7))
        if low > high:
            continue
        namespace = item.split(':', 1)[0]
        routes = [
            route['dimension'] for route in dimension_routes
            if namespace in route['item_namespaces'] or
            any(item.startswith(prefix) for prefix in route['item_prefixes'])
        ]
        for prefix, dimension in REQUIRED_ORIGIN.items():
            if item.startswith(prefix):
                routes = [dimension]
        category = 'accessory' if item in HELD_RELICS and row['category'] == 'weapon' else row['category']
        equipment.append({
            'id': item, 'name': name_of(item), 'category': category,
            'minTier': low, 'maxTier': high, 'dimensions': routes,
        })

    bosses = []
    for pool in boss_config['pools'] if boss_config['enabled'] else []:
        if not pool.get('enabled', True):
            continue
        items = [
            {'id': row['item'], 'name': name_of(row['item']), 'category': row['category'], 'weight': row['weight']}
            for row in pool['items'] if row['item'] not in excluded and row['weight'] > 0
        ]
        if any(row['id'] not in CRAFT_ONLY_BOOKS for row in items):
            items = [row for row in items if row['id'] not in CRAFT_ONLY_BOOKS]
        if items:
            bosses.append({
                'id': pool['entity'], 'name': pool['name'], 'tier': pool['tier'],
                'additionalIfNoEquipment': pool['additional_if_no_equipment'],
                'chance': pool['chance'], 'items': items,
            })

    return {
        'levelGroups': [
            {'id': f'levels-{low}-{high}', 'min': low, 'max': high,
             'tiers': [{'rank': rank, 'chance': chance} for rank, chance in weights]}
            for low, high, weights in LEVEL_GROUPS
        ],
        'tiers': [{key: tier[key] for key in ('id', 'name', 'rank')} for tier in tiers_config['tiers']],
        'dimensions': [
            {'id': row['dimension'], 'name': DIMENSION_NAMES.get(row['dimension'], name_of(row['dimension'])),
             'includeGlobal': row['include_global_equipment']}
            for row in dimension_routes
        ],
        'equipment': sorted(equipment, key=lambda row: (row['name'].casefold(), row['id'])),
        'bossPools': sorted(bosses, key=lambda row: (row['name'].casefold(), row['id'])),
        'bossRequiresPlayerKill': boss_config['require_player_kill'],
    }
