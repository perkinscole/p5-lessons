// Display and reading preferences. These belong to each person's browser, not their account.
import { h, clear, modal, toast } from './ui.js';

const KEY = 'pixeltrail.settings';
const DEFAULTS = { mapFlat: false, lang: 'en', font: 'atkinson', theme: 'auto', editor: 'night', codeSize: 14, textSize: 100, spacing: 'normal', plainHeadings: false, wrap: false, readRate: 1, autoRead: false, gameSound: true, tiles: false };

let settings = { ...DEFAULTS };
try { settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { /* private mode: use defaults */ }

const listeners = new Set();
export const getSettings = () => settings;
/** Run fn now and whenever settings change. Returns a function that stops listening. */
export function onSettings(fn) {
  listeners.add(fn);
  fn(settings);
  return () => listeners.delete(fn);
}

export function applySettings() {
  const root = document.documentElement;
  if (settings.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = settings.theme;
  root.dataset.editor = settings.editor;
  if (settings.font === 'atkinson') delete root.dataset.font; else root.dataset.font = settings.font;
  root.lang = settings.lang === 'pt-BR' ? 'pt-BR' : 'en';
  root.dataset.spacing = settings.spacing;
  if (settings.plainHeadings) root.dataset.plainHeadings = 'true'; else delete root.dataset.plainHeadings;
  root.style.setProperty('--ui-scale', settings.textSize / 100);
  root.style.setProperty('--code-size', `${settings.codeSize}px`);
  listeners.forEach((fn) => fn(settings));
}

/** Change a setting from outside the Display panel. */
export const setSetting = (patch) => update(patch);

function update(patch) {
  settings = { ...settings, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) { /* still applies for this visit */ }
  applySettings();
}

// What a teacher can set for one student, and the choices offered. The same lists as the Display panel.
export const TEACHER_DISPLAY = [
  ['lang', 'Language', [['en', 'English'], ['pt-BR', 'Português (Brasil)']]],
  ['textSize', 'Text size', [[100, 'Normal'], [115, 'Large'], [130, 'Larger'], [150, 'Largest']]],
  ['font', 'Font', [['atkinson', 'Atkinson'], ['lexend', 'Lexend'], ['system', 'Plain'], ['rounded', 'Rounded']]],
  ['spacing', 'Line spacing', [['normal', 'Normal'], ['wide', 'Wide']]],
  ['theme', 'Theme', [['auto', 'Match their device'], ['light', 'Light'], ['dark', 'Dark'], ['contrast', 'High contrast']]],
  ['codeSize', 'Code size', [[14, 'Normal'], [17, 'Large'], [20, 'Larger'], [24, 'Largest']]],
  ['readRate', 'Reading speed', [[0.75, 'Slow'], [1, 'Normal'], [1.25, 'Fast']]],
  ['autoRead', 'Read each step aloud', [[false, 'Off'], [true, 'On']]],
  ['tiles', 'Build code with tiles', [[false, 'Off'], [true, 'On']]],
  ['plainHeadings', 'Plain headings', [[false, 'Off'], [true, 'On']]],
];
const FROM_KEY = 'pixeltrail.settings.from';

/**
 * Take the display settings a teacher set for this student. They are applied once each time the
 * teacher changes them (`at` is when), so the student can still adjust their own Display afterwards.
 * Returns true if the language changed, which needs the page drawn again.
 */
export function takeTeacherDisplay(display, at) {
  if (!display || !at || !Object.keys(display).length) return false;
  let seen = 0;
  try { seen = Number(localStorage.getItem(FROM_KEY)) || 0; } catch (_) { seen = 0; }
  if (at <= seen) return false;
  const langChanged = display.lang !== undefined && display.lang !== settings.lang;
  update(display);
  try { localStorage.setItem(FROM_KEY, String(at)); } catch (_) { /* then it is applied again next visit, which is harmless */ }
  return langChanged;
}

// Read aloud ---------------------------------------------------------------------------------------

const canSpeak = () => 'speechSynthesis' in window;
export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };

/** Lesson text is written with marks and code symbols. Say them the way a person would. */
export function forSpeech(text) {
  return String(text)
    .replace(/[*`]/g, '')
    .replace(/===/g, ' exactly equals ').replace(/!==/g, ' does not equal ')
    .replace(/&&/g, ' and ').replace(/\|\|/g, ' or ')
    .replace(/<=/g, ' at most ').replace(/>=/g, ' at least ')
    .replace(/\s+/g, ' ').trim();
}

// translate.js fills this in, so read aloud speaks the language on screen.
let speechTranslator = null;
export const setSpeechTranslator = (fn) => { speechTranslator = fn; };

export async function speak(text) {
  if (!canSpeak()) { toast('Read aloud is not available in this browser.', 'error'); return; }
  stopSpeaking();
  let words = forSpeech(text);
  const other = settings.lang !== 'en' && speechTranslator;
  if (other) { try { words = await speechTranslator(words); } catch (_) { /* read it in English */ } }
  const u = new SpeechSynthesisUtterance(words);
  if (other) u.lang = settings.lang;
  u.rate = settings.readRate;
  window.speechSynthesis.speak(u);
}

export const readButton = (getText, label = 'Read aloud') => h('button.read-btn', { type: 'button', 'aria-label': label, title: label, onclick: () => speak(getText()) }, '🔊');

// The panel ----------------------------------------------------------------------------------------

function choice(label, key, options) {
  const box = h('div.options', { role: 'radiogroup', 'aria-label': label });
  const draw = () => clear(box).append(...options.map(([value, text]) => h('button.item', {
    type: 'button', role: 'radio', 'aria-checked': settings[key] === value ? 'true' : 'false',
    onclick: () => { update({ [key]: value }); draw(); },
  }, text)));
  draw();
  return h('section.setting', h('h3.subhead', label), box);
}

function toggle(label, key) {
  return h('label.check', h('input', { type: 'checkbox', checked: settings[key], onchange: (e) => update({ [key]: e.target.checked }) }), h('span', label));
}

/** Changing language reloads the page, so every screen is drawn again in that language. */
function languageChoice() {
  return h('div.options', { role: 'radiogroup', 'aria-label': 'Language' }, [['en', 'English'], ['pt-BR', 'Português (Brasil)']].map(([value, text]) => h('button.item', {
    type: 'button', role: 'radio', 'aria-checked': settings.lang === value ? 'true' : 'false',
    onclick: () => { if (settings.lang !== value) { update({ lang: value }); location.reload(); } },
  }, text)));
}

export function openSettings() {
  modal((close) => h('div.stack.settings',
    h('h2', 'Display'),
    h('section.setting', { translate: 'no' }, h('h3.subhead', 'Language · Idioma'), languageChoice()),
    choice('Font', 'font', [['atkinson', 'Atkinson'], ['lexend', 'Lexend'], ['system', 'Plain'], ['rounded', 'Rounded']]),
    choice('Theme', 'theme', [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark'], ['contrast', 'High contrast']]),
    choice('Text size', 'textSize', [[100, 'Normal'], [115, 'Large'], [130, 'Larger'], [150, 'Largest']]),
    choice('Line spacing', 'spacing', [['normal', 'Normal'], ['wide', 'Wide']]),
    toggle('Use plain headings instead of the pixel font', 'plainHeadings'),
    choice('Code editor style', 'editor', [['night', 'Night'], ['day', 'Day'], ['soft', 'Soft'], ['contrast', 'High contrast']]),
    choice('Code size', 'codeSize', [[14, 'Normal'], [17, 'Large'], [20, 'Larger'], [24, 'Largest']]),
    toggle('Wrap long lines of code', 'wrap'),
    choice('Reading speed', 'readRate', [[0.75, 'Slow'], [1, 'Normal'], [1.25, 'Fast']]),
    toggle('Read each step aloud automatically', 'autoRead'),
    toggle('Build code with tiles: tap pieces into order, no typing', 'tiles'),
    toggle('Play sounds (games, chimes, and rewards)', 'gameSound'),
    h('div.row.end',
      h('button.btn', { type: 'button', onclick: () => speak('This is how read aloud sounds.') }, 'Test read aloud'),
      h('button.btn.primary', { type: 'button', onclick: close }, 'Done')),
  ));
}
