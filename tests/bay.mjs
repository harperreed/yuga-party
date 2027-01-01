// ABOUTME: Exercise Bubble Bay blowing, giant splits, swipe chains, critters and saves.
// ABOUTME: Keep pure simulation checks fast and independent of DOM and Canvas APIs.

import assert from 'node:assert/strict';
import {Bay, critters, validBay} from '../bay.js';

const bay = new Bay();
assert.equal(bay.found.length, 0);
assert.equal(bay.bubbles.length, 3, 'Start with welcoming bubbles');

// Blow bubbles and check surprise bubble appearance.
const first = bay.blow();
assert.equal(first.length, 5, 'Blow five bubbles from the whale');
const surprise = bay.bubbles.find(b => b.kind === 'surprise');
assert(surprise && surprise.critter, 'First blow offers an undiscovered critter');

// Pop the surprise bubble and verify critter rescue + save round-trip.
for (let i = 0; i < 15; i++) bay.advance(1 / 30);
const rescue = bay.popAt(surprise.x, surprise.y);
assert(rescue.popped >= 1);
assert.equal(rescue.freed.length, 1);
assert.equal(bay.found.length, 1);
assert.equal(bay.swimmers.length, 1);

const restored = new Bay(bay.save());
assert.deepEqual(restored.found, bay.found, 'Restore discovered critters from save');
assert.equal(restored.swimmers.length, 1);

// Press and hold to inflate a giant bubble, then pop to split into six minis.
bay.bubbles = [];
bay.startCharge();
for (let i = 0; i < 30; i++) bay.advance(1 / 30);
assert(bay.charging.r > 40, 'Holding inflates a giant bubble');
const launched = bay.releaseCharge();
assert.equal(launched.giant, true);
assert.equal(bay.bubbles.length, 1);
const giant = bay.bubbles[0];
const split = bay.popAt(giant.x, giant.y);
assert.equal(split.giant, true);
assert.equal(bay.bubbles.length, 6, 'Giant bubble splits into six mini bubbles');

// Quick tap charge falls back to a normal blow.
bay.startCharge();
bay.advance(.05);
const quick = bay.releaseCharge();
assert.equal(quick.giant, false);
assert.equal(quick.bubbles.length, 5);

// Swipe across a line of bubbles and verify rising pentatonic chain pitch.
bay.bubbles = [
    bay.makeBubble({x: 100, y: 200, vx: 0, vy: 0, r: 22, hue: 190}),
    bay.makeBubble({x: 160, y: 200, vx: 0, vy: 0, r: 22, hue: 220}),
    bay.makeBubble({x: 220, y: 200, vx: 0, vy: 0, r: 22, hue: 260})
];
bay.chain = 0;
bay.lastPop = -10;
const swipe = bay.swipe(80, 200, 240, 200);
assert.equal(swipe.popped, 3, 'Swipe pops every bubble along the path');
assert.equal(swipe.chain, 2, 'Consecutive pops climb the pentatonic chain');
assert.deepEqual(swipe.sounds, ['pop0', 'pop1', 'pop2']);

// Rainbow bubble chain-pops nearby bubbles.
bay.bubbles = [
    bay.makeBubble({x: 200, y: 240, vx: 0, vy: 0, r: 28, hue: 100, kind: 'rainbow'}),
    bay.makeBubble({x: 250, y: 240, vx: 0, vy: 0, r: 20, hue: 180, kind: 'normal'}),
    bay.makeBubble({x: 150, y: 260, vx: 0, vy: 0, r: 20, hue: 220, kind: 'normal'})
];
const rain = bay.popAt(200, 240);
assert.equal(rain.rainbow, true);
assert.equal(rain.popped, 3, 'Rainbow bubble pops nearby bubbles too');

// Freeing all eight critters triggers celebration fountain.
const full = new Bay({found: critters.slice(0, 7).map(c => c.id)});
const lastCritter = critters[7];
full.bubbles = [full.makeBubble({x: 240, y: 260, vx: 0, vy: 0, r: 36, hue: 46, kind: 'surprise', critter: lastCritter.id})];
const finale = full.popAt(240, 260);
assert.equal(finale.allFound, true);
assert.equal(full.found.length, critters.length);
assert(full.celebrate > 2 && full.bubbles.length >= 10, 'Celebrate finding all eight critters with a bubble fountain');

// Poke and call swimmers.
const swimmer = full.swimmers[0];
const poked = full.pokeCritter(swimmer.x, swimmer.y);
assert.equal(poked.id, swimmer.id);
assert(swimmer.trick > 1);
const called = full.callCritter(lastCritter.id);
assert.equal(called.id, lastCritter.id);

// Reset clears found critters and swimmers.
full.reset();
assert.equal(full.found.length, 0);
assert.equal(full.swimmers.length, 0);
assert.equal(full.bubbles.length, 3);

// Save validation rejects malformed inputs.
for (const bad of [null, {}, {found: 'octopus'}, {found: ['kraken']}, {found: ['octopus', 'octopus']}]) {
    assert.equal(validBay(bad), false);
    assert.equal(new Bay(bad).found.length, 0);
}

// Keep active bubble count bounded even when spamming giant bubbles.
const spam = new Bay();
for (let i = 0; i < 45; i++) {
    spam.startCharge();
    spam.advance(.35);
    spam.releaseCharge();
}
assert(spam.bubbles.length <= 36, 'Cap total bubbles including giant bubbles');

console.log('Bubble Bay simulation passed across', critters.length, 'critters.');
