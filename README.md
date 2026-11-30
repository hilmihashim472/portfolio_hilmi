# Hilmi Hashim - Portfolio

A pixel-art portfolio site with an explorable RPG version. Built with [Vite](https://vite.dev) and vanilla JavaScript (no framework, no runtime dependencies).

## Getting started

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev        # dev server with hot reload at http://localhost:5173
```

| Script            | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the Vite dev server                     |
| `npm run build`   | Build the production site into `dist/`        |
| `npm run preview` | Serve the built `dist/` locally to check it   |
| `npm run lint`    | Lint the source with ESLint                   |

## Structure

The project is a Vite multi-page app: one page for the professional site and one for the RPG. They share the content model and the pixel-art engine.

```
index.html              Professional site (page entry)
rpg/index.html          Hilmi Village, the interactive RPG (page entry)

src/
  shared/               Used by both pages
    content.js          All portfolio content - edit this to update the site and the game
    art.js              Procedural pixel art: characters, trees, buildings, terrain, icons
    world.js            Village layout, buildings, NPCs and their dialogue, signs
  site/                 Professional site
    main.js             Renders sections from content.js, inventory, XP bar, typewriter, contact form
    scene.js            Animated pixel landscapes in the hero and footer (clickable villagers)
    pixel.js            Pixel icons, cursors and terrain textures generated from the art engine
    style.css           Pixel UI: panels, buttons, signs, inventory, day/night theme
  rpg/                  The game
    main.js             Engine: movement, collision, pathfinding, camera, UI panels, map
    style.css           Game HUD and panels
  assets/img/           Images imported by the code (fingerprinted at build time)

public/                 Copied as-is to the build root (favicon, social preview image)
```

## Updating content

Edit `src/shared/content.js`. Experience, education, skills, projects, achievements and contact links all flow into both the site and the building interiors in the game. NPC dialogue lives in `src/shared/world.js`.

## Deployment

### Coolify

The `Dockerfile` builds the site with Node and serves `dist/` with nginx (`nginx.conf`).

1. New Resource → Public Repository (or GitHub App) → this repository, branch `main`
2. Build Pack: **Dockerfile**, Ports Exposes: **80**
3. Add your domain and deploy

### GitHub Pages

`.github/workflows/static.yml` lints, builds and publishes `dist/` on every push to `main` (set Pages → Source to **GitHub Actions**). The build uses a relative base path, so it works at a domain root or a sub-path.

## RPG controls

- WASD or arrow keys to walk, Shift to run
- E or Space to talk, read signs and enter buildings
- Click or tap anywhere to walk there; click a building or villager to go straight to it
- M opens the map with fast travel
- On touch devices: joystick and A button
