# Digest and Explore

## Introduction

A Chrome extension that adds an AI chat sidebar powered by the Anthropic Claude API. Ask questions, get summaries, and explore ideas — all without leaving the page you're browsing. Optionally attach the current page's content to give Claude full context.

- **In-page sidebar** — opens as a resizable panel on the right side of any webpage.
- **Page content attachment** — one click to include the current page text in your prompt (up to 50k characters).
- **Streaming responses** — replies appear token-by-token via SSE.
- **Conversation history** — multi-turn chat within a session.
- **Pin mode** — pin the sidebar so it stays open as you navigate.
- **Configurable** — set your own API base URL, API key, and model from the options page.

## Installation

1. Clone or download this repository:
   ```bash
   git clone https://github.com/tobegit3hub/digest-and-explore-plugin.git
   ```
2. Open `chrome://extensions/` in Chrome.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the cloned directory.
5. The extension icon will appear in your toolbar.

## Configuration

Click the extension icon's context menu and choose **Options**, or go to `chrome://extensions/` and click **Details > Extension options**.

| Setting | Description | Default |
|---|---|---|
| `ANTHROPIC_BASE_URL` | Base URL for the Anthropic API | `https://api.anthropic.com` |
| `ANTHROPIC_AUTH_TOKEN` | Your Anthropic API key (`sk-ant-...`) | — |
| `ANTHROPIC_MODEL` | Model to use for chat | `claude-sonnet-4-20250514` |

You must provide a valid API key before the extension can work.

## Usage

1. Navigate to any webpage.
2. Click the **Digest and Explore** toolbar icon to open the sidebar.
3. (Optional) Click the attach button (page icon) to include the current page's content.
4. Type your question and press Enter or click Send.
5. Claude's response streams in real time.

## Development

No build step is required. After making code changes:

1. Go to `chrome://extensions/`.
2. Click the reload button on the extension card.
3. If you changed the content script, also refresh the target page.

## License

[Apache License 2.0](LICENSE)
