# Security and responsible reporting

Report vulnerabilities privately through the repository's Security tab if available. If private reporting is unavailable, open an issue asking for a private contact channel without including sensitive details. Never post keys, private URLs, raw logs, personal notes or screenshots of sensitive content.

## Operating precautions

- Install only reviewed copies. This is a developer-mode extension. Review updates and requested permissions.
- Use a separate test vault and Anki profile first. Back up both. A directory grant covers the selected folder. Recall writes under Recall/ and may replace or relocate matching generated files. Concurrent changes by other software and partial saves can cause conflicts. Keep identifiers intact.
- Keep AnkiConnect and local model servers on loopback. Restrict allowed origins and avoid disabling authentication or exposing services to the network. This version expects standard AnkiConnect v6 on port 8765 without an API key. If your installation requires stronger access controls, leave Anki disabled rather than weaken them.
- Treat selections, model answers and examples as untrusted. Review generated code, links and output before saving. Do not execute generated code without independent review. Other plugins or templates may interpret text in unexpected ways. Disable automatic code execution and untrusted plugins in study vaults.
- Online keys are accessible to the running extension and anyone controlling the browser profile. Use a dedicated restricted key with a spending limit. Disconnect, revoke and rotate if exposed. Never commit credentials, personal vaults, browser profiles or model files.
- Automatic saving skips human review. Avoid it on sensitive pages. Disable notices during screen sharing. A failed write can leave a card in only one destination.

The included checks cover selected behaviors and cannot prove the absence of vulnerabilities.
