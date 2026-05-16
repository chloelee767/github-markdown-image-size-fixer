(() => {
  const UPLOADING_PATTERN = /!\[[^\]]*\]\(\s*\)/;
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');

  Object.defineProperty(HTMLTextAreaElement.prototype, 'value', {
    get() { return proto.get.call(this); },
    set(val) {
      proto.set.call(this, val);
      if (UPLOADING_PATTERN.test(val)) {
        console.log('[image-fixer injected] upload placeholder set on textarea:', this.id || this.name || '(no id/name)');
        this.dispatchEvent(new CustomEvent('image-fixer:upload-start', { bubbles: true }));
      }
    },
    configurable: true,
  });

  console.log('[image-fixer injected] prototype value setter patched');
})();
