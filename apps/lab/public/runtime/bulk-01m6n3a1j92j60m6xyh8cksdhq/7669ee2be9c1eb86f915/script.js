import { Pane } from 'https://cdn.jsdelivr.net/npm/tweakpane@4.0.5/dist/tweakpane.min.js';
console.clear();

const config = {
  theme: 'system',
};
if (localStorage.getItem('theme') && ['light', 'dark', 'system'].includes(localStorage.getItem('theme'))) {
  config.theme = localStorage.getItem('theme');
}

const pane = new Pane();

document.documentElement.setAttribute('data-theme', config.theme);
pane.addBinding(config, 'theme', {
  options: {
    Dark: 'dark',
    Light: 'light',
    'System preferred': 'system',
  }
}).on('change', (event) => {
  if (event.value === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', event.value);
  }
  localStorage.setItem('theme', event.value);
});