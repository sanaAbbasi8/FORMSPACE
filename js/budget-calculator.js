import { CATALOG, MATERIALS, TYPES, wallLength } from './layout.js';

export const CATEGORIES = ['Furniture', 'Flooring', 'Wall materials', 'Lighting', 'Decoration'];

// Illustrative starting prices in PKR, not market quotations
const ITEM_PRICES = { table: 18000, chair: 8500, sofa: 75000, desk: 28000, shelf: 22000, cabinet: 30000, counter: 85000, plant: 4500, mirror: 16000, floorLamp: 9000, lamp: 7500 };
const PER_M2 = { paint: 180, wood: 650, marble: 1200, concrete: 300, glass: 1500, metal: 900, tiles: 450, carpet: 350 };
const CEILING_LIGHT = 3500;
// Floor rates cover the material more fully than wall finishes
const FLOOR_FACTOR = 1.4;

export function calculateBudget({ room, openings, items, finishes, lighting, budget = {} }) {
  const lines = [];
  const add = (key, category, label, unit, quantity, price) => {
    const custom = budget[key] ?? {};
    const line = { key, category, label, unit, quantity: custom.quantity ?? quantity, price: custom.price ?? price, edited: key in budget };
    line.total = line.quantity * line.price;
    lines.push(line);
  };

  for (const [type, { label, group }] of Object.entries(CATALOG)) {
    const count = items.filter(i => i.type === type).length;
    const category = group === 'Decor' ? 'Decoration' : group === 'Lighting' ? 'Lighting' : 'Furniture';
    if (count) add(`item:${type}`, category, label, 'pcs', count, ITEM_PRICES[type]);
  }
  if (lighting.ceiling) add('ceiling-lights', 'Lighting', 'Ceiling lights', 'pcs', 4, CEILING_LIGHT);

  const area = room.width * room.length;
  const openingArea = openings.reduce((sum, o) => sum + o.width * TYPES[o.type].height, 0);
  const wallArea = ['back', 'front', 'left', 'right'].reduce((sum, w) => sum + wallLength(room, w) * room.height, 0) - openingArea;
  const surface = (key, category, name, size, material, factor = 1) =>
    add(`${key}:${material}`, category, `${name}: ${MATERIALS[material].label}`, 'm²', Math.round(size * 10) / 10, Math.round(PER_M2[material] * factor));
  surface('floor', 'Flooring', 'Floor', area, finishes.floor.material, FLOOR_FACTOR);
  surface('walls', 'Wall materials', 'Walls', wallArea, finishes.walls.material);
  surface('ceiling', 'Wall materials', 'Ceiling', area, finishes.ceiling.material);

  const subtotals = Object.fromEntries(CATEGORIES.map(c => [c, lines.filter(l => l.category === c).reduce((s, l) => s + l.total, 0)]));
  return { lines, subtotals, total: Object.values(subtotals).reduce((a, b) => a + b, 0) };
}
