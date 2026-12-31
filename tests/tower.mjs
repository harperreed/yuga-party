// ABOUTME: Check Sky Tower's crane, one-floor drops, rewards and replay.
// ABOUTME: Run with node tests/tower.mjs without opening a browser.
import assert from 'node:assert/strict';
import {Tower, goal} from '../tower.js';

const tower = new Tower();
assert.equal(goal, 30);
assert.equal(tower.floors.length, 0);
assert(tower.drop('garden', 0));
assert(!tower.drop('reef', .1), 'One room at a time');
assert.equal(tower.floors.length, 1);
assert.equal(tower.stars, 1);
assert(!tower.again(), 'No reset in the middle of a climb');
tower.advance(.2);
assert(tower.falling);
tower.advance(.6);
assert(!tower.falling);
assert(tower.drop('reef', -.48), 'Even the widest miss lands');
assert.equal(tower.stars, 1);
const restored = new Tower(JSON.stringify(tower.floors));
assert.deepEqual(restored.floors, tower.floors);
assert.equal(restored.stars, 1);
assert.equal(restored.floors[1].room, 'reef');
assert(restored.undo());
assert.equal(restored.floors.length, 1);
assert(restored.drop('reef', .45));
assert(!restored.undo(), 'Finish snapping before undo');
restored.advance(1);
for (let i = 2; i < goal; i++) {
    assert(restored.drop('home', .48));
    if (i === goal - 1) assert(!restored.again(), 'Wait until the final floor lands');
    restored.advance(1);
}
assert(restored.complete);
assert.equal(restored.stars, 1);
assert(!restored.drop('garden', 0), 'Never overshoot the roof');
assert(new Tower(JSON.stringify(restored.floors)).complete);
assert(restored.again());
assert.equal(restored.floors.length, 0);
assert.equal(restored.stars, 0);
assert(!restored.undo());
for (const bad of ['null','oops','[{}]','[{"room":"home","offset":999}]',
    JSON.stringify(Array(goal+1).fill({room:'home', offset:0}))]) {
    assert.throws(() => new Tower(bad));
}
console.log('Sky Tower floors, stars, saves and replay passed.');

const {towerCamera} = await import('../tower-view.js');
for (const [w,h] of [[350,690],[530,190],[1180,665]]) {
    const {base,scale} = towerCamera(w,h,goal,true,true);
    assert(base + 4*scale < h, 'See the base plate at the finish');
    assert(base - 31*1.65*scale > h*.2, 'Leave room for the flag and celebration');
}
