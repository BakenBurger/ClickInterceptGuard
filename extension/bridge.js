// Isolated-world content script: relays decisions from the page-world hook to the service worker.
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.__cig !== true) return;
  try { chrome.runtime.sendMessage({ type: 'cig-decision', decision: e.data.decision, module: e.data.module }); } catch (_) {}
});
