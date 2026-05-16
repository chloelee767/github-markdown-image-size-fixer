const TARGET_WIDTH = 600;

// Matches GitHub's inserted image markdown, e.g.:
// ![image](https://...  =1234x567)   ← older format
// <img width="1234" ...>             ← rich editor format
// ![image](url)                      ← plain (no rewrite needed, leave alone)

function rewriteImageMarkdown(text) {
  // Format 1: ![desc](url =WxH)  — older GitHub style
  text = text.replace(
    /!\[([^\]]*)\]\(([^)]+?)\s+=\d+x\d+\)/g,
    `![$1]($2 =${TARGET_WIDTH}x)`
  );

  // Format 2: <img ...> with any attribute order
  text = text.replace(/<img\s[^>]*\/>/gi, (match) => {
    // Only rewrite if it has both width and height (i.e. GitHub set explicit dimensions)
    if (!/width="\d+"/.test(match) || !/height="\d+"/.test(match)) return match;

    return match
      .replace(/\s*height="\d+"/, '')
      .replace(/width="\d+"/, `width="${TARGET_WIDTH}"`);
  });

  return text;
}

function observeEditor(editor) {
  let lastValue = editor.value ?? editor.innerText;

  const handleInput = () => {
    const current = editor.value ?? editor.innerText;
    const rewritten = rewriteImageMarkdown(current);
    if (rewritten !== current) {
      const sel = editor.selectionStart; // preserve cursor position
      editor.value = rewritten;
      // Restore cursor roughly (it'll be off by the chars removed, acceptable)
      editor.selectionStart = editor.selectionEnd = sel;
    }
    lastValue = editor.value ?? editor.innerText;
  };

  editor.addEventListener('input', handleInput);
}

function attachToEditors() {
  // GitHub uses both <textarea> and CodeMirror-style editors
  document
    .querySelectorAll('textarea')
    .forEach(el => {
      if (el.dataset.imageFixerAttached) return;
      el.dataset.imageFixerAttached = 'true';
      observeEditor(el);
    });
}

// Run on page load and watch for new editors (GitHub is a SPA)
attachToEditors();
new MutationObserver(attachToEditors).observe(document.body, {
  childList: true,
  subtree: true,
});
