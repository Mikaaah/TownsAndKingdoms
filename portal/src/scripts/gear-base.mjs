import data from '../data/gear-base.json' with {type:'json'};

// TNK3 1.2.1, config/tnkloot/reports/equipment-audit.json. Use the actual
// player bases (damage 1, movement 0.1) instead of generic entity defaults.
// Attribute ranges, values and additive modifiers use the same display units
// as gear-rolls and gear-gems. Multipliers always use percentage points.
// Iron's attributes and Ars perk amounts are distinct even with shared mana.
export const playerDefaults = data.attributes.map(([id,name,value,min,max,unit]) =>
  ({id,name,value,min,max,unit}));

// Group identical modifier lists. The audit covers 1,075 items. The 23 extra
// entries use vanilla 1.21.1 item components and armor defenses, Golden Spear
// (Vanilla Backport 9318571, GOLD tier and the 0.95s Iron Spear duration),
// Potato Cannon (Create 7963363) and Ironbound Tome (Iron's 9702219).
// Empty lists mean no static equipment attributes. Curios capabilities,
// active item effects and combat stance modifiers are outside this snapshot.
const modifiers = new Map();
for (const [rows,ids] of data.groups) {
  for (const id of ids) modifiers.set(id,rows);
}
const armorSlots = {helmet:'head',chestplate:'chest',leggings:'legs',boots:'feet'};

export function baseStats(item,key=item?.slot) {
  const rows=modifiers.get(item?.id);
  if (!rows) return null;
  const slot=armorSlots[key] ?? key;
  const held=slot==='mainhand'||slot==='offhand';
  const values=[];
  for (const [target,index,value,operation='add_value'] of rows) {
    if (target!==slot && !(target==='hand' && held)) continue;
    const {id,name,unit}=playerDefaults[index];
    values.push({id,name,operation,value,unit:operation==='add_value'?unit:'%'});
  }
  return values;
}
