import { defineConfig } from 'vite';
import { pageParts } from './src/content-html.js';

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

// Replaces {{name}}, {{about}} and so on in the HTML pages with your content.
const fillInContent = {
  name: 'fill-in-content',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/\{\{(\w+)\}\}/g, (_, part) => {
      if (!pageParts[part]) throw new Error(`Unknown page part {{${part}}}`);
      return pageParts[part]();
    }),
  },
};

export default defineConfig({
  plugins: [fillInContent],
  css: { postcss: { plugins: [dropInvalidHoverRule] } },
  build: { rolldownOptions: { input: ['index.html', 'plain.html'] } },
});
