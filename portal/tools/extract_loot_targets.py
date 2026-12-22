"""Generate loot-targets.json from the released pack ZIP and its TNK Loot JAR.

Run python3 tools/extract_loot_targets.py <pack.zip> <tnkloot.jar> after refreshing
loot-pools.json. The equipment report predates some runtime category corrections,
so use the corrected catalog category when applying the mod's SealWeights rules.
"""
import json
from pathlib import Path
import sys
from zipfile import ZipFile

DATA = Path(__file__).resolve().parents[1] / 'src' / 'data'

# TNK Loot 1.3.0.4, armory/seal/SealWeights.matches. A weapon can also be magical.
MAGIC = set(('irons_spellbooks ars_nouveau ars_elemental ars_additions ars_technica '
             'ars_ocultas ars_technomancy resonant_arcana irons_spellbooks_armory '
             'cataclysm_spellbooks witchery irons_spellbooks_attributes '
             'ars_instrumentum ars_caelum').split())
DUELIST = set(('sword dagger trident axe fist light_greatsword messer florett hookclaws '
               'iron_fist herb_sickle knife earthrend_gauntlet greataxe bokken').split())
COLOSSUS = set(('uchigatana greatsword tachi longsword spear great_hammer colossal_blade '
                'reaper_glaive battlestaff battlestaff_wood halberd saber steel_axe '
                'war_sickle staff hollow_longsword').split())
# LootDistribution.utility restricts the separate accessory draw on ordinary chests.
UTILITY = {'irons_spellbooks:mana_ring', 'irons_spellbooks:silver_ring'} | {
    'artifacts:' + item for item in ('snorkel anglers_hat charm_of_sinking snowshoes umbrella '
                                    'night_vision_goggles lucky_scarf aqua_dashers running_shoes flippers').split()
}


def targets(item, category, styles):
    namespace, path = item.split(':', 1)
    if (namespace in MAGIC or any(word in path for word in ('spellbook', 'spell_book', 'magic_staff'))
            or path.endswith(('_wand', '_scepter', '_grimoire')) or path.startswith('wand_of_')):
        yield 'Arcanist'
    if category not in ('weapon', 'tool'):
        return
    grip = styles.get(item, '').split(':')[-1]
    if grip in DUELIST:
        yield 'Duelist'
    elif grip in COLOSSUS:
        yield 'Colossus'
    elif item.endswith(('_greatsword', '_longsword', '_spear', '_katana', '_uchigatana', '_halberd')):
        yield 'Colossus'
    elif item.endswith(('_sword', '_axe', '_dagger')) or item == 'minecraft:trident':
        yield 'Duelist'


def extract(pack, loot, catalog):
    report = json.loads(pack.read('overrides/config/tnkloot/reports/equipment-audit.json'))
    rows = {r['item']:r for r in report['items'] if r['ordinary_tiers'] and r['registered'] and r['enabled']}
    equipment = {e['id']:e for e in catalog['equipment']}
    if rows.keys() != equipment.keys():
        raise ValueError(f'Check catalog against live pools: {rows.keys() ^ equipment.keys()}')
    styles = json.loads(loot.read('assets/tnkloot/card/weapon-types.json'))
    seals = {name: [] for name in ['Duelist', 'Colossus', 'Arcanist']}
    # LootRuleSet.groupWeight. Empty groups are skipped by LootDistribution.city.
    groups = [
        {'name': name, 'weight': weight, 'items': []} for name, weight in (
            ('Netherite weapons', 15), ('Netherite armor', 15), ('Netherite tools', 5),
            ('End equipment', 50), ('Accessories', 15),
        )
    ]
    for item, e in sorted(equipment.items()):
        r = rows[item]
        if r['ordinary_tiers'] != list(range(e['minTier'], e['maxTier'] + 1)):
            raise ValueError(f'Check ordinary tiers for {item}')
        for name in targets(item, e['category'], styles):
            seals[name].append(item)
        if r['end_city_group'] >= 0 and 5 in r['ordinary_tiers'] and r['dimension'] in ('', 'minecraft:the_end'):
            groups[r['end_city_group']]['items'].append(item)
    return {'seals': seals, 'utility': sorted(UTILITY.intersection(equipment)),
            'endCityChance': report['end_city_chance'],
            'endCity': [g for g in groups if g['items']]}


if __name__ == '__main__':
    with ZipFile(sys.argv[1]) as pack, ZipFile(sys.argv[2]) as loot:
        data = extract(pack, loot, json.loads((DATA / 'loot-pools.json').read_text()))
    (DATA / 'loot-targets.json').write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
