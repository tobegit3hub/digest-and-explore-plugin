(() => {
  const messagesEl = document.getElementById("messages");
  const userInput = document.getElementById("user-input");
  const sendBtn = document.getElementById("send-btn");
  const attachPageBtn = document.getElementById("attach-page-btn");
  const settingsBtn = document.getElementById("settings-btn");
  const pinBtn = document.getElementById("pin-btn");
  const closeBtn = document.getElementById("close-btn");
  const pageContentBar = document.getElementById("page-content-bar");
  const pageContentRemove = document.getElementById("page-content-remove");
  const settingsPanel = document.getElementById("settings-panel");
  const settingsBaseUrl = document.getElementById("settings-base-url");
  const settingsAuthToken = document.getElementById("settings-auth-token");
  const settingsModel = document.getElementById("settings-model");
  const settingsLanguage = document.getElementById("settings-language");
  const settingsSaveBtn = document.getElementById("settings-save-btn");
  const settingsStatus = document.getElementById("settings-status");

  let conversationHistory = [];
  let attachedPageContent = null;
  let isStreaming = false;

  // Auto-resize textarea
  userInput.addEventListener("input", () => {
    userInput.style.height = "auto";
    userInput.style.height = Math.min(userInput.scrollHeight, 120) + "px";
  });

  // Send on Enter (Shift+Enter for newline)
  userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  sendBtn.addEventListener("click", sendMessage);

  // Attach page content
  attachPageBtn.addEventListener("click", () => {
    if (attachedPageContent) {
      removePageContent();
    } else {
      window.parent.postMessage({ type: "getPageContent" }, "*");
    }
  });

  // Receive page content from content script
  window.addEventListener("message", (event) => {
    if (event.data && event.data.type === "pageContent") {
      attachedPageContent = event.data.data;
      pageContentBar.classList.remove("hidden");
      attachPageBtn.classList.add("active");
    }
  });

  // Remove page content
  pageContentRemove.addEventListener("click", removePageContent);

  function removePageContent() {
    attachedPageContent = null;
    pageContentBar.classList.add("hidden");
    attachPageBtn.classList.remove("active");
  }

  // Settings button — toggle inline panel
  settingsBtn.addEventListener("click", () => {
    const isHidden = settingsPanel.classList.toggle("hidden");
    settingsBtn.classList.toggle("active", !isHidden);
    if (!isHidden) {
      // Load current values when opening
      chrome.storage.sync.get(
        { baseUrl: "https://api.anthropic.com", authToken: "", model: "claude-sonnet-4-20250514", language: "" },
        (items) => {
          settingsBaseUrl.value = items.baseUrl;
          settingsAuthToken.value = items.authToken;
          settingsModel.value = items.model;
          settingsLanguage.value = items.language;
        }
      );
    }
    settingsStatus.textContent = "";
  });

  // Save settings
  settingsSaveBtn.addEventListener("click", () => {
    const baseUrl = settingsBaseUrl.value.trim() || "https://api.anthropic.com";
    const authToken = settingsAuthToken.value.trim();
    const model = settingsModel.value.trim() || "claude-sonnet-4-20250514";
    const language = settingsLanguage.value;

    if (!authToken) {
      settingsStatus.textContent = "API key is required.";
      settingsStatus.style.color = "#c33";
      return;
    }

    chrome.storage.sync.set({ baseUrl, authToken, model, language }, () => {
      settingsStatus.style.color = "#6b5e4f";
      settingsStatus.textContent = "Saved!";
      setTimeout(() => { settingsStatus.textContent = ""; }, 2000);
    });
  });

  // Pin button — starts pinned (active) by default
  pinBtn.classList.add("active");
  pinBtn.addEventListener("click", () => {
    pinBtn.classList.toggle("active");
    window.parent.postMessage({ type: "pinSidebar", pinned: pinBtn.classList.contains("active") }, "*");
  });

  // Close button
  closeBtn.addEventListener("click", () => {
    window.parent.postMessage({ type: "closeSidebar" }, "*");
  });

  // Build the final user prompt
  function buildUserContent(text) {
    if (!attachedPageContent) return text;

    return `${text}

---
Below is the content of the page I am currently browsing:

Title: ${attachedPageContent.title}
URL: ${attachedPageContent.url}

${attachedPageContent.content}`;
  }

  async function sendMessage() {
    const text = userInput.value.trim();
    if (!text || isStreaming) return;

    // Show user message (without the appended page content)
    appendMessage("user", text);
    userInput.value = "";
    userInput.style.height = "auto";

    // Build the actual prompt with page content appended
    const fullContent = buildUserContent(text);

    // Add to conversation history
    conversationHistory.push({ role: "user", content: fullContent });

    // Clear attached page content after sending
    removePageContent();

    // Load config
    const config = await getConfig();
    if (!config.authToken) {
      appendMessage("error", "Please configure your Anthropic API settings first. Click the gear icon.");
      return;
    }

    // Send to API
    isStreaming = true;
    sendBtn.disabled = true;
    const assistantMsgEl = appendMessage("assistant", "");

    try {
      const responseText = await callClaudeAPI(config, assistantMsgEl);
      if (responseText) {
        conversationHistory.push({ role: "assistant", content: responseText });
      }
    } catch (err) {
      appendMessage("error", `Error: ${err.message}`);
    } finally {
      isStreaming = false;
      sendBtn.disabled = false;
    }
  }

  function appendMessage(role, text) {
    const div = document.createElement("div");
    div.className = `message ${role}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  async function getConfig() {
    return new Promise((resolve, reject) => {
      chrome.storage.sync.get(
        { baseUrl: "https://api.anthropic.com", authToken: "", model: "claude-sonnet-4-20250514", language: "" },
        (items) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(items);
          }
        }
      );
    });
  }

  async function callClaudeAPI(config, msgEl) {
    const url = `${config.baseUrl.replace(/\/+$/, "")}/v1/messages`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.authToken,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 4096,
        ...(config.language ? { system: `Reply in ${config.language}` } : {}),
        messages: conversationHistory,
        stream: true
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMsg;
      try {
        const parsed = JSON.parse(errorBody);
        errorMsg = parsed.error?.message || errorBody;
      } catch {
        errorMsg = errorBody;
      }
      throw new Error(`API ${response.status}: ${errorMsg}`);
    }

    // Read SSE stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop(); // keep incomplete line

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const data = line.slice(6);
        if (data === "[DONE]") continue;

        try {
          const event = JSON.parse(data);
          if (event.type === "content_block_delta" && event.delta?.text) {
            fullText += event.delta.text;
            msgEl.textContent = fullText;
            messagesEl.scrollTop = messagesEl.scrollHeight;
          }
        } catch {
          // skip unparseable lines
        }
      }
    }

    // Flush remaining buffer
    buffer += decoder.decode();
    if (buffer.trim()) {
      const remaining = buffer.trim();
      if (remaining.startsWith("data: ") && remaining.slice(6) !== "[DONE]") {
        try {
          const event = JSON.parse(remaining.slice(6));
          if (event.type === "content_block_delta" && event.delta?.text) {
            fullText += event.delta.text;
            msgEl.textContent = fullText;
          }
        } catch {
          // skip
        }
      }
    }

    return fullText;
  }
})();
