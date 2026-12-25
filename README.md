# play.phylab.uk

Games whose rules happen to be the laws of physics. They are made to be fun first. Everything is in English.

- `public/index.html`: the home page, one full-screen picture per game
- `public/<game>/`: one folder per game, which is also its address
- `public/covers/`: one picture per game, 1920 × 1080
- `src/worker.js`: counts page openings for stats.phylab.uk

A push to `main` puts the site online (Cloudflare Workers Builds).

## Adding a game

1. Put its built files in `public/<game>/`.
2. Copy the `<section>` in `public/index.html`, change the name, the line and the cover.
3. Replace `<p class="soon">Coming soon</p>` with `<a class="play" href="/<game>/">Play</a>`.

Single files must stay under 25 MiB (the Cloudflare limit for site files).
