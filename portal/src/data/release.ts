const curseforgeFiles = 'https://www.curseforge.com/minecraft/modpacks/towns-kingdoms/files/';

export const CURSEFORGE_FILES = `${curseforgeFiles}all`;
export const RELEASE_LOG_PATH = 'releases/';

export const RELEASE_1_0_3_H1 = {
  version: '1.0.3h1',
  date: '2026-11-30',
  title: 'Quest fixes, skill respec and client hotfix',
  summary: 'The 1.0.3 update repairs chapter handoffs, adds a skill reset for 30 vanilla XP levels, and reduces rain and waterfall stutter. Hotfix 1 corrects the client manifest and includes the missing mod updates.',
  notes: { path: 'releases/1-0-3/', label: 'Read the 1.0.3 and hotfix notes' },
  clientDownload: `${curseforgeFiles}9938004`,
  serverDownload: null,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

export const RELEASE_1_0_2 = {
  version: '1.0.2',
  date: '2026-11-29',
  title: 'Oversized stack crash fix',
  summary: 'Removed Obscure Tooltips to prevent a client crash when hovering over oversized stacks in Sophisticated Storage and Sophisticated Backpacks.',
  notes: { path: 'releases/1-0-2/', label: 'Read the patch notes' },
  clientDownload: `${curseforgeFiles}9887299`,
  serverDownload: null,
} as const;

export const RELEASE_1_0_1 = {
  version: '1.0.1',
  date: '2026-11-28',
  title: 'Crafting, combat and multiplayer fixes',
  summary: 'Fixed the Makeshift Mechanism crafting crash and offhand mining, rebalanced enemies and armor penetration, and shortened teleport cooldowns.',
  notes: { path: 'releases/1-0-1/', label: 'Read the patch notes' },
  clientDownload: `${curseforgeFiles}9876454`,
  serverDownload: `${curseforgeFiles}9876644`,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

export const PATCH_RELEASES = [
  {
    version: '1.1.1',
    date: '2026-12-13',
    title: 'Critters, Loot & Progression',
    summary: 'Spend all 200 skill points at level 105, identify seven items at once and run your Rotation Mechanism line for eight times as long between hammer replacements.',
    notes: { path: 'releases/1-1-1/', label: 'Read the patch notes' },
    clientDownload: `${curseforgeFiles}10270980`,
    serverDownload: null,
    minecraftVersion: '1.21.1',
    neoforgeVersion: '21.1.267',
    javaVersion: 21,
    sections: [
      { heading: 'Around the base', items: [
        'Meet otters, ferrets and red pandas with Critters and Companions. Crop Critters lets you use Lost Souls on crops.',
        'Sophisticated Item Actions shipped in this patch after its earlier announcement. Search nearby storage, deposit items or refill your inventory.',
        'Hide Beacon Particles hides the visual effect while keeping the buff.',
      ] },
      { heading: 'Unidentified Loot 1.1.5', items: [
        'Your level now selects one of eleven rarity brackets. Rare gear is available from level 1, Epic from 11, Legendary from 31 and Mythic from 51. Common drops leave the ordinary pool at 81.',
        'At level 40, a regular roll gives Tier 3 gear 60% of the time and Tier 4 gear 40% of the time. Rarity is a separate roll with a 40% chance of Rare or better.',
        'Trading a newly dropped item keeps its rarity intact. Previously unopened items keep their original rolls.',
        'Look for the 45 Cataclysm spellbooks through their own recipes and bosses. They have left the general equipment pool.',
        'Eligible End City chests have a 25% chance to add a Tier 5 cache alongside their usual treasure. Of those caches, 85% roll Rare or better.',
      ] },
      { heading: 'Identification and salvage', items: [
        'A full tray of seven items takes about 1.2 seconds to identify. Salvage costs one XP point and warns you about socketed gems.',
        'The Mechanical Identifier explains when the tank is too small or needs more liquid XP. Closing the manual menu mid-roll now handles payments and credits more reliably.',
      ] },
      { heading: 'TNK Progression 1.1.14', items: [
        'The old spending limit of 175 points is gone. Check the reset preview for your refund and remaining XP levels. The rebalance covers 48 skill rewards and 13 passives.',
        'The Character screen points to your next Story milestone. Quest XP that would exceed a temporary cap stays available to claim later. Exploration credit also survives the cap.',
        'Right-clicking several crops awards Farming XP more reliably. Wildwarden counts each eligible item you harvest.',
        'The XP multiplier for 29 minibosses drops from 12× to 5×. The Warden, Minoshroom and Alpha Yeti keep 12×. Spiral Abyss waves scale enemies correctly and issue rewards to eligible party members.',
      ] },
      { heading: 'Crafting and automation', items: [
        'The Diesel Generators Hammer lasts 1,024 uses, up from 128. Apply Unbreaking at a table or anvil. It also works in a Deployer. The hammer accepts Mending, Life-Mending and Curse of Vanishing.',
        'The Incomplete Rotation Mechanism now shows the correct texture. For an automated tree farm, craft a single Oak Sapling into an Origin Sapling before planting.',
        'The KubeJS cleanup groups related fixes together and preserves script order.',
      ] },
    ],
    guides: [
      { path: 'skills/', label: 'Plan a build' },
      { path: 'loot/', label: 'Identify equipment' },
      { path: 'guides/tree-farm/', label: 'Build a tree farm' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-11',
    title: 'The Quality of Life & Textures Update',
    summary: 'Explore new Twilight Forest caves and settlements, decorate your factory with Workshop blocks and turn spare equipment back into materials.',
    notes: { path: 'releases/1-1-0/', label: 'Read the patch notes' },
    clientDownload: `${curseforgeFiles}10225868`,
    serverDownload: `${curseforgeFiles}10270254`,
    minecraftVersion: '1.21.1',
    neoforgeVersion: '21.1.267',
    javaVersion: 21,
    sections: [
      { heading: 'Twilight Forest', items: [
        'Look underground for Rootbound Caverns and Sporestone Grottos. On the surface, seek out Firefly Hamlet, Rootbound Crypt and Twilight versions of Mossy Mounds and Cabin Village.',
        'Freshly Twilighted brings animations by lil_cccarrrottt and FreshLX to 1.21.1 alongside Celestial Beings Continued. The client includes Entity Model Features and Entity Texture Features.',
        'The Aether, vanilla blocks and affinity rings have refreshed art. Both planted and harvested Nether Wart show their intended textures.',
      ] },
      { heading: 'Building and automation', items: [
        'Workshop introduced 32 decorative blocks. Each of its 43 Stonecutter recipes makes two blocks.',
        'Rechiseled Create adds finishes and Vibrant Vaults expands vault styles. Wash dyed Frogports and Packagers back to their original colors.',
        'Crush eligible gear and rings for metal. Netherite pieces return two scrap, and enchanted inputs also give experience.',
        'Bring Popped Chorus Fruit to craft the block that opens the last Spiral Abyss gate.',
        'A block of Andesite Alloy yields nine alloy. Two Create Rose Quartz blocks return one gem. One Biomes O’ Plenty block returns four chunks.',
        'Craft an Uchigatana with a Diamond Tachi, two Steel Ingots and Leather. JEI now uses the same Growth Lens name as the crystal quests.',
      ] },
      { heading: 'Shops and tools', items: [
        'Use F7 for spawn lighting and F9 for chunk boundaries. Double-click JEI search to find matching stacks, or transfer recipes into AE2 crafting terminals.',
        'Visitors can reach the Trading Hub and use Shopping Lists at claimed Stock Keepers. Shop management permissions still apply. Authorized players can use claimed Waystones again.',
        'Trading Depots complete two trades per cycle, down from four. Sophisticated Item Actions was announced here and first shipped in 1.1.1.',
      ] },
      { heading: 'Combat and magic', items: [
        'Eight Twilight bosses gain 20–50% health, deal 15–35% more damage and take 15–20% less. Eight Cataclysm bosses cap individual hits 10% lower. Block Factory bosses gain up to three armor points.',
        'Resonant Arcana 1.3 revises spell balance and descriptions. Thaumic Punchy restores first-person scanning and casting poses. Reliquified Ars Nouveau and Archie’s Dinosaurs X Punchy join the pack.',
        'Angry Zombies stop spawning naturally. Hungry Nodes stop pulling players, Crimson Ranger patrols are disabled and the base chance of taint spreading falls to 10%.',
      ] },
      { heading: 'Performance and compatibility', items: [
        'The server changes how it caches and saves terrain. The client drops custom Sky Lands clouds and waterfall spray. Extra footsteps play only for players.',
        'Fixes cover a Spiral Abyss crash and invalid Sculkasaur health. Naturalist whales and natural Strider jockeys stop spawning. Regular Striders remain.',
        'Traveler’s Lantern and Effortless Building leave the pack after player data and placement problems. Do a Barrel Roll and Forgified Fabric API also leave.',
      ] },
    ],
    guides: [
      { path: 'dimensions/', label: 'Explore dimensions' },
      { path: 'guides/player-shops/', label: 'Run a shop' },
      { path: 'custom-mods/resonant-arcana/changelog/', label: 'Resonant Arcana changes' },
    ],
  },
  {
    version: '1.0.4',
    date: '2026-12-01',
    title: 'Walkers and simpler machine upgrades',
    summary: 'Build an Allay-powered walker, assemble three Create machines in your inventory and track down the bosses that drop portal eyes.',
    notes: { path: 'releases/1-0-4/', label: 'Read the patch notes' },
    clientDownload: `${curseforgeFiles}9955710`,
    serverDownload: `${curseforgeFiles}9963556`,
    minecraftVersion: '1.21.1',
    neoforgeVersion: '21.1.267',
    javaVersion: 21,
    sections: [
      { heading: 'Allay walkers', items: [
        'Follow four quests under It Has Legs Now to power a walker, build legs, operate its desk and connect Amethyst Links.',
        'Eleven recipes changed. A Connector Block needs an Engineering Machine and an Allay Vessel uses a Stabilization Module. An Articulation Unit yields two Leg Joints.',
        'Let It Walk! ships with Dashpanels 2.1. The quest book also rearranges quests and decorations across 13 chapters.',
      ] },
      { heading: 'Crafting, quests and loot', items: [
        'Make a Deployer, Mechanical Press or Mechanical Pump in any two inventory crafting slots. Costs and automated recipes are unchanged.',
        'The last eight structure sources for portal eyes were removed. Hunt the matching bosses instead. Already generated chest loot stays intact.',
        'The Wither still drops the Wither Eye. The Magical, Cold, Guardian, Evil, Nether, Rogue and Cryptic Eyes now have Common rarity.',
        'The captive Evoker Fort translator offers the Logbook trade for 64 emeralds again. Regular Spiral Abyss waves can roll Apotheosis Invaders.',
        'Starcatcher now shows size, weight and percentile when you land a fish.',
      ] },
      { heading: 'World generation and mods', items: [
        'Wildshape 1.1.3 limits terrain prefetching, expires idle tiles after two minutes and clears the cache on world close. Thaumaturge generates Magical Forests, their caves and Tainted Lands.',
        'Added AttributeFix, Dashpanels and Seven Seas, plus Traveler’s Lantern and Effortless Building. Those last two were removed in 1.1.0.',
        'Ars recipes now use the mod’s own recipe types, allowing KubeJS Ars Nouveau to be removed.',
        'Updates include the Integrated structure mods, Hybrid Aquatic and Starcatcher compatibility, Ars Nouveau, Ars ’n Spells and Sophisticated Storage.',
      ] },
    ],
    guides: [
      { path: 'guides/walking-machines/', label: 'Build a walker' },
      { path: 'bosses/#eye-guide', label: 'Find each portal eye' },
      { path: 'recipes/', label: 'Browse recipes' },
    ],
  },
] as const;

// This release has a dedicated page with links to the encounter and progression guides.
export const RELEASE_1_1_2 = {
  version: '1.1.2',
  date: '2026-12-14',
  title: 'The Dragon Returns',
  summary: 'Face a level 75 Ender Dragon with returning crystals and seven attacks. Use the Dragon Egg to make Boss Respawn Tokens, unlock a new level cap after every chapter and produce Raw Rubber twice as fast.',
  notes: { path: 'releases/1-1-2/', label: 'Read the patch notes' },
  clientDownload: null,
  serverDownload: null,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

export const RELEASE_1_1_3 = {
  version: '1.1.3',
  date: '2026-12-17',
  title: 'Steam, Shells & Crimson Rites',
  summary: 'Build a Steam Engine in the Brass chapter, turn gravel into Flint and mill Limestone for a renewable supply of Nautilus Shells. Crimson cultists can drop their research book again.',
  notes: { path: 'releases/1-1-3/', label: 'Read the patch notes' },
  clientDownload: null,
  serverDownload: null,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

export const RELEASE_1_2_0 = {
  version: '1.2.0',
  date: '2026-12-20',
  title: 'The Equipment Quality Update',
  summary: 'How close did your gear come to a perfect roll? Hold Shift to check each affix. Every rarity gains 30 new stat affixes, and Mythic weapons can roll both critical hit chance and critical hit damage.',
  notes: { path: 'releases/1-2-0/', label: 'Read the patch notes' },
  clientDownload: null,
  serverDownload: null,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

export const RELEASE_1_2_1 = {
  version: '1.2.1',
  date: '2026-12-22',
  title: 'Capes, Concertos & Contraptions',
  summary: 'Try on capes and Elytra, conduct 24 new Music spells and awaken a weapon as you hunt matching gear sets. Mix eight Andesite Alloy or Rose Quartz at once and turn one Silicon Block into nine Printed Silicon.',
  notes: { path: 'releases/1-2-1/', label: 'Read the full 1.2.1 changelog' },
  clientDownload: `${curseforgeFiles}10528249`,
  serverDownload: null,
  minecraftVersion: '1.21.1',
  neoforgeVersion: '21.1.267',
  javaVersion: 21,
} as const;

// Keep the newest changelog first. Only link specific files once their IDs are verified.
export const RELEASES = [
  RELEASE_1_2_1,
  RELEASE_1_2_0,
  RELEASE_1_1_3,
  RELEASE_1_1_2,
  ...PATCH_RELEASES,
  RELEASE_1_0_3_H1,
  RELEASE_1_0_2,
  RELEASE_1_0_1,
  {
    version: '1.0.0',
    date: '2026-11-27',
    title: 'Beyond the Forge launches',
    summary: 'The first public TNK3 release introduced ten production chapters, character progression, unidentified equipment and reworked Nether and End exploration.',
    notes: { path: 'changes/', label: 'Read the launch overview' },
    clientDownload: `${curseforgeFiles}9851328`,
    serverDownload: `${curseforgeFiles}9851935`,
  },
] as const;

const latestRelease = RELEASES[0];

export const PACK_VERSION = latestRelease.version;
export const MINECRAFT_VERSION = latestRelease.minecraftVersion;
export const NEOFORGE_VERSION = latestRelease.neoforgeVersion;
export const JAVA_VERSION = latestRelease.javaVersion;
export const RELEASE_PATH = latestRelease.notes.path;
export const CLIENT_DOWNLOAD = latestRelease.clientDownload ?? CURSEFORGE_FILES;

const releaseDateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function formatReleaseDate(date: string) {
  return releaseDateFormatter.format(new Date(date));
}
