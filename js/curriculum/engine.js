// Lesson engine: one source of truth for what a lesson teaches and what its answer is.
// Each step's `code` + `at` is both what students are shown and the edit that builds
// the lesson's solution, so instructions and the answer key can never drift apart.

const REGISTRY = new Map();

/** Register a lesson definition. See docs/ADDING_LESSONS.md for the format. */
export function lesson(def) {
  if (REGISTRY.has(def.id)) throw new Error(`Duplicate lesson id: ${def.id}`);
  REGISTRY.set(def.id, def);
  return def;
}

// Versions. A lesson that is rewritten while classes are using it gets a new `rev`, and the version
// before it moves to earlier.js with an id like t5@1. Work remembers the version it was started in,
// so a student carries on with the steps, checks and questions they know. Work with no version is
// the first one. Anything that reads a lesson for a piece of work uses workKey; anything about the
// lesson as it is today (the map, a title, the teacher's Lessons page) uses the plain id.
const EARLIER = new Map();
export function earlier(def) {
  if (!/^[a-z]\d{1,2}@\d+$/.test(def.id) || EARLIER.has(def.id)) throw new Error(`Bad earlier lesson: ${def.id}`);
  EARLIER.set(def.id, def);
  return def;
}
export const earlierLessons = () => [...EARLIER.values()];
export const baseId = (key) => String(key).split('@')[0];
export const lessonKey = (id, rev) => { const key = `${id}@${Number(rev) || 1}`; return EARLIER.has(key) ? key : id; };
export const workKey = (w) => lessonKey(w.lesson_id, w.rev);
/** The version to save with work on this lesson: t5 is the newest, t5@1 the first. */
export const revOf = (key) => Number(String(key).split('@')[1]) || (getLesson(key) || {}).rev || 1;

export const getLesson = (id) => REGISTRY.get(id) || EARLIER.get(id);
export const allLessons = () => [...REGISTRY.values()];

/** Remove comments so checks can't be satisfied by commented-out code. */
export function stripComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '"' || c === "'" || c === '`') {
      const start = i;
      i++;
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') i++;
        i++;
      }
      i++;
      out += src.slice(start, i);
    } else if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '/' && n === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

function lineBounds(src, idx) {
  const start = src.lastIndexOf('\n', idx) + 1;
  let end = src.indexOf('\n', idx);
  if (end === -1) end = src.length;
  return { start, end };
}

/** Find the index of the closing brace matching the first `{` at or after `from`. */
function matchingBrace(src, from) {
  let depth = 0;
  for (let i = src.indexOf('{', from); i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      i++;
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') i++;
        i++;
      }
    } else if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Apply one edit to source code. `at` is one of:
 *   { after: 'text' }    insert below the line containing text
 *   { before: 'text' }   insert above the line containing text
 *   { replace: 'text' }  swap that exact text for the code
 *   { endOf: 'text' }    insert just before the closing brace of the block opened after text
 *   { top: true }        insert at the very top
 *   { end: true }        append at the bottom
 */
export function applyEdit(src, code, at) {
  const need = (needle) => {
    const i = src.indexOf(needle);
    if (i === -1) throw new Error(`Anchor not found: ${JSON.stringify(needle)}`);
    return i;
  };
  if (at.top) return `${code}\n${src}`;
  if (at.end) return `${src.replace(/\s*$/, '')}\n\n${code}\n`;
  if (at.replace !== undefined) {
    const i = need(at.replace);
    return src.slice(0, i) + code + src.slice(i + at.replace.length);
  }
  if (at.after !== undefined) {
    const { end } = lineBounds(src, need(at.after));
    return `${src.slice(0, end)}\n${code}${src.slice(end)}`;
  }
  if (at.before !== undefined) {
    const { start } = lineBounds(src, need(at.before));
    return `${src.slice(0, start)}${code}\n${src.slice(start)}`;
  }
  if (at.endOf !== undefined) {
    const close = matchingBrace(src, need(at.endOf));
    if (close === -1) throw new Error(`No block after: ${at.endOf}`);
    const { start } = lineBounds(src, close);
    return `${src.slice(0, start)}${code}\n${src.slice(start)}`;
  }
  throw new Error(`Unknown edit position: ${JSON.stringify(at)}`);
}

