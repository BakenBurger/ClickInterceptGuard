// In simple words: this is the extension's "background" part (a service worker). It never touches web pages.
// Its only job: when hook.js blocks a click in a tab, add 1 to that tab's counter and show the number as a
// red badge on the TruthClick toolbar icon. Messages arrive here from bridge.js.
// Counts neutralised clicks per tab and shows them on the toolbar badge.
const counts = {};
// Runs every time bridge.js sends a message. Only 'neutralise' (blocked) decisions are counted; warnings are not.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!sender.tab || msg?.type !== 'cig-decision') return;
  const id = sender.tab.id;
  if (msg.decision === 'neutralise') {
    counts[id] = (counts[id] || 0) + 1;
    chrome.action.setBadgeBackgroundColor({ tabId: id, color: '#c62828' });
    chrome.action.setBadgeText({ tabId: id, text: String(counts[id]) });
  }
});
// When a tab is closed, forget its counter.
chrome.tabs.onRemoved.addListener((id) => delete counts[id]);
