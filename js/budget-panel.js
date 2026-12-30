import { calculateBudget, CATEGORIES } from './budget-calculator.js';
import { $, make, button, rupees } from './dom.js';

export function createBudgetPanel({ getDesign, setBudget }) {
  const root = $('#budget'), total = $('#budget-total');
  let shown = '';

  function change(key, patch) {
    const budget = { ...getDesign().budget };
    if (patch) budget[key] = { ...budget[key], ...patch };
    else delete budget[key];
    setBudget(budget);
    render();
  }

  function row(line) {
    const field = (name, text) => {
      const input = make('input', { type: 'number', min: 0, step: 'any', value: line[name] });
      input.onchange = () => change(line.key, input.valueAsNumber >= 0 ? { [name]: input.valueAsNumber } : {});
      return make('label', {}, text, input);
    };
    const title = make('strong', { textContent: line.label });
    const reset = line.edited ? button('Reset', () => change(line.key, null)) : make('span');
    return make('div', { className: 'budget-row' }, title, reset,
      field('quantity', `Qty (${line.unit})`), field('price', 'Unit price'), make('output', { textContent: rupees(line.total) }));
  }

  function render() {
    const { lines, subtotals, total: sum } = calculateBudget(getDesign());
    const next = JSON.stringify(lines);
    if (next === shown) return;
    shown = next;
    total.textContent = rupees(sum);
    root.replaceChildren(...CATEGORIES.map(category => make('section', {},
      make('h3', { textContent: `${category}: ${rupees(subtotals[category])}` }),
      ...lines.filter(l => l.category === category).map(row))));
  }

  return render;
}
