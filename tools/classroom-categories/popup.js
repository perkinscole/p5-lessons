// The popup only keeps the list and starts or stops the run. content.js does the clicking.
const $ = (id) => document.getElementById(id);
const show = (s) => {
  const q = s.queue || [];
  $('state').textContent = s.running ? `Working on ${Math.min((s.at || 0) + 1, q.length)} of ${q.length}…` : q.length ? `Stopped at ${s.at || 0} of ${q.length}.` : 'Not started.';
  $('log').textContent = (s.log || []).join('\n');
  $('log').scrollTop = $('log').scrollHeight;
};
chrome.storage.local.get(null, (s) => { if (s.category) $('cat').value = s.category; if (!s.running && s.links) $('links').value = s.links; show(s); });
chrome.storage.onChanged.addListener(() => chrome.storage.local.get(null, show));
$('start').onclick = () => {
  const queue = $('links').value.split(/\s+/).map((x) => x.trim()).filter((x) => /^https:\/\/classroom\.google\.com\//.test(x));
  if (!queue.length) { $('state').textContent = 'Paste at least one classroom.google.com link.'; return; }
  const category = $('cat').value.trim() || 'Classwork';
  chrome.storage.local.set({ queue, at: 0, category, running: true, links: $('links').value, tries: 0, log: [`Started: ${queue.length} assignment(s), category "${category}".`] }, () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => chrome.tabs.update(tab.id, { url: queue[0] }));
  });
};
$('stop').onclick = () => chrome.storage.local.set({ running: false });
$('clear').onclick = () => chrome.storage.local.set({ log: [] });
