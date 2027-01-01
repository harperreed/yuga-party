# Rocket Lab builds taller

Status: dropped on 2026-12-31. Doctor Biz found it too close to the current toy.
Replaced by the construction kit: https://artifacts.porpoise-alkaline.ts.net/p/yuga-party-rocket-kit/
Mockup: https://artifacts.porpoise-alkaline.ts.net/p/yuga-party-rocket-builder/

## Why

Kids like Tiny Town, Sky Tower, Star Wings and Cosmic Roll.
Those four are the only toys that save progress, and they keep changing during play.
In Rocket Lab the parts change nothing in flight, and the flight has no destination.

## What the child sees

- Change the nose, each pilot and the engines, as today. Tap Blast off.
- The next place waits at the top of the sky. Catch stars to light its dots and reach it.
- On arrival the place fills the sky. The rocket then flies home with its picture for the shelf.
- After 2, 5, 9 and 14 places, a new cabin drops into the rocket. The tallest rocket has five.
- Engines fire one, two or three flames, to match their nozzles. More flames steer faster.
- Tap the rocket in flight to use its nose. Red loops. Yellow pulls in the stars. Striped spins.
- Tap a picture on the shelf to visit that place again.
- The rocket and shelf are still there after Home and after a reload.

There are 14 places: seven planets, the Moon, four spacecraft, the Vogon mailbox and Milliways.
The first trip needs three stars. Trips grow to six stars and stay there.

## Goals

- Every part does something the child can see.
- Trips lead back to the builder.
- Play needs no reading. Nothing can be lost, failed or timed.

## Non-goals

- No fuel, crashes, shop or reset key.
- No new part shapes, and no link to other toys.
- No change to the Fleet OS shipyard.

## Approaches

1. Give thin toys growth, surprises and a save. Doctor Biz picked this one, then chose Rocket Lab to go first.
2. Go deeper on the four favorites. They are already the richest toys.
3. Connect the toys. The thin toys have little to contribute yet.

## How it works

- Save the number of places visited and the chosen parts under `vogon-rocket-lab-v1`.
- Derive the shelf, the next place, the star goal and the cabin count from the places visited.
- Keep caught stars when the child lands early. Forget them on reload.
- If the stored value is invalid, leave it untouched. Show “Not saved” and play in memory.
- If storage fails or another tab changed the save, show “Not saved” and play in memory.
- Home stops the flight and any pending arrival. An arrival that has started still counts.
- With reduced motion, skip the falling stars, loops, spins and drops. Keep every reward.
- Show the whole rocket, with all its cabins, on the desktop key.
- Move the toy from `toys.js` into `rocket.js` and `rocket.css`.

## Dana's calls

- All art already ships with the site. Places reuse the Space Pilot sheets.
- Places always arrive in the same order, with the two silliest last.
- After all 14, Blast off tours the places again from the Moon.

## Known weakness

On a phone held sideways, five cabins leave each one about 30 pixels tall.
Widen each cabin's tap area across the arrows, and check it on a phone before shipping.

## Checks

- Add `tests/rocket.mjs` for the route, star goals, cabin counts and rejected saves.
- Extend the universe check: finish a trip, earn a cabin, go Home and find both kept.
- Keep its checks for three pieces per part, the chosen pilot in flight and clearing stars.
- Extend the offline check: finish a trip, reload and find the same shelf and rocket.
- Inspect 320, 390, 568 and 1280 pixels, short landscape and reduced motion.
- Add the new files to `sw.js`, bump its version, and update PRODUCT.md and AGENTS.md.
