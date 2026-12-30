import { createEditor } from './editor.js';
import { LIMITS, TYPES, WALLS, CATALOG, MATERIALS, TONES, validate, findSpace, wallLength } from './layout.js';
import { TEMPLATES } from './templates.js';
import { projects, profile } from './project-manager.js';
import { createBudgetPanel } from './budget-panel.js';
import { exportReport } from './export.js';
import { $, $$, make, button } from './dom.js';

const input = key => $(`#room-form [name=${key}]`);
const form = $('#room-form'), list = $('#openings'), message = $('#message'), stageEl = $('#studio-stage');
const nameInput = $('#project-name'), status = $('#project-status'), picker = $('#template');

const blank = () => ({
  room: { width: 6, length: 5, height: 3 },
  openings: [
    { type: 'door', wall: 'front', width: .9, pos: .6 },
    { type: 'window', wall: 'back', width: 1.8, pos: 2.1 }
  ],
  items: [],
  finishes: { floor: { material: 'wood', color: '#b58a5f' }, walls: { material: 'paint', color: '#eee4d3' }, ceiling: { material: 'paint', color: '#f6f1e7' } },
  lighting: { tone: 'neutral', ambient: 1.4, ceiling: true, decor: true }
});

let { room, openings, finishes, lighting } = blank();
let budget = {}, capture = () => null;
let current = { id: null, template: '' }, dirty = false, loading = false;
let rebuild = () => {}, relight = () => {}, camera3d, layer;
let furniture = { items: [], selectedId: null, overlapping: new Set() };

const markDirty = () => {
  if (loading) return;
  dirty = true;
  status.textContent = 'Unsaved changes';
};

let lastItems = '';
let renderBudget = () => {};
const getDesign = () => ({ room, openings, items: editor.getItems(), finishes, lighting, budget });
const editor = createEditor({
  getRoom: () => room,
  onChange(state) {
    furniture = state;
    const snapshot = JSON.stringify(state.items);
    if (snapshot !== lastItems) markDirty();
    lastItems = snapshot;
    layer?.sync(state, room);
    relight();
    renderBudget();
  }
});
renderBudget = createBudgetPanel({
  getDesign,
  setBudget(next) {
    budget = next;
    markDirty();
  }
});

// Applies a change only if the result is a valid room
function apply(nextRoom, nextOpenings) {
  const error = validate(nextRoom, nextOpenings);
  message.textContent = error ?? '';
  if (!error) {
    room = nextRoom;
    openings = nextOpenings;
    markDirty();
    rebuild();
    editor.refit();
  }
  renderList();
  return !error;
}

function field(text, control) {
  const label = document.createElement('label');
  label.append(text, control);
  return label;
}

const options = entries => entries.map(([value, text]) => new Option(text, value));

function renderList() {
  list.replaceChildren(...openings.map((o, i) => {
    const item = document.createElement('li');
    const change = patch => apply(room, openings.map((x, j) => j === i ? { ...x, ...patch } : x));

    const wall = document.createElement('select');
    wall.append(...options(Object.entries(WALLS)));
    wall.value = o.wall;
    wall.onchange = () => {
      const moved = findSpace(room, openings.filter((_, j) => j !== i), o.type, wall.value);
      if (moved) change({ wall: moved.wall, pos: moved.pos, width: moved.width });
      else {
        wall.value = o.wall;
        message.textContent = 'No free space on that wall.';
      }
    };

    const number = key => {
      const control = Object.assign(document.createElement('input'), { type: 'number', step: .1, min: 0, value: +o[key].toFixed(2) });
      control.onchange = () => change({ [key]: control.valueAsNumber });
      return control;
    };

    const title = Object.assign(document.createElement('strong'), { textContent: TYPES[o.type].label });
    item.append(title, button('Remove', () => apply(room, openings.filter((_, j) => j !== i))),
      field('Wall', wall), field('From left (m)', number('pos')), field('Width (m)', number('width')));
    return item;
  }));
}

function syncControls() {
  for (const [key, [min, max]] of Object.entries(LIMITS))
    Object.assign(input(key), { min, max, value: room[key] });
  for (const [surface, { material, color }] of Object.entries(finishes)) {
    $(`[data-material=${surface}]`).value = material;
    $(`[data-color=${surface}]`).value = color;
  }
  $('#tone').value = lighting.tone;
  $('#ambient').value = lighting.ambient;
  $('#ceiling-lights').checked = lighting.ceiling;
  $('#decor-lights').checked = lighting.decor;
}

