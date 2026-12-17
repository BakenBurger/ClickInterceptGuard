// In simple words: hook.js runs in the PAGE's own JavaScript world (so it can see the page's scripts), but code
// there is not allowed to use Chrome extension features. This tiny file runs in the extension's own
// "isolated" world, where it CAN use them. hook.js posts a message on the page ({__cig: true, ...});
// this file picks it up and forwards it to background.js, which updates the badge counter.
// Isolated-world content script: relays decisions from the page-world hook to the service worker.
window.addEventListener('message', (e) => {
  // Ignore messages from other frames/windows and any message that is not from TruthClick.
  if (e.source !== window || !e.data || e.data.__cig !== true) return;
  try { chrome.runtime.sendMessage({ type: 'cig-decision', decision: e.data.decision, module: e.data.module }); } catch (_) {}
});
