# play.phylab.uk

Games whose rules happen to be the laws of physics. They are made to be fun first. Everything is in English.

- `public/index.html`: the home page, one full-screen picture per game
- `public/<game>/`: one folder per game, which is also its address
- `public/covers/`: one picture per game, 1920 × 1080, and if needed a second one for upright phones (`-tall`, 1080 × 1920)
- `games/<game>/`: the source of a game that has to be built first
- `src/worker.js`: counts page openings for stats.phylab.uk

A push to `main` puts the site online (Cloudflare Workers Builds).

## Adding a game

1. Put its built files in `public/<game>/`.
2. Copy the `<section>` in `public/index.html`, change the name, the line and the cover.
3. Replace `<p class="soon">Coming soon</p>` with `<a class="play" href="/<game>/">Play</a>`.

Single files must stay under 25 MiB (the Cloudflare limit for site files).

## Daybreak (Sky Isles, Level 2)

Edit the source in `games/daybreak/`, then, in that folder:

- `npm install`, once
- `npm test`: robots play every part by the rules alone, without pictures. They check that each part can be done, and only in the ways it should
- `npm run build`: writes `public/daybreak/app.js`. Commit it too: the site only serves what is in `public/`
- `npm run music`: only when `music/daybreak.cpp` has changed. Needs g++ and ffmpeg

Where things are: `level.js` the place, `world.js` the rules, `view1.js` and `view.js` the machines, `kit.js` the buildings, `cloud.js` the thunderclouds, `isle.js` the islands, `sky.js` the sky and light of each part, `main.js` camera and controls, `audio.js` sound.

Three things hold in the whole level: positive is coral red, negative is azure, magnetism is violet. The six parts form one line, and none can be skipped. On the title screen a part can be chosen once it has been reached.

Addresses for trying things out: `/daybreak/?room=4` starts at a part (1 to 6), reached or not, `?q=0`, `1` or `2` sets the graphics.
