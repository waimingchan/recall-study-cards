# Recall · Local study cards

Turn a selected passage into one editable question and answer. Study a fact, work through an example or explore a misconception. Save to Anki, Obsidian or both.

Recall is an independent Chrome extension. It ships with no AI model, account, paid subscription or server. It starts in local mode. An optional HTTPS provider can generate cards without a local model.

**Before using real notes**, read [Privacy](PRIVACY.md), [Security](SECURITY.md) and [Legal notices](LEGAL.md). Try a test deck and empty vault first. Keep backups. Generated answers can contain errors.

## Install

1. Download and extract the repository. Inspect the files before installing.
2. Open `chrome://extensions` in desktop Chrome. Enable Developer mode and choose **Load unpacked**. Select the **extension** directory. Keep that directory in place.
3. Open Recall and select **Connections**. Choose a generation option below. You can also type cards by hand.
4. Start Anki with AnkiConnect installed, or choose a dedicated Obsidian vault with the folder picker. Uncheck destinations you don't use. Chrome can ask for folder permission again.

### Local generation

Use a trusted local OpenAI-compatible server bound to 127.0.0.1. The available ports are 18088 for llama.cpp, 1234 for LM Studio and 11434 for Ollama. Ensure the server supports chat completions with structured JSON. For llama.cpp enter your own session key and model ID (defaults to recall). For the other servers choose Find models. A local server can itself forward requests elsewhere. Check its configuration and your model's license.

### Optional online generation

Under **Connections → Use your own AI API**, enter a full HTTPS Chat Completions endpoint, model ID and restricted API key. For example, the URL format is `https://api.example.com/v1/chat/completions`. This placeholder does not provide a service.

Check the exact hostname before accepting Chrome's permission prompt. Only use a provider that permits direct browser clients. Never use a shared, production or privileged key. Set an affordable spending cap with the provider. For providers requiring server-side secrets, use a trusted compatible gateway with short-lived credentials. Do not put secrets in a URL.

The endpoint must support bearer authorization, temperature, max_tokens, non-streaming Chat Completions and JSON text in choices[0].message.content. APIs that require another protocol, mandatory custom headers or a different token parameter may fail. No automatic paid retries or provider fallback. A timeout can still incur charges. Connecting configures access without making a test request. Try Generate with a harmless selection.

The key lasts for the Chrome session. **Disconnect** removes the configured provider and requests removal of its host permission. Check extension site access in Chrome if a permission remains after restart. No teaching examples are shared online unless separately enabled.

## Capture and study

- Select text on a regular page, right-click and choose **Make a study card with Recall**. In online mode, click Generate after reviewing. Simplify and Explain why send the draft for a rewrite. Undo restores the last answer.
- Excellent keeps a teaching example locally. Expand Teaching examples to remove one.
- The first tag suggests a category. Review the topic and parent deck. For example, Computer Science::Python maps to Recall/Computer Science/Python inside the chosen vault.
- Save clears the editor after all selected destinations succeed. Repeat saves for the same trimmed statement and level can overwrite generated fields and move the existing note. Put personal edits below the personal notes marker. Use a standard Basic note type with Front and Back fields. Do not remove the Recall ID tag or filename suffix.
- Profile displays saved cards by category. Expand Saved cards or select a category to browse. Theme controls colors and shortcut notices.
- Optional instant saving uses Control + Shift + 1, 2 or 3 on macOS. Assign shortcuts at `chrome://extensions/shortcuts` on other systems. Enable direct saving in Connections first. It bypasses review and writes to both apps, regardless of editor checkboxes. Online requests may incur charges. Use only with trusted content. Leave notices enabled to see failures.
- Source links are optional. Automatic capture is off by default. Inspect paths before saving.

## Development

No build step, analytics SDK or runtime dependencies. Run `node tests/release.mjs` with a recent Node.js release (22 or newer). Tests simulate the HTTPS provider and do not require real credentials. This project has not undergone an independent security audit.
