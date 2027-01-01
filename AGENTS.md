# Vogon Universe

Keep the desktop and book static. Serve them over HTTP so browsers can load JavaScript modules.
Keep the art, fonts and audio local except for the opt-in radio stream. Leave old browser saves untouched.
Update the bundled file list in sw.js when you add or move offline assets. Bump its cache version when the bundle changes.
Keep the live radio and the downloadable disk library outside the offline cache.

Use the yuga-party team collection on https://artifacts.porpoise-alkaline.ts.net with the label `dana-sigil.disaster`.

## Checks

Run `node tests/desktop.mjs` for taps, drags and swipes in toy-pages.js.
Run `node tests/roll.mjs` for continuous growth, blocked paths, rebounds, checkpoints and collecting eight planets in roll.js.
The universe check watches the face roll over the top and old prizes shrink in roll-view.js.
The universe and touch checks cover roll-game.js, pointer cancellation, pausing and Home.
The touch check rolls into the first wall. The offline check uses the compass, restores a trip and resets it.
Inspect roll-view.js and roll.css in portrait and landscape. Tap a prize, drag to steer and follow the yellow arrow.
Run `node tests/kit.mjs` for staging, weight, landmarks, side parts and damaged saves in kit.js.
Run `node tests/kit-touch.mjs SITE_URL` for dragging, cancelling, Boom, save conflicts, kit-view.js and kit.css.
The universe check builds from the keyboard in kit-game.js, catches the booster and restores it after Home.
The offline check catches the booster and restores the rocket.
Run `node tests/band.mjs` for concert timing, violin pitches and finger spacing in band.js.
The universe check renders band-audio.js and checks the hand, pads, pause and free play in band-stage.js.
The desktop touch check covers band.css at four screen sizes. The offline check starts a finger song.
Finish Fireflies with ten taps. Try Next, D F J K, Mute and Home. Hide the page during a song.
The universe check renders the short pluck in band-audio.js. The offline check plays all twelve notes of Eggs.
Check that the ninth song fits the chooser at 320, 390, 568 and 1280 pixels.
Run `node tests/guide.mjs` for entries, picture routes and the art and speech pairs in toys/guide/.
It checks the shelves in guide-library.js and the byte ranges of both recordings per topic.
The universe check verifies Safari media routing and release on mute when Audio Session is available.
Check the yellow books in portrait and landscape. Choose a shelf and close it without losing the current fact.
The desktop touch check covers guide.js, guide.css, linked words, history, the picture index and Home.
The offline check decodes every image and recording and exercises playback in guide-voice.js.
Test an incomplete local copy without toys/guide/earth.mp3. Stop the device voice and turn to the Moon.
The universe check covers keyboard navigation and extra facts. Test reader.js with an installed English voice.
Check that Mute and Home stop speech in both Galaxy Guide and Letter Patrol.
Run `node tests/tower.mjs` for stability, saves and the lift camera in tower.js and tower-view.js.
Run `node tests/tower-play.mjs SITE_URL` for touch, keys, rotation, lift travel and tower.css.
Run `node tests/wings.mjs` for all 21 stages, bosses, rescues and pickups in wings.js.
Run `node tests/wings-touch.mjs SITE_URL` for flight, checkpoints, replay, wings-view.js and wings.css.
The universe check covers returning to Build and hiding the sky keys after takeoff.
The offline check visits the ground floor and flies from an ice checkpoint.
Run `node tests/desktop-touch.mjs SITE_URL` with agent-browser for touch navigation and cancellation on the desktop.
The universe check covers all three pages, keyboard focus, Home and key sizes in index.html, computer.js, toy-pages.js and computer.css.
The offline check switches toy pages after the server stops.
Run `node tests/pwa.mjs dist` on a Pages build to check that sw.js rejects a mismatched computer.js.
Run `node tests/pwa-update.mjs` for the reload rules in pwa.js.
The PWA browser check swaps releases mid-game and tests Reload, failed art, reconnect and the update key in index.html.
The Pages check covers the desktop fingerprints that scripts/disks adds to the published worker.