function isDesign(d) {
  return d?.room && Array.isArray(d.openings) && Array.isArray(d.items) && d.finishes && d.lighting &&
    d.openings.every(o => TYPES[o.type] && WALLS[o.wall]) && !validate(d.room, d.openings) &&
    d.items.every(i => CATALOG[i.type]) && Object.values(d.finishes).every(f => MATERIALS[f.material]) && TONES[d.lighting.tone];
}

function load(design, { id = null, name = '', template = '', created } = {}) {
  if (!isDesign(design)) throw new Error('This project is damaged and cannot be opened.');
  loading = true;
  ({ room, openings, finishes, lighting } = structuredClone(design));
  budget = structuredClone(design.budget ?? {});
  current = { id, template, created: created ?? Date.now() };
  nameInput.value = name;
  picker.value = '';
  message.textContent = '';
  syncControls();
  renderList();
  rebuild();
  editor.load(design.items);
  camera3d?.reset();
  loading = false;
  dirty = false;
  status.textContent = id ? 'Saved' : 'Not saved yet';
}

const canDiscard = () => !dirty || confirm('Discard unsaved changes?');

// Shows storage errors to the user instead of failing silently
const guard = action => async () => {
  try {
    await action();
  } catch (error) {
    status.textContent = error.message;
  }
};

async function renderProjects() {
  const all = await projects.list();
  $('#project-count').textContent = all.length;
  $('#projects').replaceChildren(...all.map(project => {
    const item = document.createElement('li');
    const { room: r, items } = project.design;
    const title = Object.assign(document.createElement('strong'), { textContent: project.name });
    const summary = Object.assign(document.createElement('span'), {
      textContent: `${r.width} × ${r.length} m · ${items.length} items · ${new Date(project.updated).toLocaleDateString()}`
    });
    const actions = document.createElement('div');
    actions.append(
      button('Open', guard(async () => {
        if (canDiscard()) load((await projects.get(project.id)).design, project);
      })),
      button('Rename', guard(async () => {
        const name = prompt('Project name', project.name);
        if (name === null) return;
        await projects.rename(project.id, name);
        if (current.id === project.id) nameInput.value = name.trim() || 'Untitled project';
        await renderProjects();
      })),
      button('Duplicate', guard(async () => {
        await projects.duplicate(project.id);
        await renderProjects();
      })),
      button('Delete', guard(async () => {
        if (!confirm(`Delete "${project.name}"?`)) return;
        await projects.remove(project.id);
        if (current.id === project.id) {
          current.id = null;
          markDirty();
        }
        await renderProjects();
      }))
    );
    item.append(title, summary, actions);
    return item;
  }));
}

const save = guard(async () => {
  const saved = await projects.save({ ...current, name: nameInput.value, design: getDesign() });
  Object.assign(current, { id: saved.id, created: saved.created });
  nameInput.value = saved.name;
  dirty = false;
  status.textContent = 'Saved';
  await renderProjects();
});

$('#save').addEventListener('click', save);
$('#export').addEventListener('click', () => {
  try {
    exportReport({ ...current, name: nameInput.value.trim() || 'Untitled project', design: getDesign(), image: capture(), profile: profile.get() });
    $('#export-status').textContent = 'PDF created.';
  } catch (error) {
    $('#export-status').textContent = error.message;
  }
});
$('#new').addEventListener('click', () => canDiscard() && load(blank()));
addEventListener('beforeunload', e => dirty && e.preventDefault());
nameInput.addEventListener('input', markDirty);

picker.append(...options(Object.entries(TEMPLATES).map(([key, t]) => [key, t.name])));
const loadTemplate = key => load(TEMPLATES[key].design, { name: TEMPLATES[key].name, template: TEMPLATES[key].name });
picker.addEventListener('change', () => {
  if (picker.value && canDiscard()) loadTemplate(picker.value);
  else picker.value = '';
});