/**
 * Where a step's code goes in the student's own code, as a line number, so the lesson can say
 * "new line after line 6". Matches the anchor's first line ignoring spaces, since students indent
 * their own way. Returns null when the student's code no longer has the anchor.
 *   { line, how }  how: 'after' | 'before' | 'replace' | 'top' | 'end'
 */
export function placeFor(src, at) {
  if (!at) return null;
  const lines = src.split('\n');
  const squash = (t) => t.replace(/\s+/g, '');
  const find = (needle) => {
    const first = squash(String(needle).split('\n')[0]);
    if (!first) return -1;
    return lines.findIndex((l) => squash(l).includes(first));
  };
  if (at.top) return { line: 1, how: 'top' };
  if (at.end) {
    let last = lines.length;
    while (last > 1 && !lines[last - 1].trim()) last--;
    return { line: last, how: 'end' };
  }
  if (at.replace !== undefined) { const i = find(at.replace); return i < 0 ? null : { line: i + 1, how: 'replace' }; }
  if (at.after !== undefined) {
    const i = find(at.after);
    if (i < 0) return null;
    // An anchor can span lines; the new code goes after its last line.
    const span = String(at.after).split('\n').length - 1;
    return { line: i + 1 + span, how: 'after' };
  }
  if (at.before !== undefined) { const i = find(at.before); return i < 0 ? null : { line: i + 1, how: 'before' }; }
  if (at.endOf !== undefined) {
    const i = find(at.endOf);
    if (i < 0) return null;
    const offset = lines.slice(0, i).reduce((a, l) => a + l.length + 1, 0);
    const close = matchingBrace(src, offset);
    if (close === -1) return null;
    return { line: src.slice(0, close).split('\n').length, how: 'before' };
  }
  return null;
}

/**
 * A step's code shown where it goes: a few of the student's own lines with the new ones among them.
 * The teacher found students pasted a block without knowing where it went, so the card shows the
 * place as a picture. Each row is { text, kind, n }: kind is 'old' (their line, with its line
 * number n), 'new' (to type) or 'gone' (the line a change replaces). Null when there is no one place.
 */
export function placedView(src, step) {
  if (!step || step.reveal || step.skeleton || typeof step.code !== 'string' || !step.at) return null;
  const place = placeFor(src, step.at);
  if (!place) return null;
  const lines = src.split('\n');
  const fresh = step.code.replace(/^\n+/, '').replace(/\n+$/, '').split('\n');
  const old = (from, to) => {
    const rows = [];
    for (let i = Math.max(0, from); i < Math.min(lines.length, to); i++) rows.push({ text: lines[i], kind: 'old', n: i + 1 });
    return rows;
  };
  const tidy = (rows, fromEnd) => { // no blank lines at the outer edge
    while (rows.length && !rows[fromEnd ? rows.length - 1 : 0].text.trim()) fromEnd ? rows.pop() : rows.shift();
    return rows;
  };
  const at = place.line - 1; // index of the line the place names
  let before; let after; let news = fresh.map((text) => ({ text, kind: 'new' }));
  if (place.how === 'replace') {
    // The new text takes the old line's indent, since a replace swaps only part of a line.
    const indent = lines[at].match(/^\s*/)[0];
    news = fresh.map((text) => ({ text: /^\s/.test(text) ? text : indent + text, kind: 'new' }));
    // Every line that goes is crossed out, not only the first.
    const span = String(step.at.replace).split('\n').length;
    before = [...old(at - 1, at), ...old(at, at + span).map((r) => ({ ...r, kind: 'gone' }))];
    after = old(at + span, at + span + 1);
  } else if (place.how === 'top') { before = []; after = old(0, 2); }
  else if (place.how === 'after' || place.how === 'end') { before = old(at - 1, at + 1); after = old(at + 1, at + 2); }
  else { before = old(at - 2, at); after = old(at, at + 1); }
  return [...tidy(before, false), ...news, ...tidy(after, true)];
}

/**
 * A step's code cut into tiles to tap into order, for building a line without typing. The teacher
 * asked for something like block code for students who find typing a barrier; tiles keep the real
 * code on screen. One list of tiles for each line that has code: a command keeps its "(", a number
 * keeps its comma, and a comment is one tile. Joined with no spaces they spell the line.
 */
