"""Rebuild the TNK 1.2.1 affix reference from the pack, Loot, Apotheosis and Iron's compat archives."""
from collections import Counter
import json, sys, re, zipfile
from pathlib import Path

# Only mods installed in Beyond the Forge 1.2.1 that participate in an affix condition.
MODS=set('irons_apothic apothic_compats curios aether create ars_nouveau twilightforest deeperdarker irons_spellbooks aces_spell_utils cataclysm_spellbooks'.split())
CATEGORIES={
 'apotheosis:melee_weapon':'Melee weapons','apotheosis:bow':'Bows & crossbows','apotheosis:trident':'Tridents',
 'apotheosis:helmet':'Helmets','apotheosis:chestplate':'Chestplates','apotheosis:leggings':'Leggings','apotheosis:boots':'Boots',
 'apotheosis:shield':'Shields','apotheosis:breaker':'Mining tools','apotheosis:shears':'Shears',
 'tnkloot:accessory':'Accessories','irons_apothic:staff':'Magic staves','irons_apothic:spellbook':'Spellbooks',
 'apothic_compats:dart_shooter':'Dart shooters','apothic_compats:potato_cannon':'Potato cannons'}
# These codecs call canApplyTo instead of declaring a category list.
IMPLICIT={'magical':['apotheosis:bow','apotheosis:trident'],'spectral':['apotheosis:bow','apotheosis:trident'],
 'psychic':['apotheosis:shield'],'telepathic':['apotheosis:'+i for i in ['bow','trident','melee_weapon','breaker']],
 'magical_dart':['apothic_compats:dart_shooter'],'magical_potato':['apothic_compats:potato_cannon']}
BOSS={'ember':'ignite enemies','frost':'apply Slowness II','storm':'grant Speed I and mark enemies with Glowing',
      'venom':'apply Poison I','void':'apply Weakness I','earth':'apply Slowness I and grant Resistance I'}
TARGET={'hurt_self':'On taking damage, affects you','hurt_attacker':'On taking damage, affects your attacker',
 'block_self':'On blocking, affects you','block_attacker':'On blocking, affects your attacker',
 'attack_self':'On hit, affects you','attack_target':'On hit, affects your target',
 'arrow_target':'On arrow hit, affects your target','projectile_target':'On projectile hit, affects your target',
 'projectile_self':'On projectile hit, affects you','break_self':'On breaking a block, affects you',
 'spell_damage_target':'On spell damage, affects your target','spell_damage_self':'On spell damage, affects you',
 'spell_heal_target':'On healing, affects your target'}
def title(value):
    return value.split(':')[-1].split('.')[-1].replace('_',' ').title().replace(' Hp ',' HP ')
def slots(rows):
    counts=dict(stat=0,basic_effect=0,ability=0,sockets=[0,0])
    for row in rows:
        kind=row['type'].split(':')[-1]
        if kind=='affix':
            counts[row['affix_type']]+=1
        if kind=='socket':
            counts['sockets']=[row['min'],row['max']]
        if kind=='school_select':
            counts[row['if_true']['affix_type']]+=1
        if kind=='select' and row['if_true']['type']=='apotheosis:socket':
            counts['sockets']=[row['if_true']['min'],row['if_false']['max']]
    return counts

