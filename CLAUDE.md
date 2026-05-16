# GitHub Image Width Fixer

A minimal Chrome/Firefox browser extension that rewrites uploaded image tags in GitHub's markdown editor.

## What it does

When you drag-and-drop an image into a GitHub markdown editor, GitHub inserts something like:

    <img width="935" height="922" alt="image" src="https://github.com/user-attachments/assets/..." />

This extension rewrites it to:

    <img width="600" alt="image" src="https://github.com/user-attachments/assets/..." />

## Files

- `manifest.json` — Extension manifest (MV3, targets github.com)
- `content.js`
- `injected.js`
- `docs/DEVELOPMENT.md`: reason for the current approach, full history of approaches tried

