#!/usr/bin/env python3
"""Extract public mechanics from canonical configs and verified native registries."""
from __future__ import annotations
import json,math,re
from pathlib import Path
from extract_loot_pools import catalog as loot_pool_catalog

PORTAL=Path(__file__).resolve().parents[1]
REPO=PORTAL.parent
CONFIG=REPO/'TK3/config'
REFERENCE=REPO/'TK3/reference/progression'
def read(path):return json.loads(path.read_text())
def number(value):return f'{value:g}' if isinstance(value,(int,float)) else str(value)
def label(identifier):return identifier.split(':',1)[-1].replace('_',' ').replace('/',' / ').title()
def section(title,body,rows=None,anchor=None):
    result={'title':title,'body':body}
    if rows is not None:result['rows']=rows
    if anchor:result['id']=anchor
    return result

progression=read(CONFIG/'tnkprogression.json')
balance=read(CONFIG/'tnk-balance.json')
point_limit=read(CONFIG/'puffish_skills/categories/character/category.json')['spent_points_limit']
xp=read(REFERENCE/'direct_xp_defaults.json')
if (CONFIG/'tnk-xp.json').exists():xp.update(read(CONFIG/'tnk-xp.json'))
origin_rows=read(REFERENCE/'origins.json')
catalog=read(CONFIG/'tnk-titles.json')
title_perks=read(CONFIG/'tnk-title-perks.json')
loot_config=read(CONFIG/'tnkloot/tiers.json')
rarities=read(CONFIG/'tnkloot/rarities.json')
loot_xp=read(CONFIG/'tnkloot/experience.json')
features=read(CONFIG/'tnkloot/features.json')
machine=read(CONFIG/'tnkloot/mechanical-identifier.json')
drop=read(CONFIG/'tnkloot/tnk-beta.json')
boss_rewards=read(CONFIG/'tnkloot/boss-rewards.json')
dimensions=read(CONFIG/'tnkloot/dimensions.json')

origins=[]
for origin in origin_rows:
    entry={key:origin[key] for key in ['id','name','description','tier']}
    entry['icon']='images/origins/'+Path(origin['iconResource']).name
    entry['perks']=[{'name':f'Perk {index+1}','description':perk} for index,perk in enumerate(origin['perks'])]
    entry['bonuses']=origin['bonuses']
    origins.append(entry)

# TNK Progression 1.1.16, ProgressionMath. The last step repeats the total cost to reach 104.
campaign_max=100
maximum=105
prestige_steps=[1_000_000,1_200_000,1_400_000,1_600_000]
def points(level):
    base=min(level,campaign_max)
    return base+(3*base)//4+5*(level-base)

costs=[0]+[max(1,min(9223372036854775807,int(balance['levelBase']+balance['levelFactor']*level**balance['levelExponent'])))
           for level in range(1,campaign_max)]+prestige_steps
costs.append(sum(costs))
level_variable='L'if balance['levelExponent']==1 else 'L^'+number(balance['levelExponent'])
level_formula=(number(balance['levelBase'])+' + 'if balance['levelBase']else '')+number(balance['levelFactor'])+' × '+level_variable
level_rows=[{'Level':level,'Total character XP':f'{sum(costs[:level]):,}',
             'XP to next level':f'{costs[level]:,}'if level<maximum else 'Maximum level','Earned skill points':points(level)}
            for level in [1,10,25,50,75,*range(campaign_max,maximum+1)]]
quality_names=[q['name']for q in rarities['qualities']]
ceilings=[{'Character ceiling':ceiling,'Highest ordinary rarity':quality_names[min(5,progression['rarityCaps'][i])]} for i,ceiling in enumerate(progression['ceilings'])]
combat_rows=[{'Enemy category':'Ordinary hostile','Multiplier':'×1'},
             {'Enemy category':'Passive creature','Multiplier':'×'+number(xp['passiveMultiplier'])},
             {'Enemy category':'Tough enemy: at least 60 maximum health','Multiplier':'×'+number(xp['toughMultiplier'])},
             {'Enemy category':'Configured miniboss','Multiplier':'×'+number(xp['minibossMultiplier'])},
             {'Enemy category':'Configured boss','Multiplier':'×'+number(xp['bossMultiplier'])}]
