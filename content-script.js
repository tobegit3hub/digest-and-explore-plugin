(() => {
  let sidebarFrame = null;
  let resizeHandle = null;
  let sidebarWidth = 30; // percentage of viewport width
  let messageListener = null;
  let isPinned = true;
  const MIN_WIDTH_PCT = 10;
  const MAX_WIDTH_PCT = 80;

  function createSidebar() {
    // Container for resize handle + iframe
    const container = document.createElement("div");
    container.id = "digest-explore-container";
    container.style.cssText = `
      position: fixed;
      top: 0;
      right: 0;
      width: ${sidebarWidth}%;
      height: 100vh;
      z-index: 2147483647;
      display: flex;
      flex-direction: row;
    `;

    // Resize handle
    resizeHandle = document.createElement("div");
    resizeHandle.id = "digest-explore-resize";
    resizeHandle.style.cssText = `
      width: 4px;
      height: 100%;
      cursor: col-resize;
      background: #e8e2d9;
      flex-shrink: 0;
    `;
    resizeHandle.addEventListener("mouseenter", () => {
      resizeHandle.style.background = "#d4a574";
    });
    resizeHandle.addEventListener("mouseleave", () => {
      if (!isResizing) resizeHandle.style.background = "#e0e0e0";
    });

    // Iframe
    sidebarFrame = document.createElement("iframe");
    sidebarFrame.id = "digest-explore-iframe";
    sidebarFrame.src = chrome.runtime.getURL("sidebar.html");
    sidebarFrame.style.cssText = `
      flex: 1;
      height: 100%;
      border: none;
      background: #faf7f2;
    `;

    container.appendChild(resizeHandle);
    container.appendChild(sidebarFrame);
    document.body.appendChild(container);

    // Shrink page content when pinned
    if (isPinned) {
      document.body.style.marginRight = `${sidebarWidth}%`;
    }

    setupResize(container);
    setupMessaging();
  }

  function removeSidebar() {
    const container = document.getElementById("digest-explore-container");
    if (container) {
      container.remove();
      document.body.style.marginRight = "";
    }
    // Clean up message listener
    if (messageListener) {
      window.removeEventListener("message", messageListener);
      messageListener = null;
    }
    sidebarFrame = null;
    resizeHandle = null;
  }

  let isResizing = false;

  function setupResize(container) {
    resizeHandle.addEventListener("mousedown", (e) => {
      isResizing = true;
      e.preventDefault();

      const overlay = document.createElement("div");
      overlay.id = "digest-explore-overlay";
      overlay.style.cssText = `
        position: fixed;
        top: 0; left: 0;
        width: 100%; height: 100%;
        z-index: 2147483647;
        cursor: col-resize;
      `;
      document.body.appendChild(overlay);

      const onMouseMove = (e) => {
        const vw = window.innerWidth;
        let newWidthPct = ((vw - e.clientX) / vw) * 100;
        newWidthPct = Math.max(MIN_WIDTH_PCT, Math.min(MAX_WIDTH_PCT, newWidthPct));
        sidebarWidth = newWidthPct;
        container.style.width = `${newWidthPct}%`;
        if (isPinned) {
          document.body.style.marginRight = `${newWidthPct}%`;
        }
      };

      const onMouseUp = () => {
        isResizing = false;
        if (resizeHandle) resizeHandle.style.background = "#e0e0e0";
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        const overlay = document.getElementById("digest-explore-overlay");
        if (overlay) overlay.remove();
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    });
  }

  function setupMessaging() {
    // Listen for messages from the sidebar iframe
    messageListener = (event) => {
      if (!sidebarFrame) return;
      if (event.data && event.data.type === "getPageContent") {
        const pageContent = document.body.innerText;
        const pageTitle = document.title;
        const pageUrl = window.location.href;
        sidebarFrame.contentWindow.postMessage({
          type: "pageContent",
          data: {
            title: pageTitle,
            url: pageUrl,
            content: pageContent.substring(0, 50000) // limit to 50k chars
          }
        }, "*");
      }
      if (event.data && event.data.type === "pinSidebar") {
        isPinned = event.data.pinned;
        if (isPinned) {
          document.body.style.marginRight = `${sidebarWidth}%`;
        } else {
          document.body.style.marginRight = "";
        }
      }
      if (event.data && event.data.type === "closeSidebar") {
        removeSidebar();
      }
    };
    window.addEventListener("message", messageListener);
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "toggleSidebar") {
      if (sidebarFrame) {
        removeSidebar();
      } else {
        createSidebar();
      }
    }
  });
})();
