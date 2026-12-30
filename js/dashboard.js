import { projects, profile } from './project-manager.js';
import { calculateBudget } from './budget-calculator.js';
import { $, make, button, rupees } from './dom.js';

const status = $('#dash-status'), form = $('#profile');

// A damaged project must not break the whole dashboard
const estimate = project => {
  try {
    return calculateBudget(project.design).total;
  } catch {
    return null;
  }
};

const run = action => async () => {
  try {
    status.textContent = '';
    await action();
  } catch (error) {
    status.textContent = error.message;
  }
};

function card(project) {
  const total = estimate(project);
  const actions = make('p', {},
    make('a', { className: 'link', textContent: 'Open', href: `studio.html?project=${encodeURIComponent(project.id)}` }),
    button('Rename', run(async () => {
      const name = prompt('Project name', project.name);
      if (name === null) return;
      await projects.rename(project.id, name);
      await render();
    })),
    button('Duplicate', run(async () => {
      await projects.duplicate(project.id);
      await render();
    })),
    button('Delete', run(async () => {
      if (!confirm(`Delete "${project.name}"?`)) return;
      await projects.remove(project.id);
      await render();
    })));
  const { room, items } = project.design ?? {};
  return make('article', {},
    make('h3', { textContent: project.name }),
    make('p', { className: 'note', textContent: room ? `${room.width} × ${room.length} m · ${items.length} items · ${new Date(project.updated).toLocaleDateString('en-GB')}` : 'Damaged project' }),
    make('p', { textContent: total === null ? 'Estimate unavailable' : `Estimate: ${rupees(total)}` }),
    actions);
}

async function render() {
  const all = await projects.list();
  const totals = all.map(estimate).filter(t => t !== null);
  const sum = totals.reduce((a, b) => a + b, 0);
  const stats = [['Projects', all.length], ['Items placed', all.reduce((s, p) => s + (p.design?.items?.length ?? 0), 0)],
    ['Total estimates', rupees(sum)], ['Average estimate', rupees(totals.length ? sum / totals.length : 0)]];
  $('#stats').replaceChildren(...stats.map(([label, value]) =>
    make('article', {}, make('p', { className: 'note', textContent: label }), make('p', { className: 'price', textContent: value }))));
  const empty = () => [make('p', { className: 'note', textContent: 'No saved projects yet.' })];
  $('#recent').replaceChildren(...(all.length ? all.slice(0, 3).map(card) : empty()));
  $('#saved').replaceChildren(...(all.length ? all.map(card) : empty()));
}

for (const [key, value] of Object.entries(profile.get())) if (form.elements[key]) form.elements[key].value = value;
form.addEventListener('submit', e => {
  e.preventDefault();
  run(async () => {
    profile.save(Object.fromEntries(new FormData(form)));
    status.textContent = 'Profile saved.';
  })();
});
run(render)();