/**
 * The functions in a file, for the editor's jump list: [{ name, line, params }] with line counted
 * from 1. Written `function name(...)` or `const name = (...) =>` / `= function`. It reads a line
 * at a time, so half-typed code still gives a list. A line inside a comment block is left out.
 */
export function outlineOf(src) {
  const out = [];
  let inBlock = false;
  String(src || '').split('\n').forEach((raw, i) => {
    let line = raw;
    if (inBlock) { const end = line.indexOf('*/'); if (end < 0) return; line = line.slice(end + 2); inBlock = false; }
    line = line.replace(/\/\*.*?\*\//g, '');
    const open = line.indexOf('/*');
    if (open >= 0) { inBlock = true; line = line.slice(0, open); }
    line = line.replace(/\/\/.*$/, '');
    const m = /^\s*(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)?/.exec(line)
      || /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:function\b[^(]*)?\(([^)]*)\)\s*(?:=>|\{)/.exec(line)
      || /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?()[A-Za-z_$][\w$]*\s*=>/.exec(line);
    if (m) out.push({ name: m[1], line: i + 1, params: (m[2] || '').trim() });
  });
  return out;
}

export function tilesFor(code) {
  return String(code || '').split('\n').filter((line) => line.trim()).map((line) => {
    const indent = line.match(/^\s*/)[0];
    const parts = line.trim().match(/\/\/.*|[A-Za-z_$][\w$.]*\(?|\d+(?:\.\d+)?|'[^']*'|"[^"]*"|[^\s\w'"]+/g) || [];
    const tiles = [];
    for (const p of parts) {
      // A comma, or a closing mark after a value, rides on the tile before it.
      if (tiles.length && /^[,;)\]]+[,;)\]{}]*$/.test(p) && !/[({[]$/.test(tiles[tiles.length - 1])) tiles[tiles.length - 1] += p;
      else tiles.push(p);
    }
    return { indent, tiles, line };
  });
}

/** The same tiles in a mixed order that is the same every time, never already in the right order. */
export function mixTiles(tiles, salt = 0) {
  const order = tiles.map((t, i) => ({ t, i, k: ((i + 1) * 7919 + salt * 104729 + t.length * 31) % 1009 })).sort((a, b) => a.k - b.k || a.i - b.i);
  for (let n = 0; n < order.length && order.every((o, k) => o.t === tiles[k]); n++) order.push(order.shift());
  return order.map((o) => ({ text: o.t, at: o.i }));
}

/** The code a lesson starts from when the student has no saved prior work. */
export function fallbackStarter(l, prevId, path) {
  if (l.starter !== undefined) return l.starter;
  if (!prevId) throw new Error(`${l.id} continues but has no previous lesson`);
  return buildSolution(prevId, path);
}

const solutionCache = new Map();
let previousOf = () => null;

/** Injected by graph.js so a lesson can find what it continues from on a given path. */
export function setPreviousResolver(fn) {
  previousOf = fn;
  solutionCache.clear();
}

/** Apply a step's starter skeleton: the structure, with TODOs for students to finish. */
export function applySkeleton(src, step) {
  return step.skeleton.reduce((code, e) => applyEdit(code, e.code, e.at), src);
}

/** Starter + every step's edit, in order: the complete working answer. */
export function buildSolution(id, path) {
  const key = `${id}:${path || ''}`;
  if (solutionCache.has(key)) return solutionCache.get(key);
  const src = buildThrough(id, path, Infinity);
  solutionCache.set(key, src);
  return src;
}

/** The working code after the first `count` steps. */
export function buildThrough(id, path, count) {
  const l = getLesson(id);
  if (!l) throw new Error(`Unknown lesson: ${id}`);
  let src = fallbackStarter(l, previousOf(id, path), path);
  for (const s of l.steps.slice(0, count)) {
    const edits = s.edits || (s.code !== undefined && s.at ? [{ code: s.code, at: s.at }] : []);
    for (const e of edits) {
      try {
        src = applyEdit(src, e.code, e.at);
      } catch (err) {
        throw new Error(`${id} / "${s.title}" (${path || 'no path'}): ${err.message}`);
      }
    }
  }
  return src;
}

/** Finished helper files the lesson chain has handed the student, after the first `count` steps. */
export function filesThrough(id, path, count = Infinity) {
  const l = getLesson(id);
  const prev = l.starter === undefined ? previousOf(id, path) : null;
  const files = prev ? filesThrough(prev, path) : {};
  for (const s of l.steps.slice(0, count)) if (s.provides) files[s.provides.name] = s.provides.code;
  return files;
}

/**
 * A check that a job is in a function of its own and that the function is called. It passes when
 * some function other than setup() and draw() has every one of `inside` in its body and its name is
 * called somewhere outside itself, whatever the student named it.
 */
export const inFunction = (...inside) => ({
  test(code) {
    const found = [...code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g)];
    return found.some((m) => {
      if (m[1] === 'setup' || m[1] === 'draw') return false;
      const close = matchingBrace(code, m.index);
      if (close === -1 || !inside.every((re) => re.test(code.slice(m.index + m[0].length, close)))) return false;
      const rest = code.slice(0, m.index) + code.slice(close + 1);
      return new RegExp(`(?<![\\w$])${m[1].replace(/\$/g, '\\$')}\\s*\\(`).test(rest);
    });
  },
});

