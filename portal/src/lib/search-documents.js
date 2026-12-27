import { pairFor, precision, synergies, parts } from '../scripts/gear-synergies.mjs';
import { affixes, categories, types as affixTypes } from '../scripts/gear-rolls.mjs';

const clean = value => Array.isArray(value) ? value.map(clean).join(' ') : value && typeof value === 'object' ? Object.values(value).map(clean).join(' ') : String(value ?? '').replace(/<[^>]+>/g,' ').replace(/§./g,'');
const words = value => String(value || '').split(':').pop().replace(/[_/]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const guideEntries = [
  ['questbook','Open the quest book','Inventory icon, FTB Quests shortcut, The Story, A New Beginning and Chapter I.'],
  ['first-steps','Chop wood and set up camp','Logs, planks, tools, shelter, food and your first Create casing.'],
  ['factory','Gather andesite and clay','Where to mine Andesite and Clay, Andesite Alloy recipe, mechanisms, workshop and JEI.'],
  ['appraisal','Build your first Identifier','Identification table recipe, unidentified dungeon gear, vanilla XP, appraisal and salvage.'],
  ['skills','Read levels and spend skill points','Character XP, enemy levels, origins, skill points and the skill tree.']
];
const articleEntries = [
  ['guides/walking-machines/','Build a walking machine','Let It Walk, Aeronautics, Chapter VI, Light Engineering, Reinforced Mechanisms and walker controls.'],
  ['features/','Features and world showcase','Exploration, building, combat, magic and factory automation.'],
  ['guides/tooltips/','Spells, glyphs and enchantments','English tooltip reference for spell effects, Ars glyphs, enchanted books and pack level caps.'],
  ['guides/epic-fight/','Epic Fight combat','Light, heavy, sprint and jump attacks, weapon innate skills, skill books, Skill Editor, dodge, parry, Demolition Leap, stagger and Combat Punchy automatic switching.'],
  ['guides/tutorial/','In-game tutorial','Quest Book, Story progression, quest rewards, JEI recipe lookup, claiming, travel, Lootr, Ultimine, combat, character progression and spells.'],
  ['tutorials/','Build guides','Tutorials for Cobblestone Generators, tree farms, AE2, Nuclear, Riftborne, Iron’s Spells, Ars Nouveau, Witchery, Thaumaturge, Let It Walk, portals and boss respawning.'],
  ['dungeons/','Dungeons','Dungeon expeditions, loot and rewards, boss encounters and Spiral Abyss.'],
  ['dimensions/','Dimensions','Travel to the Aether, Twilight Forest, the Otherside, Nether and End.'],
  ['dimensions/#nether','Explore the Nether','Jaden’s Nether Expansion, Nether biomes, dungeons, mobs and bosses.'],
  ['dimensions/#end','Explore the End','Enderscape, The Beyond, End dungeons, mobs, bosses and portals.'],
  ['releases/','Update Log','TNK3 changelog, public release dates, patch notes and CurseForge client and server downloads.'],
  ['mechanics/#campaign-ceilings','Story level caps by chapter','Story chapter unlocks, character and rarity ceilings, and prestige at levels 101–105.'],
  ['bosses/#ender-dragon','Ender Dragon fight · 1.1.2','Crystal Link, Sky Snare, Updraft, Wingbeat, Riftstorm, Shulker’s Call, Voidfire, Dragonfire, End Crystal waves, armor and the Dragon Egg.'],
  ['bosses/#crystal-link','Crystal Link and returning End Crystals','Interrupt the grounded dragon’s heal at half health. 1.1.2.'],
  ['bosses/#dragon-attacks','Sky Snare and dragon attacks','Escape the Elytra grab. Dodge Riftstorm, Shulker’s Call, Wingbeat, Updraft, Dragonfire and Voidfire. 1.1.2.'],
  ['custom-mods/','Pack-exclusive mods and mechanics','Progression, Workshop, Unidentified Loot, Resonant Arcana, Flow Control, Wildshape, Combat Punchy, Combat Afloat and Alchemical Lasers.'],
  ['guides/server-setup/','Dedicated server setup and administration','Minecraft 1.21.1, NeoForge, Java 21, server files, installation, memory, BisectHosting and code Mika.'],
  ['guides/server-setup/#update','Update a dedicated server','Match client and server pack versions, back up the world and player data, then replace mods, config and KubeJS.'],
  ['guides/server-setup/#motd','Change the server MOTD and icon','MiniMOTD, MiniMessage, server list description, colors, server-icon.png, server.properties.'],
  ['guides/server-setup/#settings','Customize server settings','Whitelist, difficulty, view distance, simulation distance, permissions, FTB Essentials and teleport cooldowns.'],
  ['guides/player-shops/','Player shops','Shop Teleporter, Trading Hub, market, Create shops, Table Cloth, Stock Ticker and selling items.'],
  ['guides/drygmy/','Drygmy farming','Ars Nouveau Drygmy Henge, farmable mob drops, experience gems, bosses and Unidentified Loot.'],
  ['guides/drygmy/#lookup','Drygmy mob and drop lookup','Containment Jar blacklist, boss restrictions, End Remastered eyes, Iron Golems, Wither Skeleton Skulls, Crimson Rites, Anchor Handle and Chorus Crystal.'],
  ['guides/drygmy/#setup','Set up a Drygmy Henge','Drygmy Charm, ritual of containment, Mossy Cobblestone, Source Jar, range and Dominion Wand.'],
  ['guides/drygmy/#invaders','Apotheosis Invaders in Drygmy farms','Elite mobs, gems, Sigil of Malice, equipment and player kill rewards.'],
  ['guides/drygmy/#gear','Drygmy gear calculator','Calculate Legendary and Mythic odds for a captured hostile mob by level and completed cycles.'],
  ['loot/pools/','Unidentified Loot pool catalog','Loot per item, tier, enemy level group, dimension and boss drops.'],
  ['loot/affixes/','Affix guide','TNKLoot, Unidentified Loot affixes, item tiers, rarity, crit chance, stat ranges, abilities, effects, boss signatures, Curios and Perfect rolls.'],
  ['gear/#armory','Armory guide','Unidentified Loot, equipment sets, awakening paths, corruption, Mythic keystones and Hunting Seals.'],
  ['gear/#gear-quality','Gear quality and Perfect rolls','Compare gear with Shift, read roll percentages and hold Alt for the original tooltip.'],
  ['gear/#sets','Equipment set bonuses','Ashen Monarch, Winterguard and Stormstrider bonuses at two, four and six pieces.'],
  ['gear/#synergies','Affix synergies','Example builds and matching pairs for Shatter, Blood Ward, Chain Lightning and Wildfire.'],
  ...synergies.map(s=>['loot/affixes/?pair='+s.id,s.name+' affixes',[...s.keys.map(k=>parts[k]),s.effect].join(' · ')]),
  ['gear/#corruption','Corruption','Tradeoffs and penalties on corrupted equipment.'],
  ['gear/#awakening','Awakening paths','How to awaken equipment and choose a path.'],
  ['gear/#keystones','Mythic keystones','Second Wind, Spellblade, Blood Pact, Executioner, Afterimage, Arcane Echo and Soul Harvest.'],
  ['gear/#hunting-seals','Hunting Seal recipes','Duelist, Precision, targeted drops and /huntingseal.'],
  ['loot/#hunting-seals','Hunting Seal drop rates','Target specific rewards and check seal duration.'],
  ['loot/pools/#end-city','End City equipment','Tier 5 End City rewards and End Ship Elytra.'],
  ['mechanics/#capes','Capes and Elytra','Cape selector, unlocks, Birthday Monarch, Beta Tester, Winterbound 2026 and /tnkcape.'],
  ['custom-mods/resonant-arcana/changelog/#v142','Resonant Arcana 1.4.2','School power, scroll recipes, spellbooks, orbs and focuses.'],
  ['guides/tooltips/?school=Music#lookup','School of Music spells','Music, Cadence, ranks and casting times.'],
  ['faq/#storage-woods','Missing wood variants in Sophisticated Storage','Oak and spruce limited barrels, JEI, creative inventory and showSingleWoodVariantOnly.'],
  ['gear/','Gear builder','Compare total stats, armor sets, corruption, awakening, keystones, synergies, weapons, Curios, affixes, enchantments, sockets and gems.'],
  ['servers/','Official and public servers','Official Server button, hub, EU and US regions, community rules, and public servers via BisectHosting.'],
  ['discord/','Discord community','Official invite, community, support and announcements.'],
  ['support/','Report a bug or suggest a feature','Issue reports, reproduction steps, crash reports and log submission.'],
  ['faq/','Frequently asked questions','Getting started, server access, recipes, shops, character progression and troubleshooting.']
];
export function buildSearchDocuments(datasets, base) {
  const { weapons=[], recipes=[], mods=[], chapters=[], bosses=[], skills={}, mechanics={}, families=[], eyes=[], productionRules=[], buildGuides=[], tooltips=[] }=datasets;
  const docs=[];
  const add=(category,id,name,description,url,subtitle='',extra={})=>docs.push({_key:category+':'+id,category,id,name:clean(name)||words(id),description:clean(description),url,subtitle:clean(subtitle),...extra});
  for(const w of weapons)add('Weapons',w.id,w.name,[w.styleName,w.archetype,w.grip,w.modName].join(' '),base+'weapons/#item='+encodeURIComponent(w.id),w.modName+' · '+w.styleName,{mod:w.modName,style:w.styleName});
  for(const r of recipes)add('Recipes',r.id,r.name||r.outputName||words(r.output),[r.output,...(r.ingredients||[]).map(i=>clean(i)),...(r.gates||[]).map(clean)].join(' '),base+'recipes/#recipe='+encodeURIComponent(r.id),r.id,{mod:r.modName});
  for(const m of mods)add('Mods',m.id,m.name,[m.summary,m.category].join(' '),base+'mods/#mod='+encodeURIComponent(m.id),m.category);
  for(const chapter of chapters){
    const quests=chapter.quests||[];
    add('Chapters',chapter.id,chapter.title,quests.map(quest=>quest.title),base+'chapters/#'+encodeURIComponent(chapter.id),'Chapter '+chapter.roman);
  }
  for(const b of bosses)add('Bosses',b.id,b.name,[b.modName,b.classification,...(b.rewards||[]).map(r=>r.name||r.item||r.id||r)],base+'bosses/#boss='+encodeURIComponent(b.id),b.modName);
  for(const n of skills.nodes||[])add('Skills',n.id,n.title,n.description,base+'skills/#node='+encodeURIComponent(n.id),n.branch+' · '+n.cost+' point'+(n.cost===1?'':'s'));
  for(const [id,title,description]of guideEntries)add('Guides',id,title,description,base+'guides/#'+id,'Practical handbook');
  for(const [route,title,description]of articleEntries)add('Guides',route,title,description,base+route,'Official handbook');
  for(const a of affixes) {
    const type = affixTypes[a.type];
    const source = a.kind === 'imbued_spell_trigger' ? words(a.id.split('/').at(-1))
      : categories[a.categories[0]] + (a.categories.length > 1 ? ' +' + (a.categories.length - 1) : '');
    add('Affixes',a.id,a.name,[a.suffix,a.label,a.group,type,pairFor(a)?.name,precision(a)?'Seal of Precision':''].filter(Boolean),base+'loot/affixes/?affix='+encodeURIComponent(a.id),a.label+' · '+source);
  }
  for (const release of datasets.releases || []) {
    const terms = [release.title, release.date, release.summary, release.sections || []];
    if (release.version === '1.0.0') terms.push('From Towns & Kingdoms 2 to 3', 'Changes to progression, character systems, mods and equipment.');
    if (release.version === '1.0.3h1') terms.push('1.0.3 hotfix');
    if (release.version === '1.0.1') terms.push('Combat Punchy Curios Deepslate Vault');
    if (release.version === '1.1.3') terms.push('Steam Engine, Brass Machine, Gravel to Flint, Mechanical Press, Limestone, Millstone, Suspicious Rock, Nautilus Shells, milling byproducts, dyes, seeds, straw, Thaumaturge cultists, obelisks, Drygmy Henge, Unidentified Loot, Workshop, Spiral Abyss shield objectives, spell damage and Builder’s Brush');
    if (release.version === '1.2.0') terms.push('Unidentified Loot, Perfect gear, quality percentage, affix rolls, crit chance, crit damage, Shift, Alt, Simply Swords, Artifacts, Curios, Mechanical Identifier, Drygmy Henge, Containment Jar, Crimson Rites, Spiral Abyss shield, Workshop, Builder’s Brush, Reliquified, Cataclysm, Relics, Ars, Apotheosis, Iron’s Spellbooks, Epic Fight, WoM Plus');
    if (release.version === '1.2.1') terms.push('Update Log, changelog, TNK Progression cape selector, Birthday Monarch, tnkcape, Workshop, Trading Hub, Create Nuclear radiation, Unidentified Loot, Armory, Elytra, Hunting Seals, awakening, corruption, set bonuses, keystones, Resonant Arcana, School of Music, Cadence, Create mixers, Andesite Alloy, Rose Quartz, Printed Silicon, Diesel Generators, Immersive Engineering, Factory Gauge, Thaumaturge Research Helper, Create Thaumaturgy, Pech Trading Depot, Trading Floor, KubeJS, assets, CreativeCore, AstemirLib, JEI, spell guides, Meteor Dive');
    add('Guides', release.notes.path, 'TNK3 ' + release.version + ' release notes', terms, base + release.notes.path, 'Update Log');
  }
  const tooltipCategories = {spell:'Spells',glyph:'Glyphs',enchantment:'Enchantments'};
  for(const entry of tooltips){
    const anchor=`${entry.kind}-${entry.id.replace(':','-')}`;
    add(tooltipCategories[entry.kind],entry.id,entry.name,[entry.description,entry.source,entry.id],base+'guides/tooltips/#'+anchor,entry.source);
  }
  for(const guide of buildGuides){
    const route='guides/'+guide.id+'/';
    add('Guides',route,guide.title,[guide.description,guide.keywords,guide.materials],base+route,'Build guide');
    for(const step of [...guide.steps,...(guide.tips||[])]){
      if(step.id)add('Guides',route+'#'+step.id,step.title,step.text,base+route+'#'+step.id,guide.title);
    }
  }
  for(const eye of eyes)add('Bosses',eye.id,eye.name,[eye.bossName,eye.bossId,'End Remastered eye stronghold portal'].join(' '),base+'bosses/#eye-'+eye.id.split(':').pop(),'End Remastered');
  for(const o of mechanics.origins||[])add('Origins',o.id,o.name,[o.description,...(o.perks||[]).map(p=>p.description)].join(' '),base+'mechanics/#origin-'+o.id,o.tier||'Origin');
  for(const id of ['leveling','origins','titles'])add('Mechanics',id,words(id),clean(mechanics[id]),base+'mechanics/#'+id,'Character systems');
  add('Mechanics','loot','Loot & Appraisal',clean(mechanics.loot),base+'loot/','Unidentified Loot');
  for(const family of families)add('Recipes',family.id,family.name,[(family.rules||[]).join(' '),...(family.schools||[]).map(s=>s.name)].join(' '),base+'recipes/#family-'+family.id,'Spell scroll binding');
  for(const rule of productionRules)add('Recipes',rule.id,rule.name,clean(rule.recipe),base+'recipes/#rule-'+rule.id.replace(':','/'),words(rule.type));
  return docs;
}