combat_rows.extend({'Enemy category':label(mob),'Multiplier':'×'+number(multiplier)}
                   for mob,multiplier in sorted(xp['mobMultipliers'].items()))
mining_rows=[{'Natural block':label(k),'Base character XP':number(v)}for k,v in sorted(xp['miningBlocks'].items())]
ore_rows=[{'Ore family':label(k),'Base character XP':number(v)}for k,v in sorted(xp['miningTags'].items())if k.startswith('c:ores/')]
ore_rows.append({'Ore family':'Other tagged ores','Base character XP':number(xp['miningTags']['c:ores'])})
farming_rows=[{'Action':'Mature crop harvested by hand','Base character XP':number(xp['crop'])},
              {'Action':'Mature nether wart or cocoa','Base character XP':number(xp['specialCrop'])},
              {'Action':'Naturally grown pumpkin or melon','Base character XP':number(xp['fruit'])},
              {'Action':'Ripe berries','Base character XP':number(xp['berries'])},
              {'Action':'Manually supplied food finished cooking','Base character XP':number(xp['cookedFood'])}]
fish_rows=[{'Catch':'Vanilla rod catch','Base character XP':number(xp['vanillaFishing'])}]+[
    {'Catch':'Starcatcher '+name.title(),'Base character XP':number(xp['starcatcher'][name])}
    for name in ['common','uncommon','rare','epic','legendary','golden']]
explore_rows=[{'Discovery':'New chunk visited through ordinary travel','Base character XP':number(xp['chunk'])},
              {'Discovery':'New biome','Base character XP':number(xp['biome'])},
              {'Discovery':'New structure','Base character XP':number(xp['structure'])},
              {'Discovery':'New dimension','Base character XP':number(xp['dimension'])}]

origin_guide={
    'title':'Origins and Ascension',
    'summary':'Choose a background for a small personal advantage, then unlock an advanced calling with the Sigil of Ascension.',
    'sections':[
      section('Choose your background',[
        'Open Character, preview one of the 20 starting origins and confirm your choice. Previewing a card does not commit it.',
        'Your origin remains a personal choice, independent of your title slots and skill allocation. Its named perks apply only in their stated situations.'
      ]),
      section('Ascend to a new calling',[
        'Use a Sigil of Ascension to unlock 15 ascended origins and reopen your origin choice. You may choose an advanced origin or a starting background.',
        'The sigil is consumed. Levels, skill points, titles and activity progress are retained. A later change requires another sigil.',
        'The sigil is a Creative Core project made through a 5×5 mechanical crafting recipe using a Creation Machine, Arcane and Eclipse Mechanisms, nether stars, legendary ink, source gems and echo shards.'
      ]),
      section('How perks apply',[
        'Mining and log bonuses require natural resources. Crop perks, potion perks, living mounts and ranged-weapon perks follow the specific actions stated on the origin card.',
        'Block interaction reach is separate from attack reach. Stonemason and Grand Architect require a building block; Millwright and Artificer require a supported wrench.',
        'Millwright and Artificer increase character XP from command-awarded campaign rewards. They do not create automatic engineering XP.',
        'Mana origins use the shared Iron’s Spells mana attributes. Enchanting and anvil refunds return vanilla XP points actually spent while preserving the normal level requirements.',
        'Origins saved on an existing character retain their stored perks. Increasing maximum health does not immediately heal the character.'
      ])
    ]
}

