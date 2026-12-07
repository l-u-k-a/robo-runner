# AGENTS.md

Guidance for AI agents working in this repository. Humans: see `README.md` for the player-facing docs.

## Project

**Robo Runner**: a retro pixel-art, Lode Runner-style puzzle platformer that runs in the browser. A laser robot digs pits to trap guards, collects all the gold, then escapes through a portal.

- Stack: TypeScript, HTML Canvas, Vite, Vitest. No runtime dependencies; all art, sound and music are generated in code (Web Audio API, no asset files).
- Node 22.x. Package version is in `package.json` (tags look like `v1.1.1`).
- Repo: `git@github.com:l-u-k-a/robo-runner.git`, branch `main`. Deployed on Vercel (https://robo-runner-lovat.vercel.app/). Installable PWA with an offline service worker.
- Content: 19 themes, 65 levels (1-19 hand-made, one per theme; 20-65 generated from a seed), 7 tools, endless mode from level 66, golden robot unlocked by clearing the game.
- Author / credits: Luka Kancheli (https://github.com/l-u-k-a).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server. Vite refuses a second server for this project; reuse the running one (usually :5173 or :5174). |
| `npm test` | Vitest, single run (`vitest --run`). About 316 tests. |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | type check plus production build (also writes `dist/sw.js`) |
| `npm run prettier` | `npx prettier ./ --write` |
| `bash .agents/skills/game-customizer/scripts/verify.sh` | type check + tests + build, then removes `dist/`. Run it before reporting a change as done. |
| `bash .agents/skills/game-customizer/scripts/shot.sh "<query>" /tmp/x.png` | headless Chrome screenshot of the running dev server (`PORT=5174` to pick a port) |

Never start long-running servers from a plain shell command; use the background process tool.

## Code map

| Area | Files |
| --- | --- |
| Rules and simulation (pure, no DOM) | `src/game/` (`world.ts` everything in a level, `movement.ts`, `pathfinding.ts`, `config.ts` tunable numbers, `difficulty.ts`, `types.ts` incl. the `THEMES` list) |
| Levels | `src/levels/` (`levels.ts` hand-made ASCII maps, `generator.ts` seeded generator and names, `patrol.ts` guard-platform fairness, `all.ts` `TOTAL_LEVELS`) |
| Scenes, input, menus, saving | `src/core/` (`game.ts` main glue, `flow.ts`, `input.ts`, `settings.ts`, `progress.ts`, `tips.ts` tutorial and tool cards, `debug.ts` debug panel) |
| Drawing | `src/render/` (`renderer.ts` all screens, `sprites.ts`, `backgrounds.ts` still scenery, `ambient.ts` moving scenery, `scenery.ts` shared positions, `surfaces.ts` + `decor.ts` floors, `critters.ts`, `particles.ts`) |
| Touch / tablets | `src/core/touch.ts` (stick maths), `src/core/layout.ts` (where game and controls go), `src/ui/touchControls.ts` (DOM controls, rotate screen); `Game.onTap` / `syncTouch` wire it in; `Input.mode` picks keyboard or touch wording |
| Sound | `src/audio/` (`sfx.ts`, `music.ts` player, `tracks.ts` songs as data) |
| Web app / SEO | `src/pwa.ts`, `pwa/sw.template.js`, `vite.config.ts`, `public/`, `index.html`, `scripts/` (icon and preview-card generators) |
| Tests | `tests/*.test.ts`, helpers in `tests/helpers.ts` (`makeWorld`, `run`, `tick`) |

The canvas is 28 x 16 tiles of 20 px (560 px wide). Hand-made maps have floors on rows 3, 6, 9, 12 and 15.

## Conventions and decisions to respect

- **Determinism:** world and generator logic never use `Math.random`; only visual effects may. Moving scenery and critters are pure functions of the clock.
- **Guard AI** is fragile and its rules were set by the user (no lure downstairs, close-range chase, hero-above chase, pits, tools via `disabled(g)`). Do not change them silently; use the `npc-ai-expert` skill and run its census.
- **Never store scores** (a backend is planned). Only options, unlock progress and seen tips are saved in `localStorage`.
- **Level counts** are derived from `TOTAL_LEVELS` and the theme list in tests; do not hard-code them. Adding a hand-made level shifts saved "furthest level" indices.
- **New theme or tool:** follow the `theme-builder` skill / the tool checklist in the `game-customizer` skill. `Record<Theme, ...>` and `Record<ToolKind, ...>` types make `tsc` fail until every table is filled.
- **Docs stay in sync:** README tables (themes, scenery, tools, controls, level counts) and the skills when behaviour changes.
- **Dev URL shortcuts:** `?level=N`, `&debug`, `&notips` (hide tutorial and tool cards), `&collect`, `&tool=bomb&use`, `&golden`, `&touch` (tablet controls on a desktop), `&pause[=options]`, `&exitanim=0.6&freeze`, `?ending[=results|credits]&at=7`, `?title=b` (second title tune). Headless screenshots cannot press keys or play sound, so say what you could not verify (sound, feel, balance).
- Files are reformatted by the user's formatter (double quotes, trailing commas). Read a file before editing it, and anchor scripted patches on text you have just read.
- Clean up temporary files in `/tmp`; never leave `dist/` behind.

## Skills

Skills live in `.agents/skills/`; `.kiro/skills/` holds links to them (the Kiro IDE reads `.kiro/skills/`). Install new ones with `npx skills add <owner/repo@skill>`; they are recorded in `skills-lock.json`.

| Skill | Use for |
| --- | --- |
| `game-customizer` | mechanics, visuals, UI, sound, saved data, tools |
| `npc-ai-expert` | anything about guards: chasing, patrol, ladders, pits, jams |
| `theme-builder` | a new theme with scenery, music and a level |
| `tag-manager` | version bump in `package.json`, annotated tag and push |
| `grill-me`, `grilling` | interview the user to sharpen a plan |
| `code-review` | review a diff against repo standards and the spec |
| `ponytail` | smallest change that solves the task |

## Code style

Follow the conventions in the root `.prettierrc` and `.editorconfig` files. (Neither file exists yet; until they do, match the surrounding code: double quotes, trailing commas, 2-space indent, `npm run prettier`.)

## Guardrails

- Do not commit, and totally ignore, `.env` files.
- Do not change anything outside the workspace.
- Before installing a new dependency, check its vulnerabilities and give feedback on it. Pin exact versions.

## Agent orchestration in the development workflow

Spawn agents for:

- Planning the feature or bugfix strategy
- A coder that implements the plan
- A code reviewer that goes through the code the coder produced
- A repository janitor that goes through the repository after the code is finished
- A git operator that groups the changes logically into commits with short human-readable messages and, depending on the gravity of the change, either delegates the push to the human or pushes automatically when the changes are not significant

### Planning agent

Using the `/grill-me` skill, help the human provide and collect all the necessary information about the task, and ask whenever something is doubtful or ambiguous. Break the task into microtasks, group them by logical and feature-based groups. Show a step-by-step execution plan and proceed once the human confirms.

### Coder

Take over the confirmed plan and implement it according to the plan. Use the code conventions of the repository. Invoke relevant skills that match the requirement (`/game-customizer`, `/theme-builder`, `/npc-ai-expert`, ...). Use the `/ponytail` skill in the process.

### Code reviewer

Use the `/code-review` skill.

### Repository janitor

Make sure the changes do not push any secrets or `.env` files and that no passwords or keys are hardcoded. If any are found, report them to the human and assess the risk of each.

### Git operator

Assess the total changes and rank them. If they are significant, breaking, or affect a lot of things, commit with short readable messages and delegate the push to the human. Otherwise push directly. Use `/tag-manager` skill whenever required.