Run `node tests/pwa.mjs` with agent-browser to check the install manifest.
It checks that sw.js serves installed code on captive Wi-Fi and leaves the disk library on the network.
It checks that the browser and sw.js avoid the stale unversioned computer.js URL.
It plays the desktop, Paint, Space Pilot, Sand Lab, Letter Patrol, Star Sums, story, karts and DOS offline.
It draws and erases in paint.js and visits the Moon in pilot.js.
It clicks the road, brakes, drags to steer and resets the trip in bricks.js and city-view.js.
It draws a street and railway in town.js and checks traffic, family trips and restoring edits offline.
It checks that drags extend a road, place a single wish and dismiss prizes without painting.
It checks town.js for off-board drags, interrupted edits, switching tabs, malformed saves and offline Redo.
Run `node tests/town.mjs` for routes, crossings, bridges, split railways, growth, hints and save validation in town.js.
Run `node tests/tower.mjs` for balance, braces, saves, stars, worlds and the camera in tower.js and tower-view.js.
It checks the first 30 visitors in tower-visitors.js. The offline check restores a floor and its visitor after a reload.
Run `node tests/tower-play.mjs SITE_URL` with agent-browser for the climb to Mars, falls, rotation and tower.css at five sizes.
The universe check taps twice during a drop and leaves Sky Tower while the crane moves.
It checks that a mouse click pours sand and D tilts it right in sand.js.
It checks that Letter Patrol clears consecutive shots with reduced motion in letters.js and computer.css.
This covers pwa.js, sw.js, vogon.webmanifest and icons/. Pass a Pages output directory to test that build.

Run `node tests/sand-motion.mjs SITE_URL` with agent-browser on localhost or HTTPS.
It checks sensor access and gravity in sand.js when the screen flips between readings.