leveling={
 'title':'Character progression',
 'summary':'Earn character XP through exploration, combat and practical work. Spend the skill points you earn to shape a build.',
 'maximumLevel':maximum,
 'campaignMaximumLevel':campaign_max,
 'skillPointFormula':'level + floor(3 × level / 4) through level 100, then 5 per prestige level',
 'levelCost':{'base':balance['levelBase'],'factor':balance['levelFactor'],'exponent':balance['levelExponent'],'prestigeSteps':prestige_steps},
 'sections':[
   section('Two kinds of experience',[
     'Character XP fills the Character level bar. Vanilla XP fills Minecraft’s green bar and pays for enchanting, repairs and equipment identification.',
     'Combat, natural mining, mature harvests, cooking, fishing and exploration award character XP directly. Campaign rewards contribute to the same bar. Crafting and engineering do not award automatic character XP.',
     'Gameplay rewards require a living Survival or Adventure player. Machine mining, automated harvesting and artificial reward loops do not earn the corresponding activity XP.'
   ]),
   section('Levels and skill points',[
     f'Each campaign level costs {level_formula} character XP, where L is your current level. Level 100 takes {sum(costs[:100]):,} total character XP.',
     'Up to level 100, your skill-point total is your level plus three-quarters of that level rounded down. That gives you 175 points at level 100, with five more per prestige level.',
     'Resetting your character skill tree costs 30 vanilla XP levels. You can spend the refunded skill points again.'
   ],level_rows),
   section('Prestige levels 101–105',[
     'Prestige unlocks automatically when you reach level 100. You can see your prestige XP and level on the Character screen or HUD.',
     f'Level 104 → 105 costs {costs[104]:,} XP, the same as all prior levels combined. Level 105 takes {sum(costs):,} total character XP.',
     f'At level 105 you have {points(105)} earned skill points. You can spend up to {point_limit} points in the character skill tree.',
     'Level 105 also grants the Eternal Sovereign title and permanent bonuses to mining speed, maximum mana and damage reduction.'
   ],anchor='prestige'),
   section('Campaign ceilings',[
     f'Characters begin with a level ceiling of {progression["ceilings"][0]}. The Story raises your cap after each chapter. At 100, prestige opens the path to 105.',
     'At a ceiling below level 100, XP pauses until you unlock the next bracket. Campaign unlocks can be shared with your team. XP, origins, titles and skill spending remain personal.',
     'Mark completed chapters in The Story to unlock the next cap. Exploration dimensions and the Wither remain accessible.'
   ],ceilings),
   section('Combat rewards',[
     f'Base combat character XP is ({number(xp["combatBase"])} + {number(xp["combatPerLevel"])} × enemy level), multiplied by enemy category and your share of the damage.',
     f'Be alive, within {number(progression["contributionRange"])} blocks and in the same dimension when the enemy dies. Your damage contribution expires after {progression["contributionTicks"]/20:g} seconds. Supported owned summons can contribute.',
     'Use one multiplier per enemy. Named enemies take precedence, followed by minibosses, bosses, tough enemies and finally ordinary hostiles or passive creatures.',
     'Environmental and machine damage cannot turn a token hit into a full reward. Pets, owned enemies, spawn eggs, commands and split offspring give no combat XP. Legitimate dungeon, spawner and triggered bosses qualify.'
   ],combat_rows),
   section('Natural mining',[
     'Mine a natural block yourself and produce a block drop. The reward is per block, independent of Fortune yield and character level.',
     'Placed, piston-moved, fluid-generated and already-mined positions give no mining XP. The provenance record persists through restarts.',
     'An explicit block value takes priority. Otherwise the highest matching ore or natural-stone family reward applies.'
   ],mining_rows),
   section('Ore-family rewards','Modded ores use the same resource-family rewards.',ore_rows),
   section('Farming and cooking',[
     f'Each harvested crop position has a shared {progression["harvestCooldownTicks"]/20:g}-second reward cooldown. Breaking mature crops and supported right-click harvesting count; immature crops and placed fruit do not.',
     'For cooking, insert raw ingredients manually into a furnace, smoker or campfire. Remain online, in the same dimension and within 64 blocks when the food finishes.',
     'Hopper or pipe ingredients, taking previously stored output, crafting food and non-food smelting do not award cooking XP.'
   ],farming_rows),
   section('Fishing','Fish with a rod in open water. Starcatcher catches use the reward for their catch rarity; vanilla fishing XP orbs remain a separate reward.',fish_rows),
   section('Exploration','Discoveries are recorded per character. Repeated visits do not repeatedly award discovery XP, and teleporting across chunks is not treated as ordinary chunk exploration.',explore_rows),
   section('Enemy levels and scaling',[
     f'Ordinary eligible enemies use the nearest eligible player’s campaign level with a random offset from −{progression["mobLevelVariance"]} to +{progression["mobLevelVariance"]}, bounded to levels 1–100.',
     'Bosses use their encounter minimum or the nearest eligible player’s campaign level +10, whichever is higher, up to level 110. Minibosses use the same comparison but stop at 100. Apotheosis invaders use campaign level +5, capped at 100.',
     f'Outside separately controlled arena encounters, maximum health scales by 1 + {number(progression["healthPerLevel"])} × (enemy level − 1). Melee attack damage scales by 1 + {number(progression["damagePerLevel"])} × (enemy level − 1).',
     'Assigned enemy levels persist. Reloading does not stack the modifiers, restore damage already taken or make ordinary enemies permanent.'
   ]),
   section('Spiral Abyss encounters','The six floors use fixed encounter baselines, separate from ordinary nearby-player scaling. Bosses use the floor baseline +10 or their encounter minimum, whichever is higher, up to 110.',
     [{'Floor':i+1,'Enemy baseline':level,'Boss baseline':min(110,level+10)}for i,level in enumerate(progression['abyss']['floorLevels'])]),
 ]
}

