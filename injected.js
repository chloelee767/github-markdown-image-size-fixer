(() => {
  const DEBUG = false;
  // Use log('plain string') for simple messages.
  // Use log(() => `...${expr}`) when building the message involves expensive operations
  // (e.g. JSON.stringify, large string interpolation) — the lambda is only called when DEBUG is true.
  const log = DEBUG ? (msg) => console.log('[image-fixer injected]', typeof msg === 'function' ? msg() : msg) : () => {};

  const UPLOADING_PATTERN = /!\[[^\]]*\]\(\s*\)/;
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');

  Object.defineProperty(HTMLTextAreaElement.prototype, 'value', {
    get() { return proto.get.call(this); },
    set(val) {
      proto.set.call(this, val);
      if (UPLOADING_PATTERN.test(val)) {
        log(`upload placeholder set on textarea: ${this.id || this.name || '(no id/name)'}`);
        this.dispatchEvent(new CustomEvent('image-fixer:upload-start', { bubbles: true }));
      }
    },
    configurable: true,
  });

  log('prototype value setter patched');
})();
