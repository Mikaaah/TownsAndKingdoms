const curseforgeFiles = 'https://www.curseforge.com/minecraft/modpacks/towns-kingdoms/files/';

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

// Keep public releases newest first. The first entry supplies the current download links.
export const RELEASES = [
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
export const CLIENT_DOWNLOAD = latestRelease.clientDownload;

const releaseDateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function formatReleaseDate(date: string) {
  return releaseDateFormatter.format(new Date(date));
}