title_rows=[]
title_catalog=[]
for title in catalog['titles']:
    perks=[] if title['id'] in {'tnk:owner','tnk:admin','tnk:eternal_sovereign'}else title_perks['titles'].get(title['id'],[])
    permanent=title['id']=='tnk:eternal_sovereign'
    requirements=[]
    if title.get('minSpentPoints',0):requirements.append(f'Spend {title["minSpentPoints"]} skill points')
    if title.get('requiredSkills'):requirements.extend(label(x)for x in title['requiredSkills'])
    unlock=title['description'].replace('Quest reward: ','').replace('Automatic: ','')
    unlock=unlock[:1].upper()+unlock[1:]
    # Story quest 2BF5BFA078F7FB42 grants Monarch after Chapter X.
    if title['id']=='tnk:monarch':
        unlock='Complete Beyond the Forge after Chapter X.'
    if permanent:
        unlock='Reach character level 105.'
        # PrestigeRewards grants these independently of the cosmetic title.
        perks=[{'description':description} for description in (
            '+20% mining speed','20% less damage from eligible sources','+20% maximum mana in Iron’s Spells or Ars Nouveau')]
    bonus=('Permanent · ' if permanent else '')+' · '.join(p['description']for p in perks)or 'Cosmetic only'
    title_rows.append({'Title':title['label'],'How to earn it':unlock,'Passive bonuses':bonus})
    title_catalog.append({'id':title['id'],'name':title['label'],'description':unlock,'requirements':requirements,'colour':'#'+title['colour'],'perks':perks})
    if permanent:title_catalog[-1]['permanent']=True
titles={
 'title':'Titles',
 'summary':'Collect recognition for your journey, then choose your displayed title and active title bonuses independently.',
 'catalog':title_catalog,
 'sections':[
   section('Two independent slots',[
     'The cosmetic slot chooses the title shown beside your character. Equip an unlocked title in the passive slot to use its gameplay bonuses, including bonuses earned from questlines, bosses and Completionist.',
     'Only one passive chosen in the title menu applies at a time. Permanent milestone benefits such as Eternal Sovereign apply alongside it.',
     f'Changing the active passive has a {title_perks["swapCooldownSeconds"]}-second cooldown. You can leave the passive slot empty. Maximum-health changes do not heal you.'
   ]),
   section('How titles unlock',[
     'Skill titles unlock automatically when their spent-point or exact skill-node requirements are met. Character level alone is not a substitute for those requirements.',
     'Campaign and encounter titles come from their designated quest rewards. Complete the quest and receive its title reward.',
     'Founder is awarded by pack staff for beta participation. Owner and Admin are staff-assigned cosmetic titles and grant neither gameplay bonuses nor permissions.',
     'Previously earned retired titles remain available to their owners with their saved artwork and passive choices.'
   ]),
   section('Eternal Sovereign',[
     'Reach level 105 to unlock Eternal Sovereign and its amber-to-purple badge. You keep your bonuses with any cosmetic or passive title selected.',
     'You permanently gain 20% mining speed and 20% maximum mana in Iron’s Spells or Ars Nouveau. You also take 20% less damage unless the source bypasses effects, resistance or invulnerability.'
   ],anchor='eternal-sovereign'),
   section('Title catalogue',f'There are {len(title_rows)} titles in the active collection.',title_rows)
 ]
}

