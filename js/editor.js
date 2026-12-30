import { CATALOG, MATERIALS, GRID, placeInRoom, fitsRoom, findOverlaps, findSpot } from './layout.js';

const $ = s => document.querySelector(s);

export function createEditor({ getRoom, onChange }) {
  let items = [], selectedId = null, nextId = 1;
  const catalog = $('#catalog'), placed = $('#placed'), panel = $('#selected'), warning = $('#warning');
  const rotation = $('#rotation'), size = $('#size'), snap = $('#snap');
  const finish = $('#item-material'), tint = $('#item-color');
  finish.append(new Option('Original', ''), ...Object.entries(MATERIALS).map(([key, m]) => new Option(m.label, key)));
  const selected = () => items.find(i => i.id === selectedId);

  function refresh() {
    const overlaps = findOverlaps(items), room = getRoom(), item = selected();
    const name = i => `${CATALOG[i.type].label} #${i.id}`;
    const problems = [
      ...items.filter(i => !fitsRoom(room, i)).map(i => `${name(i)} is too big for this room.`),
      ...overlaps.map(([a, b]) => `${name(a)} overlaps ${name(b)}.`)
    ];
    warning.textContent = problems.slice(0, 3).join(' ') + (problems.length > 3 ? ` +${problems.length - 3} more.` : '');
    placed.replaceChildren(new Option(items.length ? 'Select an item' : 'No furniture yet', ''),
      ...items.map(i => new Option(name(i), i.id)));
    placed.value = item?.id ?? '';
    panel.hidden = !item;
    if (item) {
      rotation.value = item.rot;
      size.value = item.scale;
      size.disabled = !CATALOG[item.type].resize;
      finish.value = item.material ?? '';
      tint.value = item.color ?? MATERIALS[item.material || 'wood'].color;
      finish.disabled = tint.disabled = item.type === 'lamp';
      $('#rotation-value').textContent = `${item.rot}°`;
      $('#size-value').textContent = `${Math.round(item.scale * 100)}%`;
    }
    onChange({ items, selectedId, overlapping: new Set(overlaps.flat().map(i => i.id)) });
  }

  function update(patch) {
    items = items.map(i => i.id === selectedId ? placeInRoom(getRoom(), { ...i, ...patch }, snap.checked) : i);
    refresh();
  }

  function add(source) {
    const item = findSpot(getRoom(), items, { ...source, id: nextId++ });
    items = [...items, item];
    selectedId = item.id;
    refresh();
  }

  function select(id) {
    selectedId = id;
    refresh();
  }

  for (const [type, { label, group }] of Object.entries(CATALOG)) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label, title: group });
    button.onclick = () => add({ type, x: 0, z: 0, rot: 0, scale: 1 });
    catalog.append(button);
  }

  placed.onchange = () => select(+placed.value || null);
  rotation.oninput = () => update({ rot: +rotation.value });
  size.oninput = () => update({ scale: +size.value });
  finish.onchange = () => update({ material: finish.value, color: finish.value ? MATERIALS[finish.value].color : '' });
  tint.oninput = () => update({ color: tint.value });
  $('#turn').onclick = () => update({ rot: (selected().rot + 90) % 360 });
  $('#duplicate').onclick = () => add(selected());
  $('#delete').onclick = () => {
    items = items.filter(i => i.id !== selectedId);
    select(null);
  };
  document.querySelectorAll('[data-move]').forEach(button => button.onclick = () => {
    const [dx, dz] = button.dataset.move.split(',').map(Number);
    const step = snap.checked ? GRID : .05;
    update({ x: selected().x + dx * step, z: selected().z + dz * step });
  });

  return {
    refresh,
    select,
    move: (x, z) => update({ x, z }),
    getSelected: selected,
    getItems: () => items,
    load(next) {
      items = next.map(i => ({ ...i }));
      nextId = Math.max(0, ...items.map(i => i.id)) + 1;
      select(null);
    },
    // Keep furniture inside the walls after the room is resized
    refit() {
      items = items.map(i => placeInRoom(getRoom(), i, false));
      refresh();
    }
  };
}
