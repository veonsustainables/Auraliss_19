import { defineConfig } from 'astro/config';

// GitHub Pages serves the repository at /<name>/. The workflow sets SITE_BASE for that build; locally the site stays at the root.
export default defineConfig({
  site: 'https://veonsustainables.github.io',
  base: process.env.SITE_BASE || '/',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Phones that are a few years old get the names their browser knows, such as -webkit-backdrop-filter for iPhones before iOS 18.
  vite: { build: { cssTarget: ['chrome111', 'firefox114', 'safari16.4', 'ios16.4'] } },
});
