const PLANS = [
  ['Free', 'PKR 0', ['Limited projects', 'Basic furniture']],
  ['Pro', 'PKR 2,500<small>/month</small>', ['More projects', 'Advanced materials'], true],
  ['Business', 'PKR 7,500<small>/month</small>', ['Team collaboration', 'Professional reports']]
];

export function renderPlans(container) {
  container.innerHTML = PLANS.map(([name, price, features, featured]) => `
    <article class="${featured ? 'featured' : ''}"><h3>${name}</h3><p class="price">${price}</p>
      <ul>${features.map(f => `<li>${f}</li>`).join('')}</ul>
      <button class="btn ${featured ? '' : 'ghost'}" data-plan="${name}">Choose ${name}</button></article>`).join('') +
    '<dialog><p></p><form method="dialog"><button class="btn">Close</button></form></dialog>';
  const dialog = container.querySelector('dialog');
  container.querySelectorAll('[data-plan]').forEach(btn => btn.onclick = () => {
    dialog.firstChild.textContent = `Subscriptions are not open yet, so ${btn.dataset.plan} cannot be selected. No payment is taken.`;
    dialog.showModal();
  });
}
