import '@fontsource-variable/space-grotesk';
import '@fontsource/space-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './style.css';
import { portfolio } from './portfolio.js';
import { createProjectDemo } from './project-demos.js';
import { createWorld } from './world.js';

const byId = id => document.getElementById(id);
const panel = byId('panel');
const content = byId('panel-content');
const start = byId('start');
const sound = byId('sound');
const status = byId('status');
const experience = byId('home');
const zone = byId('zone-prompt');
const zoneOpen = byId('zone-open');
const markerButtons = [...document.querySelectorAll('.station')];
const driveKeys = new Set(['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const keys = new Set();
const touchKeys = new Map();
let world;
let driving = false;
let nearby;
let priorFocus;
let audio;
let gain;
let engine;
let soundEnabled = false;
let speed = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showSection(id) {
  const section = portfolio[id];
  if (!section) return;
  if (!panel.open) priorFocus = document.activeElement;
  byId('panel-kicker').textContent = section.kicker;
  byId('panel-title').textContent = section.title;
  content.replaceChildren();
  for (const paragraph of section.paragraphs ?? [section.description]) content.append(element('p', paragraph));

  if (section.projects) {
    const filters = element('div', '', 'project-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Filter projects');
    const groups = [...new Set(section.projects.map(project => project.group))];
    const list = element('div', '', 'projects');
    for (const group of ['All', ...groups]) {
      const filter = element('button', group, 'demo-button');
      filter.type = 'button';
      filter.setAttribute('aria-pressed', String(group === 'All'));
      filter.addEventListener('click', () => {
        for (const button of filters.children) button.setAttribute('aria-pressed', String(button === filter));
        for (const card of list.children) {
          card.hidden = group !== 'All' && card.dataset.group !== group;
          if (card.hidden) card.open = false;
        }
      });
      filters.append(filter);
    }
    for (const project of section.projects) {
      const card = element('details', '', 'project');
      card.name = 'selected-projects';
      card.dataset.project = project.demo ?? '';
      card.dataset.group = project.group;
      const summary = element('summary');
      const icon = element('span', project.icon, 'project-icon');
      icon.style.setProperty('--project-color', project.color);
      icon.setAttribute('aria-hidden', 'true');
      const label = element('span', project.name);
      label.append(element('small', project.category));
      summary.append(icon, label);
      card.append(summary, element('p', project.description));
      if (project.highlights?.length) {
        const highlights = element('ul', '', 'project-highlights');
        for (const highlight of project.highlights) highlights.append(element('li', highlight));
        card.append(highlights);
      }
      if (project.demo) card.append(createProjectDemo(project.demo));
      if (project.link) {
        const link = element('a', project.link.label, 'demo-button source-link');
        link.href = project.link.url;
        card.append(link);
      }
      list.append(card);
    }
    content.append(filters, list);
  }
  if (section.background) {
    const background = element('div', '', 'background');
    for (const item of section.background) {
      const block = element('section');
      block.append(element('h3', item.title), element('p', item.text));
      background.append(block);
    }
    content.append(background);
  }
  if (section.skills) {
    const tags = element('ul', '', 'tags');
    for (const skill of section.skills) tags.append(element('li', skill));
    content.append(tags);
  }
  if (section.links) {
    const links = element('div', '', 'contact-links');
    for (const contact of section.links) {
      const link = element('a', contact.label, 'primary contact-link');
      link.href = contact.url;
      links.append(link);
    }
    content.append(links);
  }
  if (id === 'about') {
    const projects = element('button', 'Explore my projects', 'primary');
    projects.type = 'button';
    projects.addEventListener('click', () => showSection('work'));
    content.append(projects);
  }
  clearInput();
  updateSound(0);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  byId('close').focus();
}

function clearInput() {
  keys.clear();
  touchKeys.clear();
}

function setStatus(label) {
  if (status.textContent !== label) status.textContent = label;
}

function setDriving(value) {
  driving = value;
  experience.classList.toggle('is-driving', value);
  byId('touch-controls').hidden = !value;
  if (!value) {
    clearInput();
    zone.hidden = true;
    nearby = undefined;
    markerButtons.forEach(button => button.classList.remove('is-near'));
    updateSound(0);
  }
  setStatus(value ? 'ROVER READY' : 'ROVER STANDING BY');
}

function resetRover() {
  if (!world) return;
  setDriving(false);
  world.reset();
}

function updateSound(value) {
  speed = value;
  if (!audio) return;
  gain.gain.setTargetAtTime(soundEnabled && value > 0.1 ? 0.013 + value * 0.0014 : 0, audio.currentTime, 0.075);
  engine.frequency.setTargetAtTime(42 + value * 5, audio.currentTime, 0.075);
}

sound.addEventListener('click', async () => {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    engine = audio.createOscillator();
    gain = audio.createGain();
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    engine.type = 'triangle';
    gain.gain.value = 0;
    engine.connect(filter).connect(gain).connect(audio.destination);
    engine.start();
  }
  soundEnabled = !soundEnabled;
  sound.setAttribute('aria-pressed', String(soundEnabled));
  byId('sound-state').textContent = soundEnabled ? 'Sound on' : 'Sound off';
  if (soundEnabled) await audio.resume();
  updateSound(speed);
});

document.querySelectorAll('[data-section]').forEach(button => {
  button.addEventListener('click', () => showSection(button.dataset.section));
});
byId('close').addEventListener('click', () => panel.close());
panel.addEventListener('click', event => {
  if (event.target === panel) {
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right) panel.close();
  }
});
panel.addEventListener('close', () => {
  if (priorFocus?.isConnected) priorFocus.focus();
});
zoneOpen.addEventListener('click', () => { if (nearby) showSection(nearby); });

