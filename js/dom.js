export const $ = (s, root = document) => root.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};
export const button = (text, onclick, className = 'link') => make('button', { type: 'button', textContent: text, onclick, className });
export const rupees = value => `PKR ${Math.round(value).toLocaleString('en-PK')}`;
