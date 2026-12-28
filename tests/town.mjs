// ABOUTME: Check that Tiny Town connects brush strokes and serves each separate route.
// ABOUTME: Run with node tests/town.mjs without opening a browser.

import assert from 'node:assert/strict';
import {stroke,traffic,move} from '../town.js';

const lots=Array(80).fill('grass');
stroke(lots,0,2,'road');
stroke(lots,2,18,'road');
stroke(lots,7,7,'road');
stroke(lots,8,8,'road');
stroke(lots,75,79,'rail');
let fleet=traffic(lots);
assert.equal(fleet.length,2,'Adjacent row ends do not join');
const [car,train]=fleet;
assert.equal(car.type,'road');
assert.equal(train.type,'rail');
for(const next of [1,2,10,18,10]) {
    move(lots,car,1);
    assert.equal(car.at,next,'Turn the corner and come back from a dead end');
}
move(lots,train,2.25);
assert.equal(train.at,77);
assert.equal(train.progress,.25);
stroke(lots,77,77,'grass');
fleet=traffic(lots,fleet);
assert.equal(fleet.length,3,'Each half of a split railway gets a train');
assert.equal(fleet[0],car,'Editing another route keeps the car in place');
assert(!fleet.includes(train),'Remove the train from the erased track');
lots.fill('grass');
stroke(lots,0,79,'rail');
const [engine]=traffic(lots);
for(let i=0;i<16;i++) move(lots,engine,1);
assert.equal(engine.at,79,'A fast diagonal drag leaves one connected path');
lots.fill('grass');
assert.deepEqual(traffic(lots,fleet),[]);
console.log('Tiny Town roads, rails, turns, split routes and continuous strokes passed.');
