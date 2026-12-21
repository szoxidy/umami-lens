# AGENTS.md — Umami Lens

## Project Purpose
Open-source, self-hostable Vue 3 + Vite + TypeScript analytics dashboard for Umami v3.x (`umamisoftware/umami:3.5+`).
Designed to completely replace the native Umami web UI while talking exclusively to Umami's official REST `/api/*` endpoints.

## Non-Negotiable Constraints
1. **Open-Source Neutrality**: Zero hardcoded personal domains, usernames, passwords, tokens, or `szoxidy.com` references anywhere in source, defaults, or tests. Anyone cloning the repo must be able to point it at their own Umami 3.x backend (or try `?demo=1` with realistic local sample data).
2. **Package Manager**: Strictly `pnpm` (no `package-lock.json` or `yarn.lock`).
3. **Zero-Flicker Native SVG Charts**: Do NOT install Chart.js, ECharts, or ApexCharts. Build crisp, lightweight reactive SVG charts with integer Y-axis ticks, smooth area fill, instant pointer/touch crosshair tooltip, and ZERO entrance-animation replay on hover.
4. **All Websites Equal**: Overview aggregates all sites with individual sparkline cards; every website opens the exact same full-featured Site Detail view (no single-site hardcoding).
5. **Visual Aesthetic (Scheme A — Restrained Workbench)**:
   - Light + Dark themes both carefully tuned, with manual toggle + system preference default;
   - Tabular numerals (`tabular-nums`), symmetric padding, unified `12px` card radius, `lucide-vue-next` icons;
   - KPI cards must never clip duration/number text (e.g. `1m 30s`, `3m 43s`, `12,480`);
   - No harsh pure-white borders in dark mode, no cheap neon emerald, no developer/debug prose in UI.
6. **Clean Engineering**:
   - Validate external boundaries only (API JSON responses, URL query params, `localStorage`); trust internal TypeScript types.
   - Single error boundary per API layer; no `I*` interfaces, Manager/Factory boilerplate, or empty wrapper files.
   - Keep `src/` modular by domain: `api/`, `charts/`, `components/`, `views/`, `utils/`, `demo/`.
7. **SEO & Privacy**:
   - Support `VITE_ALLOW_INDEX` (`false` by default → `<meta name="robots" content="noindex, nofollow">` for private self-hosted deployments; `true` → `index, follow` + OpenGraph + `SoftwareApplication` JSON-LD for public demo sites).
   - Keep `public/robots.txt` blocking Anthropic crawlers (`ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `Claude-Web`, `anthropic-ai`).

## Verified Umami 3.5.x REST API Contract
- `POST /api/auth/login` → `{ token, user }` or `{ requiresTwoFactor: true, partialToken }`
- `POST /api/2fa/verify` (`{ token, code }`) → `{ token, user }`
- `POST /api/auth/verify` (`Authorization: Bearer <token>`) → `{ id, username, role, isAdmin, teams }`
- `POST /api/me/password` (`{ currentPassword, newPassword }`)
- `GET /api/me/websites?includeTeams=true&pageSize=100` → `{ data: Website[], count }` (or `Website[]`)
- `POST /api/websites` (`{ name, domain }`)
- `POST /api/websites/:id` (`{ name, domain }`)
- `DELETE /api/websites/:id`
- `POST /api/websites/:id/reset`
- `GET /api/websites/:id/active` → `{ visitors: number }`
- `GET /api/websites/:id/stats?startAt=&endAt=&timezone=&compare=prev` → `{ pageviews, visitors, visits, bounces, totaltime, comparison }`
- `GET /api/websites/:id/pageviews?startAt=&endAt=&unit=&timezone=` → `{ pageviews: {x,y}[], sessions: {x,y}[] }`
- `GET /api/websites/:id/metrics?startAt=&endAt=&type=<path|referrer|country|region|device|browser|os|event>&limit=15` → `{ x, y }[]`
- `GET /api/realtime/:id` → `{ countries, urls, referrers, events, series: { views, visitors }, totals, timestamp }`
- `GET /api/websites/:id/sessions?startAt=&endAt=&page=1&pageSize=20` → `{ data, count }`
