# play.phylab.uk

Games whose rules happen to be the laws of physics. They are made to be fun first. Everything is in English.

- `public/index.html`: the home page, where one chooses a level. It also shows how far the visitor has come (the levels keep that in the browser)
- `public/<level>/`: one folder per level, which is also its address
- `public/level.css`: the look of a level's page (title screen, hints, pause, end), shared by all levels
- `public/stairs.js`: what one sees, and can play with, while a level loads: stairs that never end. Shared by all levels
- `public/covers/`: `level-1.jpg`, `level-2.jpg` for the home page (1440 × 1620, with sky at the top and quiet ground at the lower left for the text); `<level>.jpg` (1920 × 1080) and `sky-isles.jpg` (the home page itself) for links shared elsewhere
- `games/<level>/`: the source of a level, which has to be built first
- `games/common/`: what the levels share. `pad.js` is the game controller support (the home page has a small one of its own)
- `src/worker.js`: counts page openings for stats.phylab.uk

A push to `main` puts the site online (Cloudflare Workers Builds). Single files must stay under 25 MiB (the Cloudflare limit for site files).

## Adding a level

1. Put its built files in `public/<level>/`, with `/level.css` for its page. While it loads it calls `stairs.set(0…1)`, and at the end `stairs.end()` and `stairs.gone()` (see `boot()` in `main.js`). The number in `data-level` chooses the look of the stairs.
2. Copy an `<a class="level">` in `public/index.html`: address, picture, number, name, line, where it saves (`data-save`) and how many parts it has (`data-parts`).
3. Let the "Next level" button at the end of the level before lead to it.

## Working on a level

In `games/<level>/`:

- `npm install`, once
- `npm run build`: writes `public/<level>/app.js`. Commit it too: the site only serves what is in `public/`
- `npm run music`: only when the `.cpp` file in `music/` has changed. Needs g++ and ffmpeg

Where things are: `level.js` the place, `world.js` the rules, `view.js` the machines, `isle.js` the islands, `walker.js` the robot, `sky.js` the sky and light, `main.js` camera and controls, `audio.js` sound, `gfx.js`, `post.js` and `lod.js` everything that makes the picture.

Addresses for trying things out: `/lighthouse/?room=4` starts at a part, reached or not; `?q=0`, `1` or `2` sets the graphics.

## Lighthouse (Sky Isles, Level 1)

Nine parts in one line, from morning into the night:

1. Gate: iron on the plate opens the door
2. Dock: iron in the boat pushes aside more water than iron in the water, and the raft needs a high level. A crane brings back what has sunk
3. Well: with less water a tunnel appears
4. Cart: iron columns pull the magnet, and the cart with it
5. Pipe: a magnet falls slowly through copper
6. Generator: belts carry the magnet round and round through a coil
7. Lift: he is heavier while it speeds up, and only then the stiff switch gives way. The lever only leads down, for another try, and goes dead once the switch has given way
8. Static: rub on the rug, do not touch the metal bridge, float over the plate of like charge
9. Balloon: at every height the wind blows another way

The level was first at phylab.uk/labs/cn/sky-isles/. That address forwards here and hands over what was saved there (`movedIn()` in `main.js`).

## Daybreak (Sky Isles, Level 2)

Before the first gate there are two bridges that hang too low, each with a lever beside it. The first lever switches on a magnet, and the magnet pulls the iron bridge up. The second switches on an electric field, and the field lifts the charged bridge. Nothing else is asked there. Then six parts in one line, and none can be skipped:

1. Leap: once charged, he is carried sideways across a gap full of magnetic field. For the second gap the magnets have to be turned round
2. Storm: a positive motorbike without handlebars, on a road between thunderclouds and through magnets. Its jets only make it faster or slower. The clouds push it to the right; the magnets push it to the left, and harder the faster it goes. So every stretch has one right speed: 6 m/s where the magnets stand in pairs, 12 where they stand one by one, 4 where they stand in threes. In the big bend there are no magnets, and the clouds alone keep it on the road, at 12. After a fall one starts again from the last quiet stretch; after three falls a light flies ahead at the right speed
3. Rail: an accelerator that throws the robot himself. The current changes direction on a steady beat and pushes him only in the gaps between tubes, so every tube has to take exactly one beat: lengths as 1 : √2 : √3 : 2. In the rack the roots are the diagonals of a square and of a cube. Too slow, and he falls short
4. Spiral: a cyclotron throws him. A slider shares one current between the magnet and the gap. How far he flies depends on the magnet alone, so all of it belongs there
5. Fountain: a magnetic lens gathers sparks that spread from one point, when its slider is at the right place. Then two coils, pushed apart to the ends, hold the sparks between them
6. Ring: a ring has no ends to leak from, but it still leaks until its field is twisted

Three things hold in the whole level: positive is coral red, negative is azure, magnetism is violet. On the title screen a part can be chosen once it has been reached.

`npm test`: robots play every part by the rules alone, without pictures. They check that each part can be done, and only in the ways it should.

It has a few more files than the others: `track.js` the road of part 2 and the rules of the ride, `road.js` how the ride looks, `knobs.js` levers and sliders, `opening.js` the two bridges, `view1.js` the first machines, `linac.js` the accelerator, `kit.js` the buildings, `cloud.js` the thunderclouds, `ink.js` the colours of charges and fields. `/daybreak/?look=b` shows a second, softer look, to compare (`look.js`).
