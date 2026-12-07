# Robo Runner

A retro, sprite-style, side-view browser game in the spirit of Lode Runner. A robot digs pits with a laser, collects all the gold, avoids chasing guards and escapes through the door. Built with TypeScript, HTML Canvas and Vite.

## Play now

The game is available to [play here](https://robo-runner-lovat.vercel.app/)

## Run

```
npm install
npm run dev        # play at the printed URL
npm test           # unit tests (Vitest)
npm run build      # type check + production build
```

The title screen has Start Game, Options (music, sound fx, volume, golden robot; saved in the browser), Credits and Fullscreen. The pause menu offers the same Options and Credits, plus Resume and Exit to Title. After you have made progress it also offers Continue and Level Select, and after clearing the game, Endless Mode.

Dev shortcuts: open `/?level=3` (add `&touch` for the tablet controls) (add `&notips` to hide the tutorial and tool cards, `&exitanim=0.6&freeze` to hold the portal exit 0.6 s in) to jump straight into a level (add `&collect` to open the exit portal, `&pause` or `&pause=options` to open the pause menu, `&tool=bomb&use` to fire a tool), `/?ending` (or `ending=results`, `ending=credits`, plus `&at=7` to start that many seconds in) to preview the finale, and add `&debug` to open the debug panel on load. In game, press `` ` `` or F2 to toggle the panel. It can disable guards, make the hero invincible, switch sound effects and music on or off, jump to any level, restart the level and collect all gold.

## Living scenery

Every theme has moving scenery over its backdrop, kept small and dim so it never competes with the ladders, coins and guards. It is drawn every frame from the clock alone (`src/render/ambient.ts`), so it costs nothing to keep and is the same every time. If your system asks for reduced motion, it holds still.

| Theme               | What moves                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Temple              | sunset clouds, birds, drifting dust, a breathing sun                                                                                                                      |
| Ruins               | clouds, birds, sand blown along the ground                                                                                                                                |
| Fortress            | twinkling stars, shooting stars, clouds across the moon, bats, flickering torches with sparks                                                                             |
| Crypt               | torch flames, green mist along the floor, a spider on a thread, wandering wisps, a bat                                                                                    |
| Sanctum             | twinkling stars, turning cogs, a comet, pulsing runes, rising sparks                                                                                                      |
| Jungle              | a rushing waterfall, parrots, butterflies, fireflies, eyes that watch and blink from the leaves, falling leaves; vines hang under the floors                              |
| Ice                 | falling snow, twinkling stars, a shimmering aurora, glints on the icicles and crystals; every floor wears a cap of snow                                                   |
| Volcano             | embers, an erupting crater with smoke, bubbling lava, a pulsing glow                                                                                                      |
| Atlantis            | schools of fish, jellyfish, rising bubbles, shimmering light from the surface; weed grows on the floors                                                                   |
| Desert              | twinkling stars, shooting stars, blown sand, a tumbleweed, a bat                                                                                                          |
| Cyber               | search lights, flying cars, flickering neon signs, windows switching on and off                                                                                           |
| Mansion             | lightning, rain on the windows, flickering candles, a drifting ghost, a bat                                                                                               |
| Sky                 | two layers of clouds, flocks of birds, turning wind turbines, a hot-air balloon                                                                                           |
| Matrix              | falling green code with glitches and a scanline                                                                                                                           |
| Space Station       | twinkling stars, shooting stars, a glowing planet, glints sweeping the solar panels, blinking beacons, a passing shuttle                                                  |
| Crystal Mine        | pulsing crystal glows, sparkles, drips from the ceiling, drifting motes, a bat                                                                                            |
| Cherry Blossom Dojo | falling petals, drifting clouds, cranes, glowing paper lanterns, a breathing sun                                                                                          |
| Candy Land          | cotton-candy clouds, falling sprinkles, rising gummy balloons                                                                                                             |
| Tbilisoba           | chasing festival lights, flickering windows, steam from the bath domes, a waving flag over Narikala, a cable car, sky lanterns, fireworks, falling autumn leaves, pigeons |

Floors have life too: every theme has decorations on top of its floors (sand, moss, bones, ash, grass, petals, sprinkles, leaves...) and hanging from them (vines, chains, webs, icicles, garlands, wires...), and tiny critters (scarabs, frogs, penguins, crabs, mice, pigeons...) potter about on long stretches of floor and hop away when the hero comes close (`src/render/decor.ts`, `src/render/critters.ts`).

## Install as an app (PWA)

Robo Runner is an installable progressive web app and plays offline after the first visit (all art and sound are generated in code, so nothing else needs the network).

- Install from the browser's install button in the address bar, or **INSTALL APP** on the title menu (shown when the browser offers it: Chrome, Edge and Android). On iPhone/iPad use Share, then "Add to Home Screen".
- The installed app opens fullscreen in landscape. Options and unlocked levels are kept.
- The service worker is generated at build time by the small plugin in `vite.config.ts` from `pwa/sw.template.js`: it precaches the hashed build files, uses a fresh cache per deploy (old ones are deleted) and loads the page network-first, so a new deploy is picked up on the next visit while online. It is only registered in production builds, never under `npm run dev`. To test it locally: `npm run build && npx vite preview`.
- Controls are keyboard only for now, so on phones and tablets the installed game needs a keyboard.

## Icons, link previews and SEO

Static files in `public/` are copied to the site root on build: `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png` / `icon-512.png` (installable web app via `site.webmanifest`), `og-image.png` (1200x630 link-preview card), `robots.txt` and `sitemap.xml`. `index.html` has the description, canonical URL, Open Graph and X/Twitter card tags, and `VideoGame` structured data.

- Icons: `python3 scripts/gen-icons.py` (a 16x16 pixel-art robot head in the hero's colours, scaled crisply to every size, plus a maskable Android icon; needs Pillow).
- Preview card and install-dialog screenshot: `python3 scripts/gen-og.py [level]` with `npm run dev` running (composes a real level screenshot with the title logo; needs Chrome and Pillow).
- The site URL `https://robo-runner-lovat.vercel.app/` is written in `index.html` (canonical, `og:url`, `og:image`, `twitter:image`, structured data), `public/robots.txt` and `public/sitemap.xml`. Update those if you move to a custom domain.

## Controls

| Key                      | Action                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrows (or WASD)         | Run, climb ladders, hang on ropes, drop down                                                                                                                        |
| Left / Right on a ladder | Jump off the ladder at any height (blocked by a wall beside it)                                                                                                     |
| Z / X                    | Fire laser: dig a pit down-left / down-right (short cooldown)                                                                                                       |
| Space or C               | Use the held tool                                                                                                                                                   |
| P or Esc                 | Pause menu: Resume, Options, Credits, Exit to title                                                                                                                 |
| Hold Esc (fullscreen)    | In Chrome and Edge a quick Esc press stays in fullscreen (menus and pause still use it); hold it to leave. Other browsers leave fullscreen on Esc. Use F to toggle. |
| M                        | Mute everything                                                                                                                                                     |
| N                        | Toggle music only                                                                                                                                                   |
| F                        | Toggle fullscreen                                                                                                                                                   |
| Enter                    | Start / continue / select in menus                                                                                                                                  |
| Up / Down, Left / Right  | Navigate and adjust the title menu                                                                                                                                  |

## Tablets and touch

The game plays on iPad and Android tablets, in landscape (upright it shows a "Rotate your device" screen and pauses). Touch controls switch on by themselves on a touch device, or add `?touch` to the address to try them on a desktop (the debug panel has a toggle too).

- **Stick** (left, or right if left-handed): a square pad under the game. Drag inside it to run and climb; the ring and knob never leave the pad. By default the ring is fixed in the middle; "floating" lets it start under the thumb, still inside the pad. Diagonals work (up-right and so on), which helps to line up with a ladder.
- **Buttons:** DIG ◄ and DIG ► (or a single DIG that digs the way the robot faces) and TOOL on the other side, pause in the middle. In menus the deck shows BACK and ◄ ►; tap a menu item to choose it, tap left or right on the volume row to change it.
- **Options** (touch only): stick type, one or two dig buttons, hand, control size and opacity, vibration (Android).
- **Layout:** the game sits in its frame at the top, as large as fits (in whole device pixels, so the pixel art stays sharp), with the score and stats strip right under it. Everything under the frame is the control deck.
- Hints and tool cards say "TAP" instead of "PRESS ENTER", and the level 1 tutorial pulses the control it asks you to use. The game pauses when the app goes to the background.

## Rules

- Collect all gold, then reach the door. Stepping into the open portal plays a short exit: the robot leaps in, shrinks away and the portal collapses before the level-clear screen.
- **First-time help:** level 1 shows hints while you play (move, dig, collect the gold, run to the open portal) until you clear it once. The first time a level contains a tool, a card explains it; press Enter to start. What you have seen is remembered in the browser.
- Ground (earth) can be dug, stone cannot. Pits stay open about 5 s, then refill.
- A guard in a pit climbs out after about 2 s (you can see it: he rises through the hole, arms up, and scrambles over the edge in the last half second; you do the same, after about a second, when you press a direction). A pit that closes before he is over the edge buries him; once he is over it he is safe. If you stand on his head he stays pinned, and a refilling pit kills him. He respawns after a delay. You can run over trapped guards.
- Touching a guard, or being buried by a refilling pit, costs a life (3 lives, level restarts). You earn a bonus life every 5 cleared levels, up to 5 lives.
- Zip-lines (`>` `<`): step on and you slide automatically in the arrow direction. Press Down to drop off. Guards treat them like ropes.
- Guards never pick up gold.
- A pit holds a guard even in a one-tile floor, so he climbs out on the same level. The hero drops through his own pits to the level below, and can walk over a guard held in one.
- Guards only notice you within an awareness radius (a column counts 1, a floor counts 3; 11 at level 1 growing to 16 at level 65). Farther away they patrol their own platform end to end at 70% speed, and a chasing guard gives up and walks back once you get well out of range, so you cannot drag everyone to the bottom floor. A guard never follows you down to a floor lower than its post unless you are close: within about a floor and a half (4.5 tiles) it chases you on any floor. If you are on a higher floor than a guard, it always comes after you, however far away you are: it takes the nearest way up to your floor first, then runs along it towards you, so guards never stay stranded below once you have passed them. With no way up, it keeps sweeping its floor. Otherwise guards sweep their own floors. Guards that are chasing have roles (chaser, ambusher, flanker, door warden) and avoid each other's cells, so they spread out instead of stacking up. A decoy still attracts guards that can see it.
- Every guard in the game is posted on a fair platform (checked by the tests): at least 4 cells long, a way off it (two on short ledges), and at least 2 diggable floor cells, so a pit is always possible but never the only answer.
- The laser fires at the first floor cell completely clear of your body. Standing between two cells covers both, so the shot goes one cell farther; it can never open a pit under your own feet, and Z/X work at any position on the floor.
- Diamonds are an optional bonus (500 points, 1-2 per level). They are not needed to open the door.

## Look of the levels

Every theme has its own floor material, set in `src/render/surfaces.ts`: sand, earth with grass, mud, ceramic tile (warm, icy or dark), red brick, riveted iron, and glowing circuit boards in cyan, green or violet for the tech themes. Undiggable stone is grey brick, or hazard-striped armour plating in the tech themes, so you can always tell what the laser can dig. The exit is a swirling green portal: a dead dark ring with a red lamp while coins remain, and a glowing spiral with drifting sparks once the last coin is collected.

## The ending and what it unlocks

Clearing level 65 plays a victory cinematic (the robot walks into the treasure vault, guards cheer, fireworks, new victory music), then a results screen and the credits. The results screen shows your final score, levels cleared, gold, diamonds found, deaths, guards trapped, tools used and total time, with a rank from S to C (S: at most 1 death and 80% of diamonds; A: at most 4 deaths and 50%; B: at most 10 deaths; otherwise C). Nothing about the run's score is stored.

Clearing the game for the first time unlocks:

- **Golden robot:** unlocked by clearing the game, switched on automatically, toggle it in Options. It sparkles and runs and climbs 8% faster. Preview it with `?golden`; the debug panel has a toggle too.
- **Endless mode:** levels 66 onwards, generated at maximum difficulty that keeps tightening (faster guards, shorter pits) up to a cap. 3 lives, bonus life every 5 levels.
- **Level Select:** start from any level (left/right, Page Up/Down for 10 at a time).

The only things saved in the browser are your options and unlock progress: the furthest level reached (for Continue and Level Select) and whether you cleared the game, plus which first-time help (tutorial, tool cards) you have already seen.

## Tools (one held at a time)

| Tool            | Effect                                                                                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shock trap      | Placed on the floor. A guard stepping on it is stunned for 5 s.                                                                                                                                                                                       |
| Decoy hologram  | Guards with line of sight chase it for 6 s instead of you.                                                                                                                                                                                            |
| EMP pulse       | Freezes all guards within 5 tiles for 3 s.                                                                                                                                                                                                            |
| Overclock boots | +50% speed and faster laser for 8 s.                                                                                                                                                                                                                  |
| Smoke bomb      | Guards within about 4 tiles cough and freeze for 3.5 s, the cloud keeps any guard that walks into it coughing for 5 s, and you cannot be caught for 4 s (you flicker while shielded).                                                                 |
| Glue            | Spills a 3-tile puddle where you stand. It lasts until the level ends. Guards crossing it move at 35% speed; you are not affected.                                                                                                                    |
| Bomb            | Lit where you stand: it crackles for 2.5 s, then explodes with a radius of about 2.3 tiles. It kills you (unless you ran away) and any guard in range (they respawn as usual), and blasts the diggable ground into pits that heal back like dug ones. |

## Levels and themes

65 levels. Levels 1-19 are hand-made, one per theme:

| #   | Level                 | Theme     | Highlights                                                                                                   |
| --- | --------------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Sun Temple            | temple    | ladders, digging basics                                                                                      |
| 2   | Dig Site              | ruins     | rope, stone floors, shock trap                                                                               |
| 3   | Iron Fortress         | fortress  | zip-lines, decoy                                                                                             |
| 4   | Forgotten Crypt       | crypt     | rope, EMP, boots                                                                                             |
| 5   | Sanctum of Gears      | sanctum   | zip, rope, all tools                                                                                         |
| 6   | Vine Canopy           | jungle    | double rope crossing                                                                                         |
| 7   | Frozen Depths         | ice       | stone floors, long zip, boots                                                                                |
| 8   | Forge of Embers       | volcano   | rope forces the route, EMP                                                                                   |
| 9   | Sunken Gardens        | atlantis  | two opposite zip-lines, decoy                                                                                |
| 10  | Sphinx Night          | desert    | dig down as a shortcut                                                                                       |
| 11  | Neon Grid             | cyber     | metal floors, two zips, EMP + decoy                                                                          |
| 12  | Haunted Halls         | mansion   | every tool, four guards                                                                                      |
| 13  | Citadel in the Clouds | sky       | zips, rope, every tool                                                                                       |
| 14  | Digital Rain          | matrix    | three zip-line data streams over stone firewalls, all four tools, five agents                                |
| 15  | Orbital Docks         | space     | stone hull plates, a rope over the solar deck, a shuttle and beacons outside                                 |
| 16  | Geode Gallery         | crystal   | a zip-line across a glowing cavern, crystal clusters and drips                                               |
| 17  | Blossom Court         | dojo      | torii gate, pagoda and cherry trees; petals fall, lanterns glow                                              |
| 18  | Gumdrop Lane          | candy     | frosting floors, peppermint stone, a left-running zip-line, falling sprinkles                                |
| 19  | Tbilisoba             | tbilisoba | Old Tbilisi at the October festival: string lights, steaming bath domes, cable car, fireworks, autumn leaves |

Levels 20-65 are generated deterministically by `src/levels/generator.ts` (same seed, same level) and continue the same themes with new names. Difficulty rises smoothly over all 65 levels:

|                          | Level 20 | Level 65 |
| ------------------------ | -------- | -------- |
| Guards                   | 3        | 6        |
| Gold coins               | 8        | 13       |
| Gaps per floor           | 1        | up to 3  |
| Ladders per floor        | 2-3      | 1-2      |
| Stone (undiggable) floor | rare     | common   |
| Guard speed              | x0.95    | x1.14    |
| Guard awareness radius   | 12       | 16       |
| Pit stays open           | 4.9 s    | 3.8 s    |
| Guard escapes a pit in   | 2.0 s    | 1.3 s    |
| Guard respawn            | 4.4 s    | 2.5 s    |

The intro card shows a 1-5 star difficulty rating. Every generated level is checked by the tests: all gold, diamonds, tools and the exit can reach each other without digging, guards start at least 8 tiles away, and the generator rejects any layout that fails. The level count is `TOTAL_LEVELS` in `src/levels/all.ts`; difficulty curves live in `src/game/difficulty.ts` and `profileFor` in the generator.

To add a theme: extend `Theme` in `src/game/types.ts`, add a draw function in `src/render/backgrounds.ts` and a track in `src/audio/tracks.ts`. The `Theme` type forces a background entry at compile time, and a test checks that every level theme has a music track.

## Level format

Hand-made levels live in `src/levels/levels.ts` as 28x16 ASCII maps (`HANDMADE_LEVELS`).

```
.  empty     #  ground (diggable)   @  stone
H  ladder    -  rope                *  rope with gold
>  <  zip-line (slides right / left)
$  gold   V  diamond   P  hero   G  guard   E  exit door
S  shock trap   D  decoy   M  EMP   B  boots
O  smoke bomb   U  glue   X  bomb
```

`tests/levels.test.ts` checks that every level parses and that all gold, tools and the exit are reachable (including by digging).

## Art and audio

All sprites and backgrounds are generated in code (`src/render/sprites.ts`, `backgrounds.ts`). To use real art, implement the `AssetProvider` interface in `src/render/assets.ts` (sprite keys are documented there) and pass it to `Game`. Sound effects and the background music are synthesized with the Web Audio API, so there are no audio files. Each theme has a looping chiptune track defined as data in `src/audio/tracks.ts` (lead melody, bass line, drum style), a track can add a second voice (harmony or arpeggio) and a drum fill. The title screen has two 16-bar tunes: the adventurous march (default) and a dreamy synth one (open the game with `?title=b`). The debug panel (`?debug`) has a music track picker for auditioning every track.

## Structure

- `src/game` rules: world, movement, pathfinding (BFS guard AI), levels parser
- `src/core` loop, input, flow (lives and scenes), game glue
- `src/render` renderer, generated sprites and backgrounds, particles
- `src/audio` sound effects
- `tests` unit tests for the logic (rendering and audio are not tested)