$$('[data-material]').forEach(select => {
  select.append(...options(Object.entries(MATERIALS).map(([key, m]) => [key, m.label])));
  select.addEventListener('change', () => {
    const material = select.value;
    finishes[select.dataset.material] = { material, color: MATERIALS[material].color };
    syncControls();
    markDirty();
    rebuild();
    renderBudget();
  });
});
$$('[data-color]').forEach(picked => picked.addEventListener('input', () => {
  finishes[picked.dataset.color].color = picked.value;
  markDirty();
}));
// Rebuild once the colour is chosen to avoid caching every shade in between
$$('[data-color]').forEach(picked => picked.addEventListener('change', () => rebuild()));

$('#lighting').addEventListener('input', () => {
  lighting = { tone: $('#tone').value, ambient: +$('#ambient').value, ceiling: $('#ceiling-lights').checked, decor: $('#decor-lights').checked };
  markDirty();
  relight();
  renderBudget();
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const next = Object.fromEntries(Object.keys(LIMITS).map(key => [key, input(key).valueAsNumber]));
  if (apply(next, openings)) camera3d?.reset();
});

$$('[data-add]').forEach(btn => btn.addEventListener('click', () => {
  const type = btn.dataset.add;
  // Longest walls first
  const walls = Object.keys(WALLS).sort((a, b) => wallLength(room, b) - wallLength(room, a));
  for (const wall of walls) {
    const opening = findSpace(room, openings, type, wall);
    if (opening) return apply(room, [...openings, opening]);
  }
  message.textContent = `No free space for another ${type}.`;
}));

async function start() {
  try {
    const { createStage, disposeRoom } = await import('./scene.js');
    const { buildShell } = await import('./room-builder.js');
    const { createObjectLayer } = await import('./object-layer.js');
    const { createLighting } = await import('./lighting.js');
    const { createCameraControls } = await import('./controls.js');
    const { renderer, scene, camera, sun, hemisphere, onResize } = createStage(stageEl);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(8, 16, 10);
    camera3d = createCameraControls(camera, renderer.domElement, () => room);
    layer = createObjectLayer(scene);
    const lights = createLighting(scene, hemisphere, sun);
    relight = () => lights(lighting, room, furniture.items, layer.root);

    let shell;
    rebuild = () => {
      if (shell) {
        scene.remove(shell.group);
        disposeRoom(shell.group);
      }
      shell = buildShell(room, openings, finishes);
      scene.add(shell.group);
      relight();
    };
    rebuild();
    layer.sync(furniture, room);
    relight();
    camera3d.enableDragging(layer.root, editor);

    // JPEG of the current view without selection outlines
    capture = () => {
      layer.marks.visible = false;
      renderer.render(scene, camera);
      const source = renderer.domElement;
      const canvas = make('canvas', { width: source.width, height: source.height });
      const g = canvas.getContext('2d');
      g.fillStyle = '#f8f4ec';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(source, 0, 0);
      layer.marks.visible = true;
      return { data: canvas.toDataURL('image/jpeg', .9), ratio: canvas.height / canvas.width };
    };

    let framed = false;
    onResize(() => {
      if (!framed) camera3d.reset();
      framed = true;
    });
    const frame = () => {
      camera3d.update();
      shell.cutaway(camera);
      renderer.render(scene, camera);
    };
    // Stop rendering while the view is scrolled off screen
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? frame : null)).observe(stageEl);
  } catch (error) {
    console.error(error);
    stageEl.innerHTML = '<p class="fallback">The 3D view could not load. Check your internet connection and that WebGL is enabled in your browser.</p>';
    $$('.toolbar button').forEach(btn => btn.disabled = true);
  }
}

$$('[data-view]').forEach(btn => btn.addEventListener('click', () => {
  camera3d.setView(btn.dataset.view);
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b === btn));
}));
$('#reset').addEventListener('click', () => camera3d.reset());
$$('[data-zoom]').forEach(btn => btn.addEventListener('click', () => camera3d.zoom(+btn.dataset.zoom)));

start().then(guard(async () => {
  const query = new URLSearchParams(location.search);
  const key = query.get('template'), id = query.get('project');
  load(blank());
  await renderProjects();
  if (id) {
    const project = await projects.get(id);
    load(project.design, project);
  } else if (TEMPLATES[key]) loadTemplate(key);
}));
