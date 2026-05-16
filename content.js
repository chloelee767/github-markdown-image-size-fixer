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
  let uploadPollTimer = null;

  const stopPolling = () => {
    if (uploadPollTimer !== null) {
      clearTimeout(uploadPollTimer);
      uploadPollTimer = null;
    }
  };

  const pollForUploadComplete = (deadline) => {
    const current = editor.value ?? editor.innerText;

    if (Date.now() > deadline) {
      console.log('[image-fixer] upload poll timed out');
      stopPolling();
      return;
    }

    if (UPLOADING_PATTERN.test(current)) {
      // Upload still in progress, keep waiting
      console.log('[image-fixer] upload in progress, waiting...');
      uploadPollTimer = setTimeout(() => pollForUploadComplete(deadline), 250);
      return;
    }

    // Placeholder is gone — upload finished (or was cancelled), try rewrite once
    stopPolling();
    const rewritten = rewriteImageMarkdown(current);
    if (rewritten !== current) {
      console.log('[image-fixer] rewrite applied');
      const sel = editor.selectionStart;
      editor.value = rewritten;
      editor.selectionStart = editor.selectionEnd = sel;
    } else {
      console.log('[image-fixer] upload finished but no rewrite needed');
    }
  };

  const handleInput = () => {
    const current = editor.value ?? editor.innerText;
    console.log('[image-fixer] input event fired on', editor.tagName, editor.id || '(no id)');
    console.log('[image-fixer] full value:', JSON.stringify(current));

    if (UPLOADING_PATTERN.test(current)) {
      // An upload just started — begin polling, replacing any existing poll
      stopPolling();
      console.log('[image-fixer] detected upload placeholder, starting poll');
      const deadline = Date.now() + 60_000;
      uploadPollTimer = setTimeout(() => pollForUploadComplete(deadline), 250);
    }
  };

  editor.addEventListener('input', handleInput);
}

function attachToEditors() {
  const textareas = document.querySelectorAll('textarea');
  console.log('[image-fixer] attachToEditors: found', textareas.length, 'textarea(s)');
  textareas.forEach(el => {
    if (el.dataset.imageFixerAttached) return;
    el.dataset.imageFixerAttached = 'true';
    console.log('[image-fixer] attaching to textarea:', el.id || el.className || el.name || '(no id/class/name)', el);
    observeEditor(el);
  });
}

attachToEditors();
new MutationObserver(attachToEditors).observe(document.body, {
  childList: true,
  subtree: true,
});
