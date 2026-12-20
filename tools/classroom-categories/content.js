// Runs on classroom.google.com. While a run is on, it works on the assignment this tab was sent to:
// open its editor, choose the grade category, save, then go to the next link. It finds things by the
// words and roles a person sees ("Edit", "Grade category", "Save"), because Classroom's page has no
// stable names. If a step cannot be found it stops and says which, so nothing is clicked blindly.
(() => {
  if (window.__ptCategoryRun) return;
  window.__ptCategoryRun = true;
  const store = chrome.storage.local;
  const get = () => new Promise((r) => store.get(null, r));
  const set = (o) => new Promise((r) => store.set(o, r));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const words = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const say = async (line) => { const s = await get(); await set({ log: [...(s.log || []), line].slice(-200) }); };
  const press = (el) => {
    el.scrollIntoView({ block: 'center' });
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
  };
  // Wait until `find` gives something, checking a few times a second.
  const until = async (find, ms = 15000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { const got = find(); if (got) return got; await sleep(250); }
    return null;
  };
  const all = (sel) => [...document.querySelectorAll(sel)].filter(visible);
  const byText = (sel, re) => all(sel).find((el) => re.test(words(el)) || re.test(el.getAttribute('aria-label') || ''));

  // The control that holds the grade category on the edit page: the drop-down nearest the words "Grade category".
  const categoryControl = () => {
    const labelled = all('[aria-label]').find((el) => /grade category/i.test(el.getAttribute('aria-label')) && /listbox|combobox|button/.test(el.getAttribute('role') || '') );
    if (labelled) return labelled;
    const label = all('span, div, label, h2, h3').filter((el) => /^grade category$/i.test(words(el))).pop();
    if (!label) return null;
    let box = label.parentElement;
    for (let i = 0; i < 5 && box; i++, box = box.parentElement) {
      const drop = [...box.querySelectorAll('[role="listbox"], [role="combobox"], [aria-haspopup="listbox"], [aria-haspopup="true"], [aria-haspopup="menu"]')].find(visible);
      if (drop) return drop;
    }
    return null;
  };
  const openEditor = async () => {
    if (categoryControl()) return true;
    const direct = byText('[role="button"], button, a', /^edit( assignment)?$/i);
    if (direct) { press(direct); return !!(await until(categoryControl)); }
    const more = all('[role="button"][aria-label], button[aria-label]').find((el) => /more options|assignment options|^more$/i.test(el.getAttribute('aria-label')));
    if (!more) return false;
    press(more);
    const edit = await until(() => byText('[role="menuitem"], [role="option"]', /^edit$/i), 6000);
    if (!edit) return false;
    press(edit);
    return !!(await until(categoryControl));
  };

  const next = async (ok, note) => {
    const s = await get();
    const url = (s.queue || [])[s.at || 0] || location.href;
    await say(`${ok ? 'OK  ' : 'SKIP'} ${(s.at || 0) + 1}/${(s.queue || []).length} ${note}  ${url}`);
    const at = (s.at || 0) + 1;
    if (at >= (s.queue || []).length) { await set({ at, running: false, tries: 0 }); await say('Finished.'); return; }
    await set({ at, tries: 0 });
    location.href = s.queue[at];
  };
  const stop = async (why) => { await say(`STOPPED: ${why}`); await set({ running: false }); };

  const work = async () => {
    let s = await get();
    if (!s.running || !(s.queue || []).length) return;
    // A page that reloads over and over must not loop for ever.
    if ((s.tries || 0) >= 3) { await stop('this page was tried three times. Open it and look.'); return; }
    await set({ tries: (s.tries || 0) + 1 });
    const want = String(s.category || 'Classwork').trim();
    const same = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase() === want.toLowerCase();
    await sleep(1500);

    if (!(await openEditor())) { await stop('could not find Edit, or the Grade category box, on this page.'); return; }
    const control = categoryControl();
    if (same(words(control)) || [...control.querySelectorAll('[aria-selected="true"]')].some((o) => same(words(o)))) { await next(true, 'already set'); return; }
    press(control);
    const option = await until(() => all('[role="option"], [role="menuitem"], [role="menuitemradio"], li').find((o) => same(words(o))), 6000);
    if (!option) { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await next(false, `no category called "${want}" here`); return; }
    press(option);
    await sleep(600);
    const save = await until(() => all('[role="button"], button').find((b) => /^save$/i.test(words(b)) && b.getAttribute('aria-disabled') !== 'true' && !b.disabled), 6000);
    if (!save) { await stop('chose the category but could not find an enabled Save button.'); return; }
    s = await get();
    if (!s.running) return;
    press(save);
    // Saved when the editor has gone, or the Save button is greyed again.
    const done = await until(() => !categoryControl() || !all('[role="button"], button').some((b) => /^save$/i.test(words(b)) && b.getAttribute('aria-disabled') !== 'true' && !b.disabled), 15000);
    if (!done) { await stop('pressed Save but the editor did not close.'); return; }
    await sleep(800);
    await next(true, 'set');
  };
  work().catch((e) => stop(`an error: ${e && e.message}`));
})();
