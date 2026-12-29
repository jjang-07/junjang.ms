# Jun Jang — personal site

Plain HTML/CSS/JS. No build step.

## Run locally
```bash
python3 -m http.server 4173
```
Then open http://localhost:4173.

## The home page
`index.html` is a scroll through a 3D Oxford Square, drawn with Three.js (copied into `vendor/`, so there is nothing to install).
- **Words:** edit `index.html`. The menu board, newspaper and notebook in the café are drawn in `js/cafe.js` (`menuBoard`, `newspaper`, `pages`), so change those to match.
- **Off the clock:** `life.html` teleports between places as you scroll. The camera stops and the teleport are in `js/trip.js`; Rowan Oak and the woods are in `js/rowan.js`, the Friday night field is in `js/friday.js`, and the pickleball courts are in `js/courts.js` (trees shared through `js/trees.js`). The photo on the fence is `assets/pickleball.webp`. To add a place, add its builder to `BUILD` and its stops to `STOPS`.
- **Writing:** `writing.html`.
- **Courthouse and street:** made in Blender by the scripts in `blender/` (`shapes.py` holds the shared parts). To rebuild it after a change, run these from this folder (needs [Blender](https://www.blender.org)):
  ```bash
  blender -b -P blender/courthouse.py -- /tmp/courthouse.blend
  blender -b /tmp/courthouse.blend -P blender/bake.py -- assets/models courthouse
  blender -b -P blender/street.py -- /tmp/street.blend
  blender -b /tmp/street.blend -P blender/bake.py -- assets/models street
  blender -b -P blender/friday.py -- /tmp/friday.blend
  blender -b /tmp/friday.blend -P blender/bake.py -- assets/models friday
  blender -b -P blender/rowan.py -- /tmp/rowan.blend
  blender -b /tmp/rowan.blend -P blender/bake.py -- assets/models rowan
  ```
- **Look:** `home.css` for the page, `js/surfaces.js` for materials, `js/finish.js` for shadows, glow and color.
- **Buildings:** `js/town.js` and `js/cafe.js`. **Camera stops:** `STOPS` in `js/scene.js`.
- **Plain version:** the header button. It also shows when 3D isn't available or the visitor's device asks for reduced motion.

## Edit the other pages
- **Projects, email, links:** `data.js`. Add a project by copying an object in `PROJECTS`; its detail page is `project.html?p=<slug>`.
- **Screenshots:** replace `assets/maclock.svg` / `assets/nanobite.svg` (or point `image` at a new file).
  `device: "laptop"` wants a 16:10 image; `device: "phone"` wants 390:844.
- **Resume:** replace `resume.pdf`.
- **Portrait:** replace `assets/portrait.png`.

## Deploy
- **Vercel:** import the folder/repo, framework preset "Other", no build command.
- **GitHub Pages:** push to a repo, Settings → Pages → deploy from branch (root).
