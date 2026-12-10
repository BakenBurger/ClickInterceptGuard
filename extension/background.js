// Counts neutralised clicks per tab and shows them on the toolbar badge.
const counts = {};
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!sender.tab || msg?.type !== 'cig-decision') return;
  const id = sender.tab.id;
  if (msg.decision === 'neutralise') {
    counts[id] = (counts[id] || 0) + 1;
    chrome.action.setBadgeBackgroundColor({ tabId: id, color: '#c62828' });
    chrome.action.setBadgeText({ tabId: id, text: String(counts[id]) });
  }
});
chrome.tabs.onRemoved.addListener((id) => delete counts[id]);
