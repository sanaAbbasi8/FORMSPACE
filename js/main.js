import { $, $$ } from './dom.js';
import { renderPlans } from './plans.js';

const menuBtn = $('.menu-btn'), menu = $('#menu');
const setMenu = open => {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => e.target.matches('a') && setMenu(false));

renderPlans($('#plans'));

$('#year').textContent = new Date().getFullYear();

if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.from('.hero-copy > *', { y: 24, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out' });
  $$('main section:not(.hero)').forEach(section => gsap.from(section.children, {
    y: 30, opacity: 0, duration: .8, stagger: .08, ease: 'power2.out',
    scrollTrigger: { trigger: section, start: 'top 80%', once: true }
  }));
}

const fail = el => el.innerHTML = '<p class="fallback">The 3D view could not load. Check your internet connection and that WebGL is enabled in your browser.</p>';
const tabs = $$('[data-space]');
let showcase;

async function start() {
  const hero = $('#hero-stage'), space = $('#space-stage');
  try {
    const { createViewer } = await import('./scene.js');
    for (const [el, options] of [[hero, { floating: true }], [space, { interactive: true }]]) {
      try {
        const viewer = createViewer(el, options);
        if (el === space) showcase = viewer;
      } catch (error) {
        console.error(error);
        fail(el);
      }
    }
  } catch (error) {
    console.error(error);
    [hero, space].forEach(fail);
  }
  tabs.forEach(tab => tab.disabled = !showcase);
}

tabs.forEach(tab => tab.addEventListener('click', () => {
  showcase.show(tab.dataset.space);
  tabs.forEach(t => t.setAttribute('aria-pressed', t === tab));
}));
start();
