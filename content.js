const DEBUG = false;
// Use log('plain string') for simple messages.
// Use log(() => `...${expr}`) when building the message involves expensive operations
// (e.g. JSON.stringify, large string interpolation) — the lambda is only called when DEBUG is true.
const log = DEBUG ? (msg) => console.log('[image-fixer]', typeof msg === 'function' ? msg() : msg) : () => {};

log('content script loaded');

const TARGET_WIDTH = 600;

// Matches an image link with an empty URL — GitHub's in-progress upload placeholder.
// Locale-independent since it matches markdown structure, not the human-readable text.
const UPLOADING_PATTERN = /!\[[^\]]*\]\(\s*\)/;

// Inject into the page's JS context so we can patch HTMLTextAreaElement.prototype.
// Content scripts run in an isolated world and cannot affect the page's prototype chain.
const script = document.createElement('script');
script.src = chrome.runtime.getURL('injected.js');
script.onload = () => script.remove();
(document.head ?? document.documentElement).appendChild(script);

function rewriteImageMarkdown(text) {
  // Format 1: ![desc](url =WxH)  — older GitHub style
  text = text.replace(
    /!\[([^\]]*)\]\(([^)]+?)\s+=\d+x\d+\)/g,
    `![$1]($2 =${TARGET_WIDTH}x)`
  );

  // Format 2: <img ...> with any attribute order
  text = text.replace(/<img\s[^>]*\/>/gi, (match) => {
    log(`regex matched img tag: ${match}`);
    if (!/width="\d+"/.test(match) || !/height="\d+"/.test(match)) {
      log('skipping — missing width or height attr');
      return match;
    }

    return match
      .replace(/\s*height="\d+"/, '')
      .replace(/width="\d+"/, `width="${TARGET_WIDTH}"`);
  });

  return text;
}

function observeEditor(editor) {
  let intervalId = null;

  const stopPolling = () => {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };

  const startPolling = () => {
    if (intervalId !== null) return;
    log('upload detected, polling for completion');
    const deadline = Date.now() + 60_000;

    intervalId = setInterval(() => {
      const current = editor.value;

      if (UPLOADING_PATTERN.test(current)) {
        if (Date.now() > deadline) {
          log('upload timed out');
          stopPolling();
        }
        return;
      }

      stopPolling();
      const rewritten = rewriteImageMarkdown(current);
      if (rewritten !== current) {
        log('rewrite applied');
        const sel = editor.selectionStart;
        editor.value = rewritten;
        editor.selectionStart = editor.selectionEnd = sel;
      } else {
        log('placeholder gone but no rewrite needed');
      }
    }, 250);
  };

  editor.addEventListener('image-fixer:upload-start', startPolling);
}

function attachToEditors() {
  const textareas = document.querySelectorAll('textarea');
  log(`attachToEditors: found ${textareas.length} textarea(s)`);
  textareas.forEach(el => {
    if (el.dataset.imageFixerAttached) return;
    el.dataset.imageFixerAttached = 'true';
    log(`attaching to textarea: ${el.id || el.name || '(no id/name)'}`);
    observeEditor(el);
  });
}

attachToEditors();
new MutationObserver(attachToEditors).observe(document.body, {
  childList: true,
  subtree: true,
});
