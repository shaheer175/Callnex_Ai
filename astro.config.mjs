// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { lastmodFor } from './src/lib/lastmod.js';

// Static output for Cloudflare Pages. Backend lives in /functions (Pages Functions).
// build.format 'file' writes /medicare.html, which Cloudflare Pages serves at the clean URL /medicare (no trailing slash).
export default defineConfig({
  site: 'https://callnexai.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'never' },
  compressHTML: true,
  integrations: [
    sitemap({
      filter: (page) => !/\/(checkout|404)\/?$/.test(page) && !/\/admin/.test(page),
      serialize(item) {
        item.url = item.url.replace(/\/$/, '') || item.url;
        if (item.url === 'https://callnexai.com') item.url = 'https://callnexai.com/';
        const path = item.url.replace('https://callnexai.com', '') || '/';
        item.lastmod = lastmodFor(path);
        return item;
      },
    }),
  ],
});
