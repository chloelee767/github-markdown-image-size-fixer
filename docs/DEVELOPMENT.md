# Development Notes

This document explains why the extension is structured the way it is. The core problem — intercepting GitHub's programmatic textarea writes from a browser extension content script — turned out to be surprisingly tricky.

## The Core Problem

GitHub's markdown editor is a `<textarea>`. When you upload an image (e.g. by drag-and-drop), GitHub inserts image markdown into the textarea **asynchronously** after the upload completes. The extension needs to rewrite that markdown before the user sees it or submits the form.

This sounds simple, but there are two obstacles that make it hard:

1. **GitHub writes to the textarea programmatically** (via `.value =`), not through user input, so standard DOM events like `input` don't fire.
2. **Content scripts run in an isolated JavaScript world**, separate from the page's own JS context. This means you cannot observe or intercept what GitHub's code does using ordinary JS techniques.

## Approaches Tried

### Approach 1: `input` event listener with immediate rewrite

Listen for `input` events on textareas, then immediately run the regex substitution on `editor.value`.

**Why it failed:** The `input` event fires when the user *initiates* an upload (e.g. by dropping a file), but at that moment the textarea value is still whatever it was before — GitHub hasn't inserted the image markdown yet. The rewrite runs too early and finds nothing to change.

### Approach 2: Poll after every `input` event

After each `input` event, poll `editor.value` every 250ms for up to ~5 seconds, retrying the rewrite until it finds and rewrites image markdown.

**Why it failed:** This creates polling loops on every keystroke, not just on uploads. If the user types several characters before uploading an image, multiple overlapping polls are running. Each poll has a fixed attempt limit; by the time the upload actually completes and GitHub inserts the markdown, the relevant poll may have already expired.

### Approach 3: Detect the upload placeholder via `input` event, then poll

GitHub inserts a temporary placeholder `![...`()`]` (an image link with an empty URL) while the upload is in progress. The idea: only start polling when an `input` event contains this placeholder pattern, then poll until the placeholder is replaced with the real URL.

**Why it failed:** GitHub does **not** fire an `input` event when it programmatically sets `textarea.value`. The `input` event only fires for user-initiated changes. So the placeholder is inserted silently — the content script never sees the `input` event that would trigger polling.

### Approach 4: Override `.value` on the textarea instance using `Object.defineProperty`

Override the `value` property on the specific textarea DOM element using `Object.defineProperty`. When GitHub assigns to `.value`, the setter intercepts it, detects the placeholder, and starts polling.

**Why it failed:** Content scripts run in an **isolated world** — a separate JS context from the page. `Object.defineProperty` on an object in the content script context does not affect how the page's own JavaScript accesses the same object. When GitHub's code runs `textarea.value = ...`, it goes through the native prototype setter in the page's context, bypassing the content script's override entirely.

### Approach 5: Busy-poll while the textarea is focused

Poll `editor.value` every 250ms whenever the textarea is focused (start polling on `focus`, stop on `blur`).

**Why it was rejected:** This works, but it polls continuously for the entire time the user has the textarea focused — even when no upload is happening. That's wasteful for what is an infrequent operation.

## Final Approach: Inject a script into the page context

The solution splits responsibility between two files:

**`injected.js`** runs in the page's own JS context (injected via a `<script>` tag). Because it shares the page's context, it can patch `HTMLTextAreaElement.prototype.value`'s setter on the prototype itself. This means it intercepts *all* textarea value assignments, including those made by GitHub's code. When the upload placeholder pattern is detected, it dispatches a `CustomEvent('image-fixer:upload-start')` on the textarea element.

**`content.js`** injects `injected.js` into the page, then listens for `image-fixer:upload-start` DOM events on each textarea. When one arrives, it polls `editor.value` every 250ms until the placeholder is replaced by the final URL, then applies the rewrite.

Two subtleties make this work:

- **`CustomEvent` crosses the isolated-world boundary** because it's a DOM event dispatched on a real DOM node — not a JS object passed between contexts. The content script's `addEventListener` on the same node receives it normally.
- **`injected.js` must be listed in `web_accessible_resources`** in `manifest.json`. This is an MV3 requirement: only resources declared there can be served to the page via `chrome.runtime.getURL(...)`.

The result has zero overhead during normal typing. The prototype setter fires only when `.value` is assigned (not on every keypress), and the interval poll runs only during an active upload.


## References

- Original conversation transcript: <https://github.com/chloelee767/crs-files-backup/blob/bd04313380c4fba112a7d97464aae6eb6df10ee7/data/claude-code/projects/-Users-chloelee-Code-github-markdown-image-size-fixer/adfa8380-1798-46b4-8e69-945c2dec1bf7.jsonl>
