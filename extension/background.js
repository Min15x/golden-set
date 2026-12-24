import { mask } from './lib.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'question', title: 'Save as question', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'answer', title: 'Save as answer', contexts: ['selection'] });
  });
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

// Reads the selection with its line breaks. Chat widgets often sit in a frame from another
// site, which this extension has no access to. There, Chrome's own copy of the text is used.
async function readSelection(info, tab) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [info.frameId ?? 0] },
      func: () => String(getSelection()),
    });
    if (result?.result?.trim()) return result.result;
  } catch { /* no access to this frame */ }
  return info.selectionText ?? '';
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  // Opening the panel has to come first, while the click still counts as the user's action.
  chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
  const { text, found } = mask((await readSelection(info, tab)).trim());
  let site = '';
  try { site = new URL(tab.url ?? info.pageUrl).hostname; } catch { /* page without an address */ }
  await chrome.storage.session.set({ incoming: { field: info.menuItemId, text, found, site, at: Date.now() } });
});
