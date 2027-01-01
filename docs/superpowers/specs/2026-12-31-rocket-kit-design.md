# Rocket Lab construction kit

Status: Doctor Biz approved the prototype on 2026-12-31.
Prototype: https://artifacts.porpoise-alkaline.ts.net/p/yuga-party-rocket-kit/

## Why

Kids like the toys that grow, surprise them and remember them.
The first redesign kept the old tap-to-swap builder, and Doctor Biz found it too close to the current toy.

## Approaches

1. Add trips and souvenirs to the old builder. Dropped.
2. Build any stack of parts and let its weight, flames and stages decide the height. Picked.

## Decisions

- Place parts in one vertical stack. Strap silly parts on in pairs, so no rocket tips over.
- Each engine starts a stage. Drop the empty stage to lose its weight and light the next engine.
- Every rocket with an engine leaves the pad. Every flight ends under a parachute.
- Nine landmarks set the goals. Each one adds a place on the crane, from three to twelve.
- Eight bubbles hold the silly parts. Each part changes the physics in `kit.js`.
- Save the design, caught parts and best height under `vogon-rocket-kit-v1`.
- Leave a damaged save, or one from another window, untouched. Show “Not saved” and keep playing.

## Known weakness

On a phone held sideways, a twelve-part rocket leaves each part about 15 pixels tall.