Run the five browser checks against a dedicated local origin.
The fleet test writes to the simulated disk on that origin.
Open /tests/universe.html for index.html, computer.css, computer.js and toys.js.
It checks paint.js and paint.css for fill, Clear, Undo and keeping the paper through Home.
It checks pilot.js and pilot.css for manual flight, the map, docking at 18 destinations and Stop.
It checks the rendered map cutouts and counts the grains in the first Sand Lab stroke.
Run `node tests/wings.mjs` for shots, missed pickups, wingmen, rescue, resizing and the airship in wings.js.
Run `node tests/wings-touch.mjs SITE_URL` for continuous steering, catching a wingman, pause, replay and Home in wings.js, wings-view.js and wings.css.
The universe check opens and closes Star Wings. The offline check shoots a drone and loads the Space Pilot art.
It checks bricks.js for towns, steering, brakes, stars, speed pads and switching to the builder.
It checks town.js and town.css for wishes, growth, night, erasing, Clear, Undo and leaving the town through Home.
It checks Redo, new edits after Undo and continuous journeys during building.
It checks the 720-lot city map, distant edits and wish navigation. The offline test moves across the city and rotates the view.
Run `node tests/town.mjs` for zoom bounds and finger positions in town-map.js.
Run `node tests/town-touch.mjs SITE_URL` with agent-browser for town.js and town-map.js.
It uses tests/touch.mjs with the Sand Lab motion check. It checks pinching from the building board, taps, strokes, cancellation and history.
The browser checks switch layers and centre the street map. The offline check drags the gold frame and pans after zooming.
Pinch in and out. Drag back to the start, cancel a touch and turn the phone. Check that no tile changes.
Check the folded map key in town.css at 320, 390, 568, 844 and 1280 pixels.
The Tiny Town unit check covers cross-city trips and saves with both 80- and 720-lot maps.
It checks prize thresholds, placement, playback and erasing a landmark during a show.
Use a fresh origin for this test. It writes a Tiny Town save.
Drive through a town in city-view.js. Check the car, stars and signs at 390 and 1280 pixels.
It checks race.js for steering, rail contact, boosts, star counts, passing and the finish.
It drives 32 seeded courses in race.js. Check that both laps match and every star and boost pad stays reachable.
It runs kart.js and circuit.js in the real window and checks quick track clicks, key release and exit.
It checks sums.js for arithmetic, tap and keyboard aiming, shots, missed waves, bonus stars and the mission result.
It plays Star Sums with the controls in index.html and computer.js. Check pause, Home and the layout in computer.css.
It checks letters.js for alphabet coverage, spelling, reading, shields, timing, hints, pause and exit.
It checks that shots expire during play and pause, and clear when switching lessons or leaving.
It checks sand.js for gravity, material reactions, tilt, brush strokes, pause, undo and exit.
It checks that oil floats, lava ignites plants and oil, and rock stops fire.
Check the Sand Lab tools in computer.css at 320, 390, 568, 844 and 1280 pixels.
Tap Tilt on a phone. Tip both ways in portrait and landscape. Deny motion access and check drawing.
Play Letter Patrol with taps and keys. Check that Mute and Home stop the local English voice.
It checks the driver art before the countdown, cancellation while loading and the radio controls in computer.js.
Test an incomplete local copy without the five driver images. Restore them and tap Retry before racing.
After the checks pass, click “Test live radio and device pause” to check playback and interruption in computer.js.
Play Radio Free Home from the case. Check mute, volume and power.
Race through the night lap. Inspect toys/karts at 390 and 1280 pixels. Tap Again to check a fresh start.
Open /tests/fleet.html for fleet.js, terminal.js, scope.js, fleet.css and the desktop controls.
It checks the shipyard in drive.js, terminal.js, survey.js, rockets.js and projection.js.
It checks the empty bay, each part before and after Fit, and the engine test lock.
It tests idle welding, fitting, first launch and the flight lock in Chart, devices.js and tapes.js.
It checks each part choice on all four ships and saves the design through launch.
This resets the test fleet and drive disks. Use a disposable origin.
It checks drive.js for upgrades, idle earnings, milestone rewards and recovery.
It replays 107 jumps with Boost and loads billion-star saves. It also checks the tour planets from orbit.js.
It checks the radio in drive.js and terminal.js for distinct pictures, free tuning and automatic bulletins.
It checks Crew ID hints, boarding, double jumps and repaired saves in drive.js and terminal.js.
It follows the Heart of Gold through survey.js, orbit.js, instruments.js and the desktop.
It checks the white hull in rockets.js and renders the hidden drive from four angles with projection.js.
It checks Auto exhaust in survey.js and projection.js, the cup in fleet.css and the docked test stand.
Tap the bridge ship for stars. Drag it to turn without jumping.
That page also checks the meshes in rockets.js and the live viewer in projection.js and survey.js.
It checks devices.js, the instrument editors, BASIC, the disk viewer and edits in another terminal.
It runs cpu.wasm through machine.js and checks tapes.js, orbit.js and instruments.js.
Open /tests/dos.html for the PC in pc/, both shell controls, the inbox and RAM files in devices.js.
This runs DOSBox and the actual ROCKET.COM program. Check the SHELL indicator and test the prompt with a physical keyboard too.
For a shell upgrade, reload a browser with the previous release cached. Test F9 and EXIT without clearing site data.
Update the import maps in index.html and pc/index.html when cached modules would break a changed interface.
Open /tests/drives.html for pc/drives.js, cabinet.js, peripherals.js, pc.js, disk assets and pc/stick.com.
It checks one-tap launch, cancellation, Setup and the System credits in pc/index.html and pc/cabinet.js.
It verifies that each notice loads separately from Import.
It writes test copies to IndexedDB. Use a disposable origin.
The fixture tests/media.zip contains an ISO, a DOS floppy and a ZIP with one START.BAT each.
Run `node tests/disks.mjs` for scripts/disks and pc/drives.js. This uses temporary local libraries.
Test the published cabinet on a local copy with a staged sample in pc/library/. Tap it once to run START.BAT and send POST.TXT.
On a full Pages build, tap Wolfenstein 3D and check that WOLF3D runs without the program picker.
Check that Disk shows TRANSFER. Check the long floppy label at both widths.
Run `node tests/pages.mjs` for the Pages build in scripts/disks and the downloads in scripts/archive.json.
Use the Node version in .node-version. The test checks real Archive downloads, a missing ZIP and an incorrect checksum.
It also checks optional rights notes and DOS filename handling in pc/drives.js with real ZIP entries.
Build with `node scripts/disks build-pages` in a fresh checkout. Serve dist/ and boot each downloaded disk through Shell.
Pages regenerates the public library from the manifest. Preserve the private target's pc/library/ across Tailscale deployments.
Open /tests/party.html for story.html, book.css, book.js and music.js.
The audio tests render music.js into real samples.
Check the art, navigation and sound controls at 1280 and 390 pixels.

Run scripts/computer check for machine/cpu.rs, machine/tests.rs and the checked-in cpu.wasm.
Use mise with Rust 1.99.0 and the wasm32-unknown-unknown target.
After editing the Rust core, run scripts/computer build. Commit the verified binary with its source.
Run scripts/pc check with NASM for pc/rocket.asm and pc/rocket.com.
Run scripts/pc build after editing the assembly. Keep the DOSBox sources and license with the worker.
Run scripts/stick check with NASM for pc/stick.asm and pc/stick.com. Rebuild with scripts/stick build.

## Design

Use the computer guide in .impeccable/computer/DESIGN.md for the desktop and toys.
Keep DESIGN.md as the guide for the standalone story.
