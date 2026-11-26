# ToolGearz

ToolGearz is a focused directory of free AI generators and browser-based utilities. The homepage and `/free-online-tools/` link directly to each tool page, generated from the registry at [`src/data/tools.ts`](./src/data/tools.ts). Tool slugs are based on their descriptive titles; legacy `/tools/<id>` routes redirect to the new URLs. The site uses Astro static output and is configured for `https://toolgearz.online`.

## Local development

```sh
npm install
npm run dev
```

AI generators that previously relied on a server-side Gemini endpoint are disabled because the site is statically hosted. Browser-based utilities continue to run locally.

## Adding a tool

Append a `Tool` object to [`src/data/tools.ts`](./src/data/tools.ts) with a unique `id`, title, description, category, and `type`.

- For AI-powered tools, set `type: 'ai'` and provide `systemPrompt`. Generation is currently disabled on static hosting; a secure server-side API must be configured before enabling it.
- For browser-only tools, set `type: 'client'` and select a supported `clientAction`. These tools run locally without API requests. Add a new `ClientAction` and handler in the tool page to support a new kind of utility.

The homepage search and category tabs, root-level tool routes, and sitemap use this registry. Legacy path redirects are in `public/_redirects`. The API only accepts configured AI tool IDs.

## Tool guides

Markdown guides belong under `src/content/blog/` and must select a valid `toolId` from the tool registry. Keep each guide focused on explaining, demonstrating, or troubleshooting that tool. Posts unrelated to the site's own tools are not part of this collection.

AI tool usage has a client-side limit of 10 generations per device per UTC day. This is a convenience limit stored in browser local storage, not a server-enforced quota.

## Build and deploy

```sh
npm run build
```

Cloudflare Pages build settings:

- Framework preset: Astro (or `None`)
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: `22.12.0` (also recorded in `.node-version`)
- Production branch: `main`

Connect the repository in Cloudflare Pages, then add `toolgearz.online` under the project’s **Custom domains**. Cloudflare will provision the required DNS record for the Pages project. Enable **Always Use HTTPS** in SSL/TLS edge certificates, and use **Full (strict)** SSL/TLS mode when an origin certificate is applicable. The static Pages origin itself uses Cloudflare-managed TLS.

The site URL, canonicals, sitemap, robots.txt, Open Graph URLs, and RSS links use the production domain. Submit `https://toolgearz.online/sitemap-index.xml` in Google Search Console after deployment.

The existing [GitHub Pages workflow](./.github/workflows/deploy.yml) still publishes the legacy host. Keep it until Cloudflare Pages is verified, then disable it if you no longer want that mirror updated. Cloudflare’s `public/_redirects` rules apply to Cloudflare Pages requests; they cannot issue redirects for the shared `toolgearz.github.io` hostname. The old host must provide its own redirect response for a host-level migration.
