"""Refresh the Arcana reference from an exported TNK ZIP and its matching mod JAR."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile

TOOLTIPS = Path(__file__).resolve().parents[1] / 'src/data/tooltips.json'
LABELS = {
    'minecraft:rabbit_foot': 'Rabbit’s Foot',
    'minecraft:dragon_breath': 'Dragon’s Breath',
    'minecraft:music_disc_5': 'Music Disc (5)',
}


def music_details(jar, spell):
    recipe = json.loads(jar.read(f"data/resonant_arcana/recipe/scrolls/{spell['bookId']}.json"))
    scroll = recipe['result']['components']['irons_spellbooks:spell_container']['data'][0]
    if (recipe['type'] != 'minecraft:crafting_shapeless' or scroll['level'] != 1
            or scroll['id'] != 'resonant_arcana:' + spell['bookId']):
        raise ValueError(f"Check the scroll recipe for {spell['title']}")
    items = [i['item'] for i in recipe['ingredients']]
    return {
        'role': spell['role'], 'lead': spell['sequence'].split(' • ')[1],
        'mana': spell['mana'], 'windup': spell['castTicks'] / 20,
        'duration': spell['duration'] / 20, 'cooldown': spell['cooldown'] / 20,
        'ingredients': [LABELS.get(item, item.split(':')[1].replace('_', ' ').title()) for item in items],
    }


def arcana_entries(pack, jar):
    path = 'assets/resonant_arcana/lang/en_us.json'
    names = json.loads(jar.read(path))
    guides = json.loads(pack.read('overrides/kubejs/' + path))
    catalogue = json.loads(jar.read('assets/resonant_arcana/catalogue.json'))
    schools = {key: school['title'] for school in catalogue['schools'] for key in school['spells']}
    for key, spell in catalogue['spells'].items():
        name_key = 'spell.resonant_arcana.' + spell['bookId']
        yield {
            'kind': 'spell', 'id': 'resonant_arcana:' + spell['bookId'],
            'name': names[name_key], 'source': 'Resonant Arcana',
            'description': guides[name_key + '.guide'].replace('%%', '%'),
            'school': schools[key], 'tier': spell['tier'].title(),
            **({'music': music_details(jar, spell)} if schools[key] == 'Music' else {}),
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pack', type=Path)
    parser.add_argument('arcana', type=Path)
    args = parser.parse_args()
    with ZipFile(args.pack) as pack, ZipFile(args.arcana) as jar:
        records = list(arcana_entries(pack, jar))
    others = [entry for entry in json.loads(TOOLTIPS.read_text(encoding='utf-8'))
              if not (entry['kind'] == 'spell' and entry['id'].startswith('resonant_arcana:'))]
    entries = sorted(others + records, key=lambda x: (x['kind'], x['name'].lower()))
    rows = (json.dumps(entry, ensure_ascii=False) for entry in entries)
    TOOLTIPS.write_text('[\n  ' + ',\n  '.join(rows) + '\n]\n', encoding='utf-8')


if __name__ == '__main__':
    main()
