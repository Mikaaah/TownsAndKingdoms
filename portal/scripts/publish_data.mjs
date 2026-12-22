import { RELEASES } from '../src/data/release.ts';
import { buildSearchDocuments } from '../src/lib/search-documents.js';
import { currentRecipeData } from '../src/lib/recipe-updates.mjs';
import { mkdir, readdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const source = resolve('src/data');
const destination = resolve('public/data');
await mkdir(source, { recursive: true });
await mkdir(destination, { recursive: true });
for (const name of await readdir(source)) {
  if (name === 'recipes.json' || name === 'production-rules.json') {
    const data = JSON.parse(await readFile(resolve(source, name), 'utf8'));
    await writeFile(resolve(destination, name), JSON.stringify(currentRecipeData(name.slice(0, -5), data)));
  } else if (name.endsWith('.json')) await copyFile(resolve(source, name), resolve(destination, name));
}

const datasets = { releases: RELEASES };
for(const key of ['weapons','recipes','mods','bosses','skills','ponder','mechanics']) {
 try { datasets[key] = JSON.parse(await readFile(resolve(destination,key+'.json'),'utf8')); } catch { datasets[key] = ['skills','ponder','mechanics'].includes(key)?{}:[]; }
}
datasets.chapters=JSON.parse(await readFile(resolve(source,'chapter-questlines.json'),'utf8'));
datasets.tooltips=JSON.parse(await readFile(resolve(source,'tooltips.json'),'utf8'));
try { datasets.families=JSON.parse(await readFile(resolve(source,'recipe-families.json'),'utf8')); } catch {datasets.families=[];}
try { datasets.eyes=JSON.parse(await readFile(resolve(source,'end-eyes.json'),'utf8')); } catch {datasets.eyes=[];}
try { datasets.productionRules=JSON.parse(await readFile(resolve(destination,'production-rules.json'),'utf8')); } catch {datasets.productionRules=[];}
datasets.buildGuides = await Promise.all(
  (await readdir(resolve(source, 'early-builds'))).filter(name => name.endsWith('.json')).sort().map(async name => ({
    ...JSON.parse(await readFile(resolve(source, 'early-builds', name), 'utf8')),
    id: name.slice(0, -5),
  })),
);
await writeFile(resolve(destination,'search.json'),JSON.stringify(buildSearchDocuments(datasets,'/TownsAndKingdoms/')));
