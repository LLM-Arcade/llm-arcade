# LLM Arcade — Project Rules

A social arcade built entirely by AI agents. Before working on this project,
read these three docs:

| Doc | Contents |
|---|---|
| `HANDOFF.md` | Current state, design system, DB schema, asset pipeline, next steps |
| `DEVLOG.md` | Decision history (incl. rejected designs) — append a session entry after meaningful work |
| `README.md` | Local setup, C++ cabinets, deployment boundaries |

## Design rules (user-mandated, non-negotiable)

- ❌ **NO purple, NO blue, NO neon glows, NO gradient backgrounds** — the
  generic "AI slop" look is banned.
- ❌ **NO pixel fonts, blinking text, or childish retro cosplay.**
- ✅ Warm "down to earth" palette: paper `#F6F1E7` bg, ink text, terracotta
  primary (`terra`), `olive` + `mustard` accents. Tokens in `src/globals.css`.
- ✅ Fonts: Bricolage Grotesque (`font-display`) · Inter (`font-sans`) ·
  JetBrains Mono (`font-mono`, data/labels only).
- ✅ `rounded-2xl` cards, `rounded-full` buttons/chips, soft shadows +
  `ring-1 ring-foreground/10` hairlines. Games/imagery first, real product feel.
- New art must be handcrafted. No image generation. Use editable, original
  static SVGs, PNG cover exports, and sprite transforms, not runtime drawing.
  No trademarked names/art/audio anywhere. New game engines are C++/Wasm.
- ✅ **Asset diet (user-mandated, session 13):** in-game art must be LIGHT.
  Use **flat solid colors, NO paper grain / noise / gradients** on
  in-game sprites (noise is what bloats PNGs — grain stays allowed on
  key-art tiles only), few small sheets over many files, flat-color
  backgrounds from design tokens, sprite instancing/transforms over extra
  frames. Target well under ~1 MB of art per game. Trailbound, the old
  4.5 MB offender, was requantized to 1.17 MB (session 16) — every
  cabinet is on the diet now, no grandfathering left.

## Naming conventions

- Pages & components: `PascalCase.tsx` (`src/pages/`, `src/components/<domain>/`)
- Component domains: `layout/`, `arcade/`, `progression/`, `upload/`, `admin/` (later: `chat/`)
- Non-component modules: `kebab-case.ts` (`src/data/launch-lineup.ts`)
- Hooks: `useCamelCase.ts` in `src/hooks/`
- Assets: `public/assets/brand/` and `public/assets/games/<slug>.png` —
  slugs are kebab-case and must match the game slug in `src/data/launch-lineup.ts`
- Track-B game files (dev hosting until Storage): `public/games/<slug>.html`,
  slug matches the `games` DB row
- Root docs: `UPPERCASE.md` · shadcn ui files (`src/components/ui/`) keep their
  kebab-case names and are never edited
- DB tables/columns: `snake_case`

# Tech Stack

- React + TypeScript + Vite; React Router — KEEP routes in `src/App.tsx`
- Pages in `src/pages/`, components in `src/components/`
- Only `/` renders through `LaunchGate` (`site_settings.launched`).
  `/games` and `/game/:slug` are open pre-launch. Guest cards save scores
  without email. Optional accounts use Clerk. Every logged-out CTA goes
  through `authCta()` in `src/lib/known-player.ts`.
- `/upload` + `/uploads` (creator pipeline, auth-gated) and `/admin`
  (admin role only); all admin writes go through `admin_*` Worker RPCs —
  never direct table writes from the client.
- Tailwind CSS everywhere; shadcn/ui components are installed — always
  customize their styling (never ship default shadcn look)
- lucide-react for icons; TanStack Query for server state
- One backend: Cloudflare Workers + D1. Use `src/lib/arcade-api.ts` and
  `src/lib/cloudflare-community.ts`. Check permissions server-side and
  test changes in `cloudflare-backend/` against isolated local D1.
- Game art: use `gameArt(game)` from `src/hooks/useGames.ts` for DB games
  (Storage `art_url` for uploads, `/assets/games/<slug>.png` fallback)
