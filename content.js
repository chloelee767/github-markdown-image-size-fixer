console.log('image fixer loaded');

const TARGET_WIDTH = 600;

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

function tryRewrite(editor, attempt) {
  const current = editor.value ?? editor.innerText;
  console.log(`[image-fixer] tryRewrite attempt ${attempt}, value (last 300 chars):`, current.slice(-300));

  const rewritten = rewriteImageMarkdown(current);
  if (rewritten !== current) {
    console.log('[image-fixer] rewrite applied on attempt', attempt);
    const sel = editor.selectionStart;
    editor.value = rewritten;
    editor.selectionStart = editor.selectionEnd = sel;
    return true;
  }
  return false;
}

function observeEditor(editor) {
  const handleInput = () => {
    console.log('[image-fixer] input event fired on', editor.tagName, editor.id || editor.className || '(no id/class)');

    // GitHub inserts the img tag asynchronously after upload, so poll for up to ~5s
    let attempt = 0;
    const poll = () => {
      attempt++;
      if (tryRewrite(editor, attempt)) return;
      if (attempt < 20) setTimeout(poll, 250);
      else console.log('[image-fixer] giving up after', attempt, 'attempts');
    };
    poll();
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
