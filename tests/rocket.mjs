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

// Striped teal shield nose (2) blasts one hazard into bonus stars, then enters a recharge cooldown.
const shielded = new RocketFlight({nose: 2, skipCountdown: true});
shielded.rocks = [{id: 1, kind: 'rock', x: shielded.x, y: shielded.y, r: 26, vx: 0, spin: 0, bounced: false}];
const shieldRes = shielded.advance(1 / 30);
assert.equal(shielded.rocks.length, 0, 'Bubble shield blasts space rocks away');
assert.equal(shielded.collected, 2, 'Blasting a rock awards bonus stars');
assert(!shielded.shieldReady && shielded.shieldCooldown > 3, 'Bubble shield recharges after absorbing a hit');
assert(shieldRes.sounds.includes('bell'));

// Non-shielded hazard hit knocks back altitude, cancels boost/streak and counts as a hit.
const bouncy = new RocketFlight({nose: 0, skipCountdown: true});
bouncy.altitude = 40;
bouncy.boost = 1;
bouncy.streak = 3;
bouncy.rocks = [{id: 1, kind: 'storm', x: bouncy.x + 5, y: bouncy.y, r: 30, vx: 0, spin: 0, bounced: false}];
const bounceRes = bouncy.advance(1 / 30);
assert(bouncy.boing > 0 && bouncy.hits === 1, 'Hazard hit bounces and records a bump');
assert(bouncy.altitude < 36, 'Hazard hit knocks altitude back');
assert.equal(bouncy.boost, 0, 'Hazard hit cancels active boost');
assert.equal(bouncy.streak, 0, 'Hazard hit breaks star streak');
assert.equal(bouncy.mode, 'flying', 'Bouncing never hard-ends the flight');
assert(bounceRes.sounds.includes('drum'));

// Boost consumes charge and recharges by catching stars (2 for Red Turbo Nose, 3 for others).
const fuel = new RocketFlight({nose: 1, skipCountdown: true});
assert.equal(fuel.boostCost, 3);
assert.equal(fuel.triggerBoost(), true, 'Boost starts charged at liftoff');
assert.equal(fuel.triggerBoost(), false, 'Cannot spam boost before recharging');
fuel.stars = Array.from({length: 3}, (_, i) => ({id: 200 + i, x: fuel.x, y: fuel.y, r: 18, phase: 0}));
fuel.advance(1 / 30);
assert.equal(fuel.boostReady, true, 'Catching three stars recharges Turbo Boost');

// Three sky-layer hazards spawn appropriately across sunny sky, sunset and deep space.
const layers = new RocketFlight({world: 3, skipCountdown: true});
layers.altitude = 20; layers.spawnHazard();
assert.equal(layers.rocks.at(-1).kind, 'storm', 'Sunny sky spawns storm clouds');
layers.altitude = 50; layers.spawnHazard();
assert.equal(layers.rocks.at(-1).kind, 'meteor', 'Sunset stratosphere spawns diagonal meteors');
layers.altitude = 80; layers.spawnHazard();
assert.equal(layers.rocks.at(-1).kind, 'rock', 'Deep space spawns slalom rocks');
assert(worlds[3].difficulty > worlds[0].difficulty, 'Later worlds scale up flight difficulty');

// Flight rating rewards clean star-rich flights over bumpy ones.
const ace = new RocketFlight({skipCountdown: true});
ace.collected = 14; ace.hits = 0;
assert.equal(ace.rating, 3);
ace.hits = 5;
assert.equal(ace.rating, 1);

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
assert(trip.fireworks.length >= 2, 'Landing starts automatic celebration fireworks');

// Tapping after landing fires interactive fireworks and hops the rocket.
const fwSound = trip.launchFirework(240, 140);
assert(/^pop[0-7]$/.test(fwSound), 'Firework plays a pentatonic pop chime');
assert.equal(trip.hop, 1, 'Firework tap makes the rocket hop');

// Absurd sights: Flying Greeley Cow moos and drops stars; UFO buddy drops a 4-star shower.
const sights = new RocketFlight({nose: 0, engine: 2, skipCountdown: true});
sights.stars = [];
sights.sights = [
    {id: 10, kind: 'cow', x: sights.x, y: sights.y, vx: 0, vy: 0, r: 36, cheered: false, spin: 0}
];
const cowRes = sights.advance(1 / 30);
assert(cowRes.sounds.includes('moo'), 'Passing the flying cow plays moo');
assert(sights.stars.length >= 3, 'Flying cow drops a golden star shower');

sights.stars = [];
sights.sights = [
    {id: 11, kind: 'ufo', x: sights.x, y: sights.y, vx: 0, vy: 0, r: 38, cheered: false, spin: 0}
];
const ufoRes = sights.advance(1 / 30);
assert(ufoRes.sounds.includes('harp'), 'Passing the friendly UFO chimes');
assert(sights.stars.length >= 4, 'UFO drops a four-star rainbow shower');

// Five consecutive stars trigger Supernova Fever and build a ribbon trail.
const feverRun = new RocketFlight({nose: 0, engine: 0, skipCountdown: true});
feverRun.stars = Array.from({length: 5}, (_, i) => ({id: 50 + i, x: feverRun.x, y: feverRun.y, r: 19, phase: 0}));
const feverRes = feverRun.advance(1 / 30);
assert(feverRes.fever && feverRun.fever > 3, 'Five stars in a row trigger Supernova Fever');
assert(feverRun.trail.length >= 1, 'Flight records exhaust ribbon trail points');

// Boost emits a sonic boom shockwave and grabs nearby stars.
const boom = new RocketFlight({nose: 0, cabin: 0, engine: 1, skipCountdown: true});
boom.stars = [{id: 88, x: boom.x + 80, y: boom.y, r: 19, phase: 0}];
boom.triggerBoost();
assert.equal(boom.shockwaves.length, 1, 'Boost launches a sonic boom shockwave');
assert.equal(boom.collected, 1, 'Pilot boost wave scoops nearby stars');

// Passport save validation.
assert.equal(validPassport({visited: ['moon', 'donut'], world: 2}), true);
for (const bad of [null, {}, {visited: ['pluto']}, {visited: ['moon', 'moon']}, {visited: [], world: 9}]) {
    assert.equal(validPassport(bad), false);
}

console.log('Rocket Lab simulation passed across', worlds.length, 'worlds.');