tiers=loot_config['tiers']
base_costs=loot_config['identification_costs']['per_tier']
tier_rows=[]
for tier in tiers:
    band=rarities['tier_affix_bands'][tier['rank']]
    tier_rows.append({'Tier':tier['rank'],'Name':tier['name'],'Base identification XP':base_costs.get(str(tier['rank']),loot_config['identification_costs']['default']),
                      'Affix roll band':f'{number(band["min"]*100)}–{number(band["max"]*100)}%'})
# TNK Loot 1.3.0.4 uses RarityOdds and tnk-beta.json for sealed drops.
def percentage(value):
    return number(100*value)+'%'

def rarity_odds(weights):
    total=sum(weights)
    if len(weights)!=len(quality_names) or total<=0:
        raise ValueError(f'Invalid rarity weights {weights}')
    return {name:percentage(weight/total) for name,weight in zip(quality_names,weights)}

def ordinary_odds(level):
    # Show the first campaign ceiling that permits this character level.
    ceiling_index=next(i for i,cap in enumerate(progression['ceilings']) if cap>=min(level,campaign_max))
    level_limit=2 if level<=10 else 3 if level<=30 else 4 if level<=50 else 5
    cap=min(level_limit,progression['rarityCaps'][ceiling_index])
    weights=[w if i<=cap else 0 for i,w in enumerate(drop['rarityByLevel'][(level-1)//10])]
    if not any(weights):
        weights[cap]=1
    return rarity_odds(weights)

ordinary_rows=[{'Character level':f'{level}–{min(level+9,maximum)}',**ordinary_odds(level)}
               for level in range(1,maximum+1,10)]
special_rows=[{'Source':source,**rarity_odds(drop[key])} for source,key in (
    ('End City','endCityWeights'),('Miniboss','minibossWeights'),
    ('Standard boss','bossWeights'),('Tier 7 boss pool','endgameBossWeights'))]
boss_odds=rarity_odds(drop['bossWeights'])
rarity_rows=[{'Rarity':q['name'],'Ordinary roll':ordinary_rows[-1][q['name']],
              'Boss roll':boss_odds[q['name']],'Identification multiplier':'×'+number(q['cost_multiplier']),
              'Salvage base':features['salvage_values'][i]}for i,q in enumerate(rarities['qualities'])]

# LootDistribution.chest uses one ticket per chest. Utility is the next interval.
equipment_chance=drop['chestEquipmentChance']
utility_factor=features['dungeon_accessory_chance']/0.12 if features['dungeon_accessories'] else 0
chest_rows=[]
for source,scale,utility in [('Ordinary chest',1,0.05),('Vanilla village',2,0.02),('Vanilla simple dungeon',6,0.05)]:
    chance=min(1,equipment_chance*scale)
    chest_rows.append({'Chest':source,'Equipment':percentage(chance),
                       'Utility accessory':percentage(min(1-chance,utility_factor*utility))})
chest_rows.append({'Chest':'End City treasure','Equipment':percentage(drop['endCityChance']),'Utility accessory':'0%'})

def identification_price(base,quality):
    # RarityPolicy.cost rounds first, then ExperienceCosts.scale rounds the XP bill.
    return math.ceil(math.ceil(base*quality['cost_multiplier'])*loot_xp['identification_xp_multiplier'])

cost_matrix=[]
for t in tiers:
    b=base_costs.get(str(t['rank']),loot_config['identification_costs']['default'])
    cost_matrix.append({'Tier':f'{t["rank"]} · {t["name"]}',**{q['name']:identification_price(b,q) for q in rarities['qualities']}})
pool_catalog=loot_pool_catalog(REPO/'TK3',PORTAL/'scripts/registry_metadata.json',loot_config,boss_rewards,dimensions)
tier_names={tier['rank']:tier['name'] for tier in tiers}
loot_band_rows=[
 {'Effective source level':f'{group["min"]}–{group["max"]}',
  'Tier roll':' · '.join(f'{roll["chance"]}% {tier_names[roll["rank"]]}' for roll in group['tiers'])}
 for group in pool_catalog['levelGroups']
]
fluid_rows=[{'XP fluid':label(k),'Fluid ID':k,'mB per vanilla XP point':number(v)}for k,v in machine['millibucketsPerXp'].items()]
boss_rows=[{'Encounter':p['name'],'Loot tier':p['tier'],'Pool entries':len(p['items']),
            'Rarity odds':'Miniboss' if p['id'] in progression['minibosses'] else 'Tier 7 boss pool' if p['tier']>=7 else 'Standard boss'}
           for p in pool_catalog['bossPools']]
equipment_count=len(pool_catalog['equipment'])
salvage_cost=loot_xp['salvage_xp_base']
salvage_fee=f'Salvaging costs {salvage_cost} vanilla XP point{"s" if salvage_cost!=1 else ""} per item.'
if loot_xp['salvage_xp_per_tier'] or loot_xp['salvage_xp_per_rarity']:
    salvage_fee=f'Salvaging costs {salvage_cost} + {loot_xp["salvage_xp_per_tier"]} × loot tier + {loot_xp["salvage_xp_per_rarity"]} × rarity index vanilla XP points per item. Common has index 0 and Mythic index 5.'
if not loot_xp['salvage_costs_xp']:
    salvage_fee='Salvaging is free.'
dimension_rows=[{'Dimension':label(d['dimension']),'Local equipment families':', '.join(label(ns)for ns in d['item_namespaces']),
                 'Global equipment':'Included'if d['include_global_equipment']else 'Local pool only'}for d in dimensions['routes']]
loot={
 'title':'Unidentified Loot',
 'summary':'Choose a Hunting Seal, check which items can drop and compare rarity odds. Use the Identifier to reveal up to seven pieces of equipment at once.',
 'equipmentEntries':equipment_count,
 'tiers':tiers,
 'rarities':[{k:v for k,v in q.items() if k not in ('weight','boss_weight')} for q in rarities['qualities']],
 'sections':[
   section('The appraisal loop',[
     'Find unidentified equipment in exploration loot or from eligible enemies. Its token carries the equipment category, loot tier, source and sealed roll information.',
     'Inspect the possible results at an Identifier. Use the seven-slot tray to identify a batch or pipe XP fluid into a Mechanical Identifier.',
     'Identification at the manual station spends vanilla XP points after applying any available salvage credit.',
     'Keep a useful find, trade it, or salvage unwanted identified gear. Discoveries fill your personal collection and pool previews help you plan future expeditions.'
   ]),
   section('Equipment discovery',[
     f'Eligible ordinary hostile kills have a {percentage(drop["equipmentDropChance"])} equipment roll.',
     f'A Drygmy Henge has one {percentage(drop["equipmentDropChance"] * 0.25)} chance per completed cycle with an eligible hostile mob in a Containment Jar. Tier and rarity use the chosen mob’s captured level, up to 100. Extra jars expand the selection without raising the chance. Bosses and minibosses are excluded.',
     'Each eligible chest makes one draw. It can select equipment, a utility accessory or neither. An empty pool gives no item. Vanilla End City treasure uses a dedicated pool for players in the End.'
   ],chest_rows),
   section('Tier, rarity and fighting style',[
     'Tier determines which equipment is available and the range of its bonuses. Rarity determines the available affix slots. Quality measures where the scored bonuses landed within their ranges.',
     f'The ordinary pools list {equipment_count:,} entries across tiers 0 to 7. Common through Mythic are six separate rarity grades.',
     'Tier bounds the relative affix roll band. The band is a quality range for attribute rolls, not a direct percentage increase to attack damage.'
   ],tier_rows),
   section('Ordinary loot follows encounter level',[
     'Ordinary tier rolls use the enemy’s level for kills and your level for chests. The effective level cannot exceed your campaign ceiling or 100.',
     'A chest generated without a recipient uses the Common starter roll of 75% tier 0 and 25% tier 1. Waiting to identify a sealed token keeps its original roll.'
   ],loot_band_rows),
   section('Rarity rolls',[
     'Compare ordinary drops at levels 101–105 with standard boss drops. The following tables cover every character bracket and special pool.'
   ],rarity_rows),
   section('Ordinary rarity by level',[
     'Your character level when you receive the drop determines its rarity odds. The campaign ceiling also limits eligible rarities. Prestige improves ordinary odds even though the tier roll stops scaling at 100.',
     'These percentages apply after an eligible drop has been selected.'
   ],ordinary_rows),
   section('Special rarity rolls',[
     'These sources use their own odds independently of ordinary rarity ceilings. A dedicated miniboss pool always uses miniboss odds. Other dedicated boss pools use tier 7 odds at tier 7 and standard boss odds below that.'
   ],special_rows),
   section('Rarity ceilings','Both character level and your Story ceiling restrict ordinary rarity. For example, a ceiling of 60 permits Mythic drops, but your character must also reach level 51.',ceilings),
   section('Identification prices',[
     'For affix-capable equipment and native jewellery, identification cost is the loot-tier base price multiplied by the rarity multiplier, rounded up to a whole vanilla XP point. Other compatibility items retain their base price.',
     'At the manual station, stored salvage credit reduces the bill before vanilla XP is charged. The table shows the full price before credit.',
     f'A Rare Veteran item costs {cost_matrix[4]["Rare"]} vanilla XP points before credit.'
   ],cost_matrix),
   section('Mechanical Identifier',[
     f'The Mechanical Identifier automates appraisal with an internal {machine["tankCapacity"]:,} mB tank and {machine["processingTicks"]} ticks of processing per item ({machine["processingTicks"]/20:g} seconds at 20 ticks per second).',
     'Insert one unidentified token per input slot, supply a supported XP fluid and leave room for identified output. Seven input slots are available.',
     'Multiply the full identification XP cost by the fluid’s mB-per-XP ratio and round up. The mechanical route pays the full cost in fluid.',
     'The machine waits when fluid is insufficient or output is blocked. It consumes the token and fluid when the prepared result completes. Rotational power is not a processing requirement.'
   ],fluid_rows),
   section('Salvaging',[
     salvage_fee,
     f'Base credit equals the rarity’s salvage base × (loot tier + 1). Credit is capped at {number(features["max_salvage_refund_fraction"]*100)}% of the identification price, rounded down. The cap is at least one credit for eligible gear with a positive identification price.',
     f'You receive the lower of the base credit and cap. Review your selected gear and the vanilla XP fee before confirming. Your character can store up to {features["max_salvage_credit"]:,} credit toward future manual identification.'
   ]),
   section('Boss equipment and signature effects',[
     f'{len(boss_rows)} encounters have dedicated equipment pools. A player must deal the final blow or have hit the boss recently for its equipment pool to apply.',
     'Pool entries are weighted choices, not a guarantee that every listed item drops together. Some encounters add equipment when no matching equipment would otherwise be awarded.',
     f'Boss signature affixes are enabled. Their shared effect cooldown is {features["boss_proc_cooldown_ticks"]/20:g} seconds and their configured effect duration is {features["boss_proc_duration_ticks"]/20:g} seconds.'
   ],boss_rows),
   section('Sealed dungeon rewards',[
     'Authored dungeon rewards retain their selected equipment, source level, loot tier, rarity and guaranteed bonuses through delivery and identification.',
     'Receiving a sealed reward on a lower-level character does not downgrade or reroll it. A boss’s encounter level and its reward chest’s authored source level remain separate.',
     'The same saved result is used when the token is revealed manually or through the Mechanical Identifier.'
   ]),
   section('Regional equipment pools',[
     'Aether, Twilight Forest, Nether, End and Otherside exploration can draw from their local equipment families alongside global gear.',
     'Regional equipment uses the ordinary discovery rules. The item’s origin dimension helps choose which local families can appear.'
   ],dimension_rows),
   section('Affixes and collections',[
     'Hold Shift to compare a piece with your equipped gear. Check each affix’s percentage to see how close it came to its best roll. An item earns Perfect when all its scored rolls reach their maximum.',
     'The Loot Journal records discoveries. Unseen items can appear as silhouettes. A Relic’s research prompt and progress appear on its gear card.'
   ])
 ]
}

result={'leveling':leveling,'originGuide':origin_guide,'origins':origins,'titles':titles,'loot':loot}
destination=PORTAL/'src/data/mechanics.json';destination.parent.mkdir(parents=True,exist_ok=True)
destination.write_text(json.dumps(result,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
(destination.parent/'loot-pools.json').write_text(json.dumps(pool_catalog,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
print(json.dumps({'mechanics':str(destination.relative_to(REPO)),'origins':len(origins),'titles':len(title_catalog),
                  'loot_entries':equipment_count,'loot_tiers':len(tiers),'boss_pools':len(boss_rows)}))
