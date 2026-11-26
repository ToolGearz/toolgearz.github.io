import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  site: 'https://toolgearz.online',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !pathname.startsWith('/demos/') &&
          !pathname.startsWith('/tools/') &&
          pathname !== '/portfolio/';
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});