// The color mixer: three sliders for red, green and blue, the color they make, and the three
// numbers to type. The teacher asked for it where colors first become numbers (the end of t4 and
// the Monster Maker's "Mix a color"), so the numbers are something a student can see and steer.
// It asks the server for nothing and stores nothing.
import { h, modal, toast } from '../ui.js';

const PARTS = [['Red', 'r', '#e5484d'], ['Green', 'g', '#2f9e55'], ['Blue', 'b', '#3b6fe0']];
const clean = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0)));

/** start is [r, g, b]. onPick, if given, adds a button that hands the three numbers back. */
export function colorMixer(start = [120, 220, 90], { onPick, pickLabel = 'Use these numbers', command = 'fill' } = {}) {
  const now = { r: clean(start[0]), g: clean(start[1]), b: clean(start[2]) };
  const swatch = h('div.mixer-swatch', { role: 'img' });
  const code = h('code.mixer-code', { translate: 'no' });
  const numbers = () => `${now.r}, ${now.g}, ${now.b}`;
  const rows = PARTS.map(([label, key, tint]) => {
    const value = h('output.mixer-n', { translate: 'no' }, String(now[key]));
    const slider = h('input', { type: 'range', min: 0, max: 255, step: 1, value: now[key], 'aria-label': `${label}, 0 to 255`, style: `accent-color:${tint}` });
    slider.addEventListener('input', () => { now[key] = clean(slider.value); value.textContent = String(now[key]); show(); });
    return h('label.mixer-row', h('span.mixer-name', { style: `color:${tint}` }, label), slider, value);
  });
  function show() {
    const css = `rgb(${numbers()})`;
    swatch.style.background = css;
    swatch.setAttribute('aria-label', `The color ${numbers()}`);
    code.textContent = `${command}(${numbers()});`;
  }
  show();
  return h('div.mixer',
    h('div.mixer-top', swatch, h('div.mixer-rows', rows)),
    h('div.mixer-out', code, onPick && h('button.btn.small', { type: 'button', onclick: () => onPick([now.r, now.g, now.b], numbers()) }, pickLabel)));
}

/** The mixer in a pop-up, from a lesson's More menu. insert(text) puts the numbers at the cursor. */
export function openColorMixer(insert) {
  modal((close) => h('div.stack',
    h('h2', '🎨 Color mixer'),
    h('p', 'Slide to mix a color. The three numbers go inside ', h('code', 'fill( )'), ' or ', h('code', 'background( )'), '.'),
    colorMixer([120, 220, 90], insert ? { pickLabel: 'Put the numbers at my cursor', onPick: (_, text) => { insert(text); toast('Added to your code.'); close(); } } : {}),
    h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Close'))));
}
