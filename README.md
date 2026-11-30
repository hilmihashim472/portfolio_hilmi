# Hilmi Hashim - Portfolio

A static portfolio site with an explorable RPG version, deployed to GitHub Pages straight from the repository root. No build step and no dependencies.

## Structure

```
index.html          Professional site
css/style.css       Pixel UI: panels, buttons, signs, inventory, day/night theme
js/content.js       All portfolio content - edit this to update both the site and the game
js/main.js          Renders sections from content.js, inventory, XP bar, typewriter, contact form
js/scene.js         Animated pixel landscapes in the hero and footer (clickable villagers)
js/pixel.js         Pixel icons, cursors and terrain textures generated from the RPG art engine
rpg/index.html      Hilmi Village, the interactive RPG
rpg/art.js          Procedural pixel art: characters, trees, buildings, terrain
rpg/world.js        Village layout, buildings, NPCs and their dialogue, signs
rpg/game.js         Engine: movement, collision, pathfinding, camera, UI panels, map
assets/img/         Profile photo, pixel avatar, RPG preview screenshot
```

## Updating content

Edit `js/content.js`. Experience, education, skills, projects, achievements and contact links all flow into both the site and the building interiors in the game. NPC dialogue lives in `rpg/world.js`.

## Running locally

ES modules need to be served over HTTP:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## RPG controls

- WASD or arrow keys to walk, Shift to run
- E or Space to talk, read signs and enter buildings
- Click or tap anywhere to walk there; click a building or villager to go straight to it
- M opens the map with fast travel
- On touch devices: joystick and A button
