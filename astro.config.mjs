import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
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
    react(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !pathname.startsWith('/demos/') &&
          (!pathname.startsWith('/tools/') || pathname === '/tools/moving-truck-fuel-cost-calculator/') &&
          pathname !== '/portfolio/';
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});