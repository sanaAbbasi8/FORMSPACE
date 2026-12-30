const item = ([type, x, z, rot = 0], i) => ({ id: i + 1, type, x, z, rot, scale: 1 });
const door = (pos, width = .9) => ({ type: 'door', wall: 'front', width, pos });
const win = (wall, pos, width = 1.6) => ({ type: 'window', wall, width, pos });
const finish = (material, color) => ({ material, color });

function template(name, [width, length, height], floor, walls, tone, openings, items) {
  return {
    name,
    design: {
      room: { width, length, height }, openings, items: items.map(item),
      finishes: { floor, walls, ceiling: finish('paint', '#f6f1e7') },
      lighting: { tone, ambient: 1.3, ceiling: true, decor: true }
    }
  };
}

export const TEMPLATES = {
  cafe: template('Modern Cafe', [7, 6, 3.2], finish('wood', '#b58a5f'), finish('paint', '#e9dfcc'), 'warm',
    [door(.5), win('left', 1.5, 2.4)],
    [['counter', -1.5, -2.5], ['shelf', 1.5, -2.75], ['table', -1.75, 0], ['chair', -1.75, -.75], ['chair', -1.75, .75, 180],
      ['table', 1.75, 0], ['chair', 1.75, -.75], ['chair', 1.75, .75, 180], ['table', .5, 2], ['chair', -.25, 2, 90], ['chair', 1.25, 2, 270],
      ['plant', 3, -2.5], ['lamp', -1.75, 0], ['lamp', 1.75, 0]]),
  restaurant: template('Luxury Restaurant', [9, 7, 3.4], finish('marble', '#d8d2c8'), finish('paint', '#5d5248'), 'warm',
    [door(.6, 1.6), win('left', 2, 3)],
    [...[-2.75, 0, 2.75].flatMap(x => [-1, 1.5].flatMap(z => [['table', x, z], ['chair', x, z - .75], ['chair', x, z + .75, 180]])),
      ['counter', -2.5, -3], ['cabinet', 2, -3], ['plant', 4, -3], ['lamp', -2.75, -1], ['lamp', 0, -1], ['lamp', 2.75, -1]]),
  salon: template('Beauty Salon', [7, 5.5, 3], finish('tiles', '#e8e2d8'), finish('paint', '#efe0d8'), 'warm',
    [door(.5), win('left', 1.5)],
    [...[-2.25, -.75, .75].flatMap(x => [['mirror', x, -2.6], ['chair', x, -1.75, 180]]),
      ['cabinet', 2.5, -2.5], ['sofa', -3, 1.25, 90], ['table', -1.5, 1.25], ['counter', 1.75, 1.5], ['plant', 3, 0], ['floorLamp', -3, -.5]]),
  boutique: template('Fashion Boutique', [6.5, 5.5, 3.2], finish('wood', '#c9a67c'), finish('paint', '#f1ebe0'), 'warm',
    [door(.5, 1.2), win('front', 2.5, 2.5)],
    [['shelf', -2, -2.5], ['shelf', -.5, -2.5], ['mirror', 1.25, -2.5], ['shelf', -3, 0, 90], ['shelf', 3, 0, 270],
      ['table', 0, 0], ['counter', 1.5, 1.25], ['sofa', -1.5, 1.5, 180], ['plant', 2.75, -2.25], ['floorLamp', 2.75, -1.25], ['lamp', 0, 0]]),
  office: template('Modern Office', [8, 6, 3], finish('carpet', '#8d8a84'), finish('paint', '#ece9e2'), 'cool',
    [door(.5), win('back', 1, 2.5), win('back', 4.5, 2.5)],
    [...[-2.75, -.75].flatMap(x => [-1.75, .25].flatMap(z => [['desk', x, z], ['chair', x, z + .75, 180]])),
      ['cabinet', 3.5, -2.75], ['shelf', 3.75, -1, 270], ['table', 2, .75], ['chair', 2, 0], ['chair', 2, 1.5, 180],
      ['sofa', -3.5, 2, 90], ['plant', 3.5, 2.5]]),
  clinic: template('Medical Clinic', [7, 6, 3], finish('tiles', '#dfe6e6'), finish('paint', '#eef3f1'), 'cool',
    [door(.5, 1.1), win('right', 1.5)],
    [['counter', -1.75, -1.5], ['chair', -1.75, -2.25], ['desk', 1.75, -2], ['chair', 1.75, -2.75], ['chair', 1.75, -1.25, 180],
      ['cabinet', 3, -2.75], ['cabinet', .25, -2.75], ['sofa', -3, 1, 90], ['chair', 0, 2.5, 180], ['chair', .75, 2.5, 180],
      ['chair', 1.5, 2.5, 180], ['plant', -3, -2.5]]),
  retail: template('Retail Shop', [8, 7, 3.2], finish('concrete', '#bdb9b1'), finish('paint', '#f2efe8'), 'cool',
    [door(.5, 1.4), win('front', 2.8, 3.5)],
    [...[-1.5, 1].flatMap(x => [-1.5, 0].map(z => ['shelf', x, z])),
      ['shelf', -2.5, -3.25], ['shelf', 0, -3.25], ['shelf', 2.5, -3.25], ['shelf', -3.75, 0, 90], ['counter', 2.25, 2], ['plant', 3.5, -3]]),
  studio: template('Small Studio', [5, 4, 2.8], finish('wood', '#a98563'), finish('concrete', '#d6d2ca'), 'warm',
    [door(.4), win('back', 1.5, 2)],
    [['desk', -1.5, -1.5], ['chair', -1.5, -.75, 180], ['shelf', 1, -1.75], ['sofa', 2, .5, 270], ['table', .5, .5], ['plant', 2, -1.5], ['floorLamp', -2.25, 1]])
};
