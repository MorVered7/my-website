import { defineConfig } from 'vite';

// 98.css has one rule with an old spelling that browsers ignore and that stops
// the production build, so leave that rule out.
const dropInvalidHoverRule = {
  postcssPlugin: 'drop-invalid-hover-rule',
  AtRule: {
    media(rule) {
      if (rule.params === '(not(hover))') rule.remove();
    },
  },
};

export default defineConfig({
  css: { postcss: { plugins: [dropInvalidHoverRule] } },
});
