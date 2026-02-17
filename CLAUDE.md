# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Digest and Explore is a Chrome Extension (Manifest V3) that provides an AI chat sidebar powered by the Anthropic Claude API. Users can chat with Claude while browsing and optionally attach the current page's content to their prompt for context.

## Development

No build step. Load as an unpacked Chrome extension:
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select this directory

After code changes, click the reload button on the extension card in `chrome://extensions/`. Content script changes also require refreshing the target page.

## Architecture

The extension has three execution contexts that communicate via message passing:

- **background.js** — Service worker. Handles extension icon clicks (sends `toggleSidebar` to content script) and forwards `openOptions` messages to open the settings page.
- **content-script.js** — Injected into every page. Creates/removes a fixed-position sidebar container with a resizable iframe. Bridges page content extraction between the host page and the sidebar iframe via `window.postMessage`.
- **sidebar.html/js** — Runs inside the iframe. Contains the chat UI, manages conversation history, and makes streaming API calls directly to the Anthropic Messages API (`/v1/messages` with SSE).
- **options.html/js** — Settings page for `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, and `ANTHROPIC_MODEL`. Persisted via `chrome.storage.sync`.

### Message flow

1. Icon click → background sends `toggleSidebar` → content script creates/removes sidebar iframe
2. User clicks attach → sidebar posts `getPageContent` to parent → content script reads `document.body.innerText` (truncated to 50k chars) → posts `pageContent` back to sidebar iframe
3. User sends message → sidebar.js calls Claude API directly with `anthropic-dangerous-direct-browser-access` header → streams response via SSE

### DOM element IDs in content script

The content script injects elements with IDs prefixed `digest-explore-` (`digest-explore-container`, `digest-explore-resize`, `digest-explore-iframe`, `digest-explore-overlay`). Keep this prefix consistent when adding new injected elements.

### Configuration defaults

- Base URL: `https://api.anthropic.com`
- Model: `claude-sonnet-4-20250514`
- These defaults appear in both `options.js` and `sidebar.js` (`getConfig` function). Keep them in sync.
