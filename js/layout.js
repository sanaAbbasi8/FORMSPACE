export const LIMITS = { width: [2, 20], length: [2, 20], height: [2.4, 6] };
export const TYPES = {
  door: { label: 'Door', width: .9, sill: 0, height: 2.1, min: .7, max: 2 },
  window: { label: 'Window', width: 1.2, sill: .9, height: 1.2, min: .5, max: 4 }
};
export const WALLS = { back: 'Back', front: 'Front', left: 'Left', right: 'Right' };
const MARGIN = .1;

export const wallLength = (room, wall) => wall === 'back' || wall === 'front' ? room.width : room.length;

// opening.pos is the distance in metres from the wall's left end (seen from inside) to the opening's left edge
export function validate(room, openings) {
  for (const [key, [min, max]] of Object.entries(LIMITS))
    if (!(room[key] >= min && room[key] <= max)) return `Room ${key} must be between ${min} and ${max} m.`;
  for (const [i, o] of openings.entries()) {
    const type = TYPES[o.type], name = `${type.label} on the ${WALLS[o.wall].toLowerCase()} wall`;
    if (!(o.width >= type.min && o.width <= type.max)) return `${type.label} width must be between ${type.min} and ${type.max} m.`;
    if (!(o.pos >= MARGIN - 1e-6 && o.pos + o.width <= wallLength(room, o.wall) - MARGIN + 1e-6)) return `${name} does not fit on the wall.`;
    if (openings.slice(i + 1).some(p => p.wall === o.wall && o.pos < p.pos + p.width && p.pos < o.pos + o.width))
      return `${name} overlaps another opening.`;
  }
  return null;
}

export function findSpace(room, openings, type, wall) {
  const { width } = TYPES[type];
  for (let i = 1; i <= wallLength(room, wall) * 10; i++) {
    const opening = { type, wall, width, pos: i / 10 };
    if (!validate(room, [...openings, opening])) return opening;
  }
  return null;
}

// Solid rectangles [x, y, width, height] left after cutting the openings out of a wall
export function wallPanels(length, height, openings) {
  const panels = [];
  let x = 0;
  for (const o of [...openings].sort((a, b) => a.pos - b.pos)) {
    const { sill, height: h } = TYPES[o.type];
    panels.push([x, 0, o.pos - x, height], [o.pos, 0, o.width, sill], [o.pos, sill + h, o.width, height - sill - h]);
    x = o.pos + o.width;
  }
  panels.push([x, 0, length - x, height]);
  return panels.filter(([, , w, h]) => w > 1e-3 && h > 1e-3);
}


// Footprints in metres at scale 1
export const CATALOG = {
  table: { label: 'Round table', group: 'Tables', w: 1, d: 1, resize: true },
  chair: { label: 'Chair', group: 'Chairs', w: .5, d: .55 },
  sofa: { label: 'Sofa', group: 'Sofas', w: 2.1, d: .8, resize: true },
  desk: { label: 'Desk', group: 'Desks', w: 1.4, d: .7, resize: true },
  shelf: { label: 'Open shelf', group: 'Shelves', w: 1.25, d: .35, resize: true },
  cabinet: { label: 'Cabinet', group: 'Cabinets', w: 1.04, d: .5, resize: true },
  counter: { label: 'Reception counter', group: 'Counters', w: 2.1, d: .7, resize: true },
  plant: { label: 'Plant', group: 'Decor', w: .7, d: .7, resize: true },
  mirror: { label: 'Standing mirror', group: 'Decor', w: .8, d: .1, resize: true },
  floorLamp: { label: 'Floor lamp', group: 'Lighting', w: .4, d: .4, glow: true },
  lamp: { label: 'Pendant lamp', group: 'Lighting', w: .52, d: .52, ceiling: true, glow: true }
};
export const GRID = .25;

// Axis-aligned area covered by a rotated item
export function footprint({ type, rot, scale }) {
  const { w, d } = CATALOG[type], a = rot * Math.PI / 180;
  const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  return { w: (w * c + d * s) * scale, d: (w * s + d * c) * scale };
}

export function placeInRoom(room, item, snap) {
  const size = footprint(item);
  const axis = (value, roomSize, itemSize) => {
    const limit = Math.max(0, (roomSize - itemSize) / 2);
    const snapped = snap ? Math.round(value / GRID) * GRID : value;
    return Math.min(limit, Math.max(-limit, snapped));
  };
  return { ...item, x: axis(item.x, room.width, size.w), z: axis(item.z, room.length, size.d) };
}

export function fitsRoom(room, item) {
  const size = footprint(item);
  return size.w <= room.width + 1e-6 && size.d <= room.length + 1e-6;
}

function collides(a, b) {
  if (!CATALOG[a.type].ceiling !== !CATALOG[b.type].ceiling) return false;
  // Chairs are meant to tuck under tables and desks
  const types = [a.type, b.type];
  if (types.includes('chair') && (types.includes('table') || types.includes('desk'))) return false;
  const p = footprint(a), q = footprint(b);
  return Math.abs(a.x - b.x) < (p.w + q.w) / 2 - .02 && Math.abs(a.z - b.z) < (p.d + q.d) / 2 - .02;
}

export const findOverlaps = items => items.flatMap((a, i) => items.slice(i + 1).filter(b => collides(a, b)).map(b => [a, b]));

// First free grid position, searching outwards from the given point
export function findSpot(room, items, item) {
  const spots = [];
  for (let x = -room.width / 2; x <= room.width / 2; x += GRID)
    for (let z = -room.length / 2; z <= room.length / 2; z += GRID) spots.push({ x, z });
  const near = p => Math.hypot(p.x - item.x, p.z - item.z);
  for (const spot of spots.sort((a, b) => near(a) - near(b))) {
    const next = placeInRoom(room, { ...item, ...spot }, true);
    if (!items.some(other => collides(next, other))) return next;
  }
  return placeInRoom(room, item, true);
}

export const MATERIALS = {
  paint: { label: 'Paint', color: '#eee4d3' },
  wood: { label: 'Natural wood', color: '#b58a5f', roughness: .6 },
  marble: { label: 'Marble', color: '#e8e6e2', roughness: .2 },
  concrete: { label: 'Concrete', color: '#b9b6b0', roughness: .9 },
  glass: { label: 'Glass', color: '#bfd8de', roughness: .05, opacity: .4 },
  metal: { label: 'Metal', color: '#b8b8b4', roughness: .35, metalness: .6 },
  tiles: { label: 'Ceramic tiles', color: '#e4e0d8', roughness: .3 },
  carpet: { label: 'Carpet', color: '#9a8f82', roughness: 1 }
};
export const TONES = { warm: '#ffd9a8', neutral: '#fff4e6', cool: '#d6e6ff' };
