// Toggle sidebar when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.sendMessage(tab.id, { action: "toggleSidebar" });
});

// Handle messages from sidebar
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "openOptions") {
    chrome.runtime.openOptionsPage();
  }
});
