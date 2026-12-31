// ABOUTME: Check Sky Tower's crane, one-floor drops, rewards and planets.
// ABOUTME: Run with node tests/tower.mjs without opening a browser.
import assert from 'node:assert/strict';
import {Tower} from '../tower.js';

import {worldAt, interval as goal, towerCamera} from '../tower-view.js';
import {visitorName, visitorSpot} from '../tower-visitors.js';

const tower = new Tower();
assert.equal(goal, 30);
assert.equal(tower.floors.length, 0);
assert(tower.drop('garden', 0));
assert(tower.drop('reef', .1), 'A rapid tap adds another room');
assert.equal(tower.floors.length,2);
tower.advance(1);
assert(tower.undo());
assert.equal(tower.floors.length, 1);
assert.equal(tower.stars, 1);
tower.drop('home',.4);
tower.advance(.2);
assert(tower.falling);
tower.advance(.6);
assert(tower.undo());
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
    assert(restored.drop('home', i%2 ? .48 : -.48));
    restored.advance(1);
}
assert.equal(restored.stars, 1);
assert.equal(worldAt(restored.floors.length).name,'Earth');
const endless = new Tower(JSON.stringify(restored.floors));
for (let i=30;i<300;i++) assert(endless.drop('garden', 0));
assert.equal(endless.stars,271);
assert.equal(new Tower(JSON.stringify(endless.floors)).floors.length,300);
assert.equal(worldAt(29).name,'Sky');
assert.equal(worldAt(60).name,'Moon');
assert.equal(worldAt(90).name,'Mars');
assert.notEqual(worldAt(300).name,worldAt(330).name);
assert.notEqual(worldAt(30000).name,worldAt(30030).name);
assert(!new Tower().undo());
const tilted = new Tower(JSON.stringify(Array(6).fill({room:'home',offset:.4})));
tilted.drop('garden',0);
assert.equal(tilted.lean,3,'A centred brick immediately helps a leaning older save');
tilted.drop('garden',.4);
assert.equal(tilted.floors.length,8);
for (const side of [-1,1]) {
    const game = new Tower();
    for(let i=0;i<10;i++) game.drop('home',0);
    game.drop('reef',side*.45);
    game.drop('home',0);
    assert.equal(game.lean,0,'The middle steadies the tower');
    game.drop('reef',-side*.45);
    game.drop('reef',side*.45);
    assert.equal(game.lean,0,'Balance with the opposite side');
    for(let i=0;i<4;i++) game.drop('garden',side*.45);
    assert.equal(game.lean,4*side);
    assert.equal(new Tower(JSON.stringify(game.floors)).lean,4*side);
    game.drop('home',side*.45);
    assert.equal(game.wreck.side,side);
    assert.equal(game.floors.length,10,'Only the unsupported section falls');
    assert.equal(game.lean,0);
    assert.equal(game.stars,10);
    game.advance(1);
    assert(!game.wreck);
    assert(game.drop('garden',0));
}
for (const bad of ['null','oops','[{}]','[{"room":"home","offset":999}]']) {
    assert.throws(() => new Tower(bad));
}
const visitors = Array.from({length:goal}, (_,i)=>visitorName(i+1));
const resting = visitorSpot(350,650,1,0,0,false);
const jumping = visitorSpot(350,650,1,0,.5,false);
assert(jumping.y<resting.y && jumping.radius>resting.radius,'Tap target follows a jumping visitor');
assert.equal(visitorName(0), undefined);
assert.notEqual(visitorName(goal+1), visitorName(1));
assert(visitors.every(Boolean));
assert.equal(new Set(visitors).size, goal, 'Each floor gets a different visitor');
assert.equal(visitors.at(-1), 'Solar monarch');
for (const [w,h] of [[350,690],[530,190],[1180,665]]) {
    assert.notEqual(towerCamera(w,h,2).pitch,towerCamera(w,h,45).pitch);
    const high = towerCamera(w,h,100000);
    assert(Math.abs(high.base - 100001*1.65*high.scale - h*.59)<.001);
    const short=towerCamera(w,h,3,3);
    assert(short.base+3*short.scale<h && short.base-4*1.65*short.scale>0,'Fit the whole short tower');
    for(const floors of [30,120,100000]) {
        for(const floor of [0,floors/2,floors]) {
            const {base,scale,first,end}=towerCamera(w,h,floors,floor);
            const y=base-(floor+.5)*1.65*scale;
            assert(scale>=8 && y>0 && y<h,'Keep the selected room visible and detailed');
            assert(end-first<45,'Only draw the floors near the camera');
            assert(first<=floor && end>=floor);
            if(!floor) assert(base+3*scale<h,'See the lawn');
            if(floor===floors) assert(y>h*.15,'See the flag');
        }
    }
}
console.log('Sky Tower taps, worlds, camera, visitors and tall saves passed.');
