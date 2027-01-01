// ABOUTME: Exercise Rocket Lab countdown, part powers, rings, rocks, landing and passport saves.
// ABOUTME: Keep simulation checks deterministic and independent of DOM or Canvas APIs.

import assert from 'node:assert/strict';
import {RocketFlight, validPassport, worlds} from '../rocket.js';

// Countdown transitions to flying with ignition sound.
const launch = new RocketFlight({nose: 0, cabin: 0, engine: 0, world: 0});
assert.equal(launch.mode, 'countdown');
let ignited = false;
for (let i = 0; i < 60 && launch.mode === 'countdown'; i++) {
    const res = launch.advance(1 / 30);
    if (res.sounds.includes('ignition')) ignited = true;
}
assert.equal(launch.mode, 'flying', 'Countdown completes into flight');
assert(ignited, 'Liftoff fires ignition cue');

// Turbo nose (0) climbs faster than standard nose (1).
const turbo = new RocketFlight({nose: 0, engine: 0, skipCountdown: true});
const normal = new RocketFlight({nose: 1, engine: 0, skipCountdown: true});
turbo.stars = []; turbo.rings = []; turbo.rocks = [];
normal.stars = []; normal.rings = []; normal.rocks = [];
for (let i = 0; i < 60; i++) {
    turbo.advance(1 / 30);
    normal.advance(1 / 30);
}
assert(turbo.altitude > normal.altitude, 'Red turbo nose climbs faster');

// Yellow antenna nose (1) magnetically pulls nearby stars into the ship.
const magnet = new RocketFlight({nose: 1, skipCountdown: true});
magnet.stars = [{id: 99, x: magnet.x + 110, y: magnet.y, r: 19, phase: 0}];
magnet.rings = []; magnet.rocks = [];
for (let i = 0; i < 45; i++) magnet.advance(1 / 30);
assert(magnet.collected >= 1, 'Yellow antenna nose pulls nearby stars in');

// Striped teal shield nose (2) turns space rocks into bonus stars; other noses bounce harmlessly.
const shielded = new RocketFlight({nose: 2, skipCountdown: true});
shielded.rocks = [{id: 1, x: shielded.x, y: shielded.y, r: 26, vx: 0, spin: 0, bounced: false}];
const shieldRes = shielded.advance(1 / 30);
assert.equal(shielded.rocks.length, 0, 'Bubble shield blasts space rocks away');
assert.equal(shielded.collected, 2, 'Blasting a rock awards bonus stars');
assert(shieldRes.sounds.includes('bell'));

const bouncy = new RocketFlight({nose: 0, skipCountdown: true});
bouncy.rocks = [{id: 1, x: bouncy.x + 5, y: bouncy.y, r: 26, vx: 0, spin: 0, bounced: false}];
const bounceRes = bouncy.advance(1 / 30);
assert(bouncy.boing > 0, 'Non-shielded rocket bounces playfully off space rocks');
assert.equal(bouncy.mode, 'flying', 'Bouncing never ends the flight');
assert(bounceRes.sounds.includes('drum'));

// Flying through a boost ring triggers boost and advances altitude.
const ringRun = new RocketFlight({nose: 0, cabin: 2, engine: 2, skipCountdown: true});
ringRun.rings = [{id: 7, x: ringRun.x, y: ringRun.y, rx: 46, hit: false}];
const beforeAlt = ringRun.altitude;
const ringRes = ringRun.advance(1 / 30);
assert(ringRun.boost > 1 && ringRun.altitude > beforeAlt + 4, 'Speed rings boost speed and altitude');
assert(ringRes.sounds.includes('whistle'), 'Alien pilot cheers on boost ring');

// Complete climb to 100 altitude transitions smoothly through landing to landed celebration.
const trip = new RocketFlight({nose: 0, cabin: 1, engine: 2, world: 3, skipCountdown: true});
trip.altitude = 99;
let landed = false;
for (let i = 0; i < 120 && !landed; i++) {
    const res = trip.advance(1 / 30);
    if (res.landed) landed = true;
}
assert(landed && trip.mode === 'landed', 'Rocket touches down cleanly on Donut Station');
assert(trip.confetti.length >= 30, 'Landing launches celebration confetti');

// Passport save validation.
assert.equal(validPassport({visited: ['moon', 'donut'], world: 2}), true);
for (const bad of [null, {}, {visited: ['pluto']}, {visited: ['moon', 'moon']}, {visited: [], world: 9}]) {
    assert.equal(validPassport(bad), false);
}

console.log('Rocket Lab simulation passed across', worlds.length, 'worlds.');
