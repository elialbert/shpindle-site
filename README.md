# shpindle-site

Static one-page marketing site for [shpindle.com](https://shpindle.com), served by Cloudflare Workers static assets.

## Layout

```text
.
├── wrangler.jsonc      # Cloudflare Workers static assets config (serves public/)
└── public/
    ├── index.html      # Single-page semantic HTML (zero build step, no external assets)
    ├── phone.js        # Pointer and keyboard paging for the three-page reader demo
    ├── style.css       # Paper-and-ink styles with prefers-color-scheme dark mode
    └── favicon.svg     # Temporary flat drop spindle mark
```

## Local preview

Serve `public/` with any static HTTP server, for example:

```sh
python3 -m http.server 8000 --directory public
```

Or preview with Wrangler:

```sh
npx wrangler dev
```

## Deploy

Deploy to Cloudflare Workers static assets with:

```sh
npx wrangler deploy
```

Deploys automatically from `main` via Cloudflare Workers Builds.