/** Evaluate a step's checks against student code. Returns true when all pass. */
export function stepPasses(step, code) {
  if (!step.check) return true;
  const clean = stripComments(code);
  const checks = Array.isArray(step.check) ? step.check : [step.check];
  return checks.every((re) => re.test(clean));
}

export function checkSummary(l, code) {
  const results = l.steps.map((s) => stepPasses(s, code));
  return { results, passed: results.filter(Boolean).length, total: results.length };
}

const DOING = /^(Add|Replace|Write|Change|Make|Create|Press|Run|Use|Put|Click|Open|Try|Move|Draw|Show|Call|Give|Play|Pick|Set|Have|Cut|Delete|Comment|Keep|Talk|Sketch|Read|Ask|Wrap|Build|Start|Show|Reset|Test|Swap|Rearrange|Tune|Replay|Name|Finish|Choose|Look|Grab|Install|Spread|Place|Inside|Above|Below|Just|In |At the|Now use)\b/;

/**
 * Split a step's text into the one thing to do now, and the explanation to keep folded.
 * A step can set `brief` to say it by hand.
 */
export function briefOf(step) {
  const say = step.say || '';
  const sentences = say.split(/(?<=[.!?:])\s+(?=[A-Z`*])/).map((x) => x.trim()).filter(Boolean);
  if (step.brief) return { brief: step.brief, more: say };
  const doing = sentences.filter((x) => DOING.test(x.replace(/^\*+/, '')) && !x.startsWith('- '));
  const chosen = (doing.length ? doing : sentences).slice(doing.length ? -2 : 0, doing.length ? undefined : 1);
  const more = sentences.filter((x) => !chosen.includes(x)).join(' ');
  return { brief: chosen.join(' '), more };
}

/**
 * The code a step puts on its card: its `show` picture, its `code`, or, for a step made only of
 * `edits`, each piece in order. Undefined when the step has nothing to show.
 */
export function shownCode(step) {
  if (step.show !== undefined) return step.show;
  if (step.code !== undefined) return step.code;
  if (step.edits && step.edits.length) return step.edits.map((e) => String(e.code).replace(/^\n+/, '').replace(/\n+$/, '')).join('\n\n');
  return undefined;
}

/** Default rubric; a lesson may override with its own `rubric`. */
export const DEFAULT_RUBRIC = [
  { id: 'works', label: 'It runs', levels: ['Crashes or empty', 'Runs with errors', 'Runs as expected', 'Runs smoothly, no bugs found'] },
  { id: 'concept', label: 'Uses the concept', levels: ['Not used', 'Copied without changes', 'Used correctly', 'Used in a way of their own'] },
  { id: 'own', label: 'Made it their own', levels: ['No changes', 'Small changes', 'Clear personal choices', 'Finished a stretch goal, or more'] },
];
export const rubricFor = (l) => l.rubric || DEFAULT_RUBRIC;
