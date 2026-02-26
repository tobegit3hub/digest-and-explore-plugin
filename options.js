const baseUrlInput = document.getElementById("base-url");
const authTokenInput = document.getElementById("auth-token");
const modelInput = document.getElementById("model");
const languageInput = document.getElementById("language");
const saveBtn = document.getElementById("save-btn");
const statusEl = document.getElementById("status");

// Load saved settings
chrome.storage.sync.get(
  { baseUrl: "https://api.anthropic.com", authToken: "", model: "claude-sonnet-4-20250514", language: "" },
  (items) => {
    baseUrlInput.value = items.baseUrl;
    authTokenInput.value = items.authToken;
    modelInput.value = items.model;
    languageInput.value = items.language;
  }
);

saveBtn.addEventListener("click", () => {
  const baseUrl = baseUrlInput.value.trim() || "https://api.anthropic.com";
  const authToken = authTokenInput.value.trim();
  const model = modelInput.value.trim() || "claude-sonnet-4-20250514";
  const language = languageInput.value;

  if (!authToken) {
    showStatus("Please enter your API key", "error");
    return;
  }

  chrome.storage.sync.set({ baseUrl, authToken, model, language }, () => {
    if (chrome.runtime.lastError) {
      showStatus("Failed to save: " + chrome.runtime.lastError.message, "error");
    } else {
      showStatus("Settings saved successfully", "success");
    }
  });
});

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = type;
  setTimeout(() => {
    statusEl.className = "hidden";
  }, 3000);
}
