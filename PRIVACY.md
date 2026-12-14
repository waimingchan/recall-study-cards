# Privacy notice

This version provides no developer-operated service, analytics, advertising, telemetry or account system. The extension processes data on your device and communicates with the applications and optional provider you configure. GitHub, Chrome and your other software apply their own policies.

| Action | Data flow |
| --- | --- |
| Open the editor or capture a selection | The selection and page URL can be held temporarily in Chrome session storage. The source field defaults to empty. Page paths may contain identifiers. Query strings and fragments are removed except selected video parameters. |
| Generate locally | Selection, teaching instructions and optionally a matching example go to the configured loopback model. Rewrites include the question, answer and selection context. |
| Enable an online provider | Each generation sends the selection and instructions to the configured HTTPS endpoint. Rewrites send the draft and context. One matching example is included only with separate consent. The request includes the provider key and may reveal network information such as your IP address. The separate source field, vault path, deck collection and other cards are not sent as provider context. Anything included in your own text can still be transmitted. |
| Save or browse | The front, back, tags and optional link go to AnkiConnect. Markdown notes also include the selection. Profile reads tagged Anki notes and scans Markdown under the selected folder's Recall subfolder. App sync, device backups and shared folders may make copies. Notices can show private paths on screen. |
| Remember preferences | Chrome local extension storage holds settings, examples and tag history. IndexedDB holds a directory handle. Session storage holds API keys, editor inputs and temporary drafts, including failed shortcut retries. This storage is not a separate encrypted vault. |

## Your choices

- Online processing is optional. Verify the endpoint, terms, fees, retention, training practices, processing locations and deletion controls before enabling it. A provider may log, retain or transfer data internationally. A local gateway can do the same.
- Never submit passwords, private keys, confidential code or personal data without proper authority. Avoid sensitive material even in local mode. Do not use on shared or managed systems without permission.
- Disconnect to stop future use of the configured provider. Disconnecting cannot recall transmitted data. Revoke keys with the provider. Remove examples individually in the editor. Restart Chrome fully to clear session data. To reset stored extension data, remove the extension and review browser site and directory permissions.
- Delete saved notes in each destination separately. Check synced devices, backups and provider logs independently. Contact the relevant service for its records. Removing the extension does not erase these copies.
- For questions about the extension, use the repository's issue tracker without posting private information. See SECURITY.md for sensitive reports.

## Permissions

Storage saves the preferences described above. Context menus, activeTab and scripting support user-triggered selection capture and notices. The loopback host permission covers 127.0.0.1. Extension policy limits local HTTP connections to the documented model ports and AnkiConnect on 8765. Optional HTTPS host access accommodates user-chosen providers. The extension requests the chosen host at connection time. Chrome host permission covers more than a single API path. Review granted sites periodically.