def extract(pack,loot,*deps):
    def config(name):return json.loads(pack.read('overrides/config/tnkloot/'+name+'.json'))
    policy=config('rarities')
    features=config('features')
    duration=f"{features['boss_proc_duration_ticks']/20:g}s"
    cooldown=f"{features['boss_proc_cooldown_ticks']/20:g}s"
    lang=json.loads(loot.read('assets/tnkloot/lang/en_us.json'))
    tiers=[dict(rank=t['rank'],name=t['name'],**policy['tier_affix_bands'][t['rank']]) for t in config('tiers')['tiers']]
    rarities=[]
    for q in policy['qualities']:
        r=q['id']
        rules=json.loads(loot.read('data/tnkloot/rarities/'+r+'.json'))['rules']
        rarities.append(dict(id=r,name=q['name'],color=q['color'],floor=q['roll_floor'],perfect=config('perfect')['one_in'][r],**slots(rules)))
    overrides={}
    for z in deps:
        for path in z.namelist():
            if '/rarity_override/' not in path or not path.endswith('.json'):continue
            rule=json.loads(z.read(path))
            if rule['category'] not in CATEGORIES or 'neoforge:conditions' in rule:continue
            overrides[rule['category']]={k.split(':')[-1]:slots(v) for k,v in rule['overrides'].items()}
    rows=[]
    for path in sorted(loot.namelist()):
        if not path.startswith('data/tnkloot/affixes/') or not path.endswith('.json'):continue
        d=json.loads(loot.read(path))
        if not all(c['modid'] in MODS for c in d.get('neoforge:conditions',[])):continue
        key=path[21:-5]
        definition=d['definition']
        kind=d['type'].split(':')[-1]
        mode=definition['affix_type']
        cats=d.get('categories',d.get('types',IMPLICIT.get(kind,[])))
        group={'stat':'Attributes','basic_effect':'Effects','ability':'Abilities'}[mode]
        note=[]
        if key.startswith('trinkets/'):
            mode,group,cats='curio','Curios',['tnkloot:accessory']
        elif key.startswith('boss/'):
            if not features['boss_signature_affixes']:continue
            mode,group='boss','Boss signature'
            effect=BOSS[key.split('/')[-1]]
            note.append(f'Requires a matching boss drop. Main-hand hits {effect} for {duration}. '
                        f'On armor, taking damage grants Resistance I for {duration}. '
                        f'All boss signatures share a cooldown of {cooldown}.')
        elif definition['weights'].get('pinnacle',definition['weights'])['weight']<=0:continue
        elif key.startswith('rolls/'):group=title(key.split('/')[1])
        elif key.startswith('technique/'):group='Technique'
        elif key.startswith('compat/irons_apothic/'):group='Spellcasting'
        # Identified Curios use their dedicated pool instead of the generic Curio affixes.
        cats=[c for c in CATEGORIES if c in cats]
        if not cats:continue
        levels={k.removeprefix('tnkloot:'):v for k,v in d.get('values',dict.fromkeys(d.get('rarities',[]))).items()}
        levels={r['id']:levels[r['id']] for r in rarities if r['id'] in levels and
                 (mode in ('curio','boss') or any(overrides.get(c,{}).get(r['id'],r)[mode] for c in cats))}
        if not levels:continue
        prefix='affix.tnkloot:'+key
        label={'magical':'Magic arrow damage','magical_dart':'Magic dart damage','magical_potato':'Magic potato damage',
               'spectral':'Second spectral arrow','radial':'Mining area','festive':'Extra loot','executing':'Execution threshold',
               'psychic':'Projectile damage returned','telepathic':'Drops teleport to you','imbued_spell_trigger':'Cast imbued spell'}.get(kind)
        attr=d.get('attribute')
        school=title(d.get('school',''))
        if attr:
            label=title(attr).replace('Prot ','Protection ')
        if kind=='mana_cost':label=(school+' mana cost').strip().capitalize()
        if kind=='spell_level':label=(school+' spell level').strip().capitalize()
        if kind=='damage_reduction':label=title(d['damage_type'])+' resistance'
        if 'mob_effect' in d:label=title(d['mob_effect'])
        if 'spell' in d:label='Cast '+title(d['spell'])
        if 'enchantment' in d:label=title(d['enchantment'])
        if not label:raise ValueError((key,kind))
        if 'school' in d:note.append('Requires '+school+' affinity.')
        if d.get('schools')==[]:note.append('Requires generic spell power or schoolless magic gear.')
        if kind=='imbued_spell_trigger':
            if 'apotheosis:shield' in cats:
                note.append('Requires an imbued spell to activate. Any shield can roll this affix.')
            else:
                note.append('Requires gear that can be imbued or hold spells. Imbue a spell to activate it.')
        if kind in ('magical','magical_dart','magical_potato'):note.append('Deals magic damage that bypasses armor.')
        if d.get('trigger'):
            note.append('On '+d['trigger'].replace('_',' ').lower()+(' · self' if d.get('target','').lower()=='self' else '')+'.')
        elif d.get('target'):
            note.append(TARGET.get(d['target'].lower(),title(d['target']))+'.')
        if d.get('stack_on_reapply') and d.get('stacking_limit'):note.append('Stacks up to '+str(d['stacking_limit'])+' times.')
        row=dict(id=key,name=lang[prefix],suffix=lang[prefix+'.suffix'],label=label,group=group,type=mode,kind=kind,
                 categories=cats,rarities=list(levels),values=levels,note=' '.join(note),
                 excludes=[k.removeprefix('tnkloot:') for k in definition.get('exclusive_set',[])])
        if 'school' in d:row['school']=school
        if d.get('schools')==[]:row['school']='Generic'
        if attr:row.update(attribute=attr,operation=d['operation'].lower())
        rows.append(row)
    byid={a['id']:a for a in rows}
    for a in rows:
        a['excludes']=[k for k in a['excludes'] if k in byid and k!=a['id']]
        for other in a['excludes']:
            if a['id'] not in byid[other]['excludes']:byid[other]['excludes'].append(a['id'])
    return dict(categories=CATEGORIES,tiers=tiers,rarities=rarities,overrides=overrides,affixes=rows)

if __name__=='__main__':
    if len(sys.argv)!=5:sys.exit('Supply the TNK3 pack ZIP, TNK Loot JAR, Apotheosis JAR and Apotheosis x Iron’s Spellbooks JAR')
    result=extract(*(zipfile.ZipFile(p) for p in sys.argv[1:]))
    dest=Path(__file__).resolve().parents[1]/'src/data/gear-rolls.json'
    dest.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    print(Counter(a['type'] for a in result['affixes']))
