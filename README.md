# GitHub Image Width Fixer

A minimal Chrome browser extension that rewrites images uploaded to GitHub's markdown editor to a fixed width since the default is usually too large, and also removes the hardcoded height so it's easier to preserve aspect ratio when resizing.

When you drag-and-drop an image into a GitHub markdown editor, GitHub inserts:

```
<img width="935" height="922" alt="image" src="https://github.com/user-attachments/assets/..." />
```

This extension rewrites it to:

```
<img width="600" alt="image" src="https://github.com/user-attachments/assets/..." />
```

## Installation (Chrome, developer mode)

1. Clone or download this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the repository folder.
5. The extension is now active on `github.com`.

To update after pulling changes, click the refresh icon on the extension card in `chrome://extensions`.

## TODO

- [ ] Package the extension properly instead of relying on developer mode
- [ ] Test on Firefox
- [ ] Setting to configure width used
