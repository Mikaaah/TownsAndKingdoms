// Generated bonus tables come from the release's Apotheosis gems and extra_gem_bonuses.
// Gem purity and item rarity are independent. Some bonuses start later than the gem itself.
import data from '../data/gear-gems.json' with { type: 'json' };

const known = new Set(data.gems.flatMap(gem => gem.bonuses.flatMap(b => b.for)).filter(id => id !== '*'));
// Registered categories without specific bonuses still accept the universal Endersurge Gem.
known.add('apothic_compats:dart_shooter');
known.add('apothic_compats:potato_cannon');
const cache = new Map();

function expand(bonus) {
  return data.purities.slice(bonus.first).map((name, i) => {
    const stats = (bonus.mods ?? []).flatMap(mod => mod.ids.map(id => ({
      id, name: data.attributes[id], operation: mod.operation, value: mod.values[i], unit: mod.unit
    })));
    const description = bonus.text?.[i] ?? (bonus.mods[0].ids.length > 1
      ? `+${stats[0].value}% to all ${stats.length} listed attributes`
      : stats.map(stat => `${stat.value >= 0 ? '+' : ''}${stat.value}${stat.unit} ${stat.name}`).join(' · '));
    return { name, description, stats };
  });
}

// The same bonuses apply to all supported Curios. Eligibility for a manual socket
// still requires a recognized loot category on that specific item.
export function getGems(category, kind) {
  // TNK rolls these as accessories. Iron's compatibility still chooses their socket bonuses.
  if (category === 'tnkloot:accessory' && kind === 'spellbook') return getGems('irons_apothic:spellbook');
  if (category === 'tnkloot:accessory' && kind && kind !== 'accessory' && !data.curios.includes('apothic_compats:' + kind)) return [];
  const cat = data.curios.includes(category) ? 'tnkloot:accessory' : category;
  if (!known.has(cat)) return [];
  if (cache.has(cat)) return cache.get(cat);
  const choices = [];
  for (const { id, name, unique, bonuses } of data.gems) {
    const bonus = bonuses.find(b => b.for.includes(cat) || b.for.includes('*'));
    if (bonus) choices.push({ id, name, unique, levels: expand(bonus) });
  }
  cache.set(cat, choices);
  return choices;
}