start.addEventListener('click', () => {
  if (world) {
    setDriving(true);
    start.blur();
  } else {
    showSection('work');
  }
});
byId('reset').addEventListener('click', resetRover);
document.querySelector('.brand').addEventListener('click', resetRover);

function normalizedKey(key) {
  return key.length === 1 ? key.toLowerCase() : key;
}
window.addEventListener('keydown', event => {
  if (!world || panel.open || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = normalizedKey(event.key);
  if (driveKeys.has(key)) {
    event.preventDefault();
    if (!driving) setDriving(true);
    keys.add(key);
  } else if (key === 'e' && nearby && !event.repeat) {
    showSection(nearby);
  } else if (key === 'Escape' && driving) {
    resetRover();
  }
});
window.addEventListener('keyup', event => keys.delete(normalizedKey(event.key)));
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });

for (const button of document.querySelectorAll('[data-drive]')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchKeys.set(event.pointerId, button.dataset.drive);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(name, event => touchKeys.delete(event.pointerId));
  }
}

try {
  world = createWorld(byId('world'), {
    getKeys: () => panel.open ? new Set() : new Set([...keys, ...touchKeys.values()]),
    isDriving: () => driving,
    onApproach(id) {
      nearby = id;
      zone.hidden = !id;
      for (const button of markerButtons) button.classList.toggle('is-near', button.dataset.section === id);
      if (id) zoneOpen.replaceChildren(element('kbd', 'E'), document.createTextNode(' Open ' + (id === 'work' ? 'projects' : id)));
    },
    onMotion(value) {
      setStatus(value > 0.25 ? 'ROVER IN MOTION' : 'ROVER READY');
      updateSound(panel.open ? 0 : value);
    },
    onLabels(labels) {
      for (const button of markerButtons) {
        const [x, y] = labels[button.dataset.section];
        button.style.left = Math.round(x) + 'px';
        button.style.top = Math.round(y) + 'px';
      }
    },
  });
  byId('station-labels').hidden = false;
} catch (error) {
  console.warn('Unable to render the 3D outpost.', error);
  byId('fallback').hidden = false;
  byId('reset').hidden = true;
  document.querySelector('.drive-help').hidden = true;
  byId('world').replaceChildren();
  setStatus('PORTFOLIO ONLINE');
  start.textContent = 'View selected work';
}
