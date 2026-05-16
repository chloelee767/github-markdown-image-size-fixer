console.log('image fixer loaded');

const TARGET_WIDTH = 600;

// Matches an image link with an empty URL — GitHub's in-progress upload placeholder.
// Locale-independent since it matches markdown structure, not the human-readable text.
const UPLOADING_PATTERN = /!\[[^\]]*\]\(\s*\)/;

function rewriteImageMarkdown(text) {
  // Format 1: ![desc](url =WxH)  — older GitHub style
  text = text.replace(
    /!\[([^\]]*)\]\(([^)]+?)\s+=\d+x\d+\)/g,
    `![$1]($2 =${TARGET_WIDTH}x)`
  );

  // Format 2: <img ...> with any attribute order
  text = text.replace(/<img\s[^>]*\/>/gi, (match) => {
    console.log('[image-fixer] regex matched img tag:', match);
    if (!/width="\d+"/.test(match) || !/height="\d+"/.test(match)) {
      console.log('[image-fixer] skipping — missing width or height attr');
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
    console.log('[image-fixer] upload placeholder detected, polling for completion');
    const deadline = Date.now() + 60_000;

    intervalId = setInterval(() => {
      const current = editor.value ?? editor.innerText;

      if (UPLOADING_PATTERN.test(current)) {
        if (Date.now() > deadline) {
          console.log('[image-fixer] upload timed out');
          stopPolling();
        }
        return;
      }

      // Placeholder gone — upload finished or cancelled
      stopPolling();
      const rewritten = rewriteImageMarkdown(current);
      if (rewritten !== current) {
        console.log('[image-fixer] rewrite applied');
        const sel = editor.selectionStart;
        editor.value = rewritten;
        editor.selectionStart = editor.selectionEnd = sel;
      } else {
        console.log('[image-fixer] placeholder gone but no rewrite needed');
      }
    }, 250);
  };

  // Intercept programmatic .value = assignments so we catch GitHub's placeholder
  // insertion without any polling overhead during normal typing.
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  Object.defineProperty(editor, 'value', {
    get: () => proto.get.call(editor),
    set: (val) => {
      console.log('[image-fixer] setter intercepted, val (last 200):', JSON.stringify(String(val).slice(-200)));
      proto.set.call(editor, val);
      if (UPLOADING_PATTERN.test(val)) {
        startPolling();
      }
    },
  });

  // Also watch for input events as a cross-check
  editor.addEventListener('input', () => {
    const current = proto.get.call(editor);
    console.log('[image-fixer] input event, value (last 200):', JSON.stringify(current.slice(-200)));
  });
}

function attachToEditors() {
  const textareas = document.querySelectorAll('textarea');
  console.log('[image-fixer] attachToEditors: found', textareas.length, 'textarea(s)');
  textareas.forEach(el => {
    if (el.dataset.imageFixerAttached) return;
    el.dataset.imageFixerAttached = 'true';
    console.log('[image-fixer] attaching to textarea:', el.id || el.name || '(no id/name)', el);
    observeEditor(el);
  });
}

attachToEditors();
new MutationObserver(attachToEditors).observe(document.body, {
  childList: true,
  subtree: true,
});
