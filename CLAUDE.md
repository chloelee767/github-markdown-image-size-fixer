# GitHub Image Width Fixer

A minimal Chrome/Firefox browser extension that intercepts GitHub's markdown editor
and rewrites uploaded image tags to a fixed width, removing the hardcoded height so
aspect ratio is preserved when resizing.

## What it does

When you drag-and-drop an image into a GitHub markdown editor, GitHub inserts something like:

    <img width="935" height="922" alt="image" src="https://github.com/user-attachments/assets/..." />

This extension rewrites it to:

    <img width="600" alt="image" src="https://github.com/user-attachments/assets/..." />

## Files

- `manifest.json` — Extension manifest (MV3, targets github.com)
- `content.js` — Content script that observes textarea input events and rewrites image tags
