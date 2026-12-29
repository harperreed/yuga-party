// ABOUTME: Check that Tiny Town connects brush strokes and serves each separate route.
// ABOUTME: Run with node tests/town.mjs without opening a browser.

import assert from 'node:assert/strict';
import {stroke,traffic,move,neighborhood,readTown,buildingView} from '../town.js';
import {moveMap} from '../town-map.js';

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

const census=()=>neighborhood(lots);
assert.equal(census().population,0);
assert.equal(census().wish,'house');
lots[7]='house';
lots[8]='park';
assert.equal(census().population,1,'Opposite edges are not neighbours');
lots[6]=lots[15]='park';
assert.equal(census().population,2,'Two parks give one benefit');
stroke(lots,5,3,'road');
lots[2]='bakery';
assert.equal(census().population,2,'A park cannot carry traffic');
lots[6]='road';
lots[4]='rail';
assert.equal(census().population,2,'Trains cannot run on roads');
lots[4]='road';
assert.equal(census().population,3);
assert.deepEqual(census().homes.get(7).trips.get('bakery'),[7,6,5,4,3,2]);
assert.equal(census().wish,'school');
assert(census().sites.has(11) && !census().sites.has(9),'Suggest only reachable grass');
lots[11]='school';
lots[12]='pond';
lots[14]='house';
assert.equal(census().population,10,'Two families share four destinations');
assert.equal(census().wish,'house','Happy families invite neighbours');
stroke(lots,3,6,'rail');
assert.equal(census().population,10,'Railways link houses too');
lots[5]='grass';
assert.equal(census().population,4,'Losing a connection affects both families');
lots.fill('house');
assert.equal(census().wish,null,'No hint to overwrite a full map');
console.log('Tiny Town families, journeys, growth and building hints passed.');

const saved=JSON.stringify({peak:80,maps:[lots,Array(80).fill('grass')]});
assert.deepEqual(readTown(saved),{peak:80,maps:[lots,Array(80).fill('grass')]});
for (const invalid of ['{','[]','{"peak":0,"maps":[["road"]]}',JSON.stringify({peak:0,maps:[Array(80).fill('bogus')]}),
    JSON.stringify({peak:-1,maps:[lots]})]) {
    assert.throws(()=>readTown(invalid));
}

lots.fill('grass');
stroke(lots,3,19,'rail');
stroke(lots,9,13,'road');
assert.equal(lots[11],'crossing','Keep both routes through a crossing');
lots[8]='house';
lots[27]='school';
assert.equal(census().population,2,'Switch between rail and road at a crossing');
const crossing=traffic(lots);
assert.equal(crossing.length,2);
for (const vehicle of crossing) {
    move(lots,vehicle,vehicle.type==='road'?4:2);
    assert.equal(vehicle.at,vehicle.type==='road'?13:19,'Vehicles keep to their own routes');
}
stroke(lots,11,11,'grass');
assert.equal(census().population,1);
assert.equal(traffic(lots).length,2,'The rail ends are isolated and the road splits');
stroke(lots,9,13,'road');
stroke(lots,3,19,'rail');
assert.equal(lots[11],'crossing','Lay the track last too');
lots[12]='castle';
stroke(lots,11,14,'rail');
assert.equal(lots[12],'castle','A fast swipe cannot remove a prize');
stroke(lots,11,14,'grass');
assert.equal(lots[12],'grass','Erase a prize on purpose');

lots.fill('grass');
lots[8]='house';
lots[14]='bakery';
stroke(lots,3,19,'pond');
stroke(lots,9,13,'road');
assert.equal(lots[11],'road bridge','Roads span ponds without draining them');
assert.equal(census().population,3,'Families reach the bakery and still enjoy the pond');
assert.deepEqual(census().homes.get(8).trips.get('pond'),[8,9,10,11]);
const [driver]=traffic(lots);
move(lots,driver,4);
assert.equal(driver.at,13,'Drive all the way across water');
stroke(lots,3,19,'rail');
assert.equal(lots[11],'crossing bridge');
const trains=traffic(lots);
assert.equal(trains.length,2);
const blue=trains.find(v=>v.type==='rail');
move(lots,blue,2);
assert.equal(blue.at,19,'A train can cross a road on the water');
stroke(lots,3,19,'pond');
assert.equal(lots[11],'crossing bridge','Water painted last keeps the bridge');
stroke(lots,11,11,'grass');
assert.equal(census().population,1,'Erase the crossing to cut both routes');
assert.equal(traffic(lots).length,2);
stroke(lots,11,11,'road');
stroke(lots,11,11,'pond');
assert.equal(lots[11],'road bridge');
assert.deepEqual(readTown(JSON.stringify({peak:3,maps:[lots]})).maps[0],lots);
console.log('Tiny Town bridges and waterside trips passed.');
const redoSave={peak:3,maps:[lots],redo:[Array(80).fill('grass')]};
assert.deepEqual(readTown(JSON.stringify(redoSave)),redoSave);
for(const redo of [42,[['road']],Array(33).fill(lots)]) {
    assert.throws(()=>readTown(JSON.stringify({...redoSave,redo})));
}
assert.throws(()=>readTown(JSON.stringify({...redoSave,maps:Array(33).fill(lots)})));
assert.equal(readTown(JSON.stringify({...redoSave,redo:Array(32).fill(lots)})).redo.length,32);

const big=Array(720).fill('grass');
const home=24*10+8;
big[home]='house';
big[home-8]='school';
stroke(big,home-7,home-1,'rail');
assert.deepEqual(neighborhood(big).homes.get(home).trips.get('school'),
    Array.from({length:9},(_,i)=>home-i),'Ride across the edge of the starting neighbourhood');
big[23]='house';
big[24]='bakery';
assert.equal(neighborhood(big).population,3,'Do not join the edges of the big map');
stroke(big,719,23,'road');
const highway=traffic(big).find(v=>v.type==='road');
move(big,highway,29);
assert.equal(highway.at,719,'Drive from north to south on the last column');
assert.equal(readTown(JSON.stringify({peak:600,maps:[lots,big]})).maps.length,2);
assert.throws(()=>readTown(JSON.stringify({peak:2,maps:[big.slice(1)]})));
console.log('Tiny Town cross-city routes and mixed-size history passed.');

const start={x:.5,y:.5,zoom:1};
const anchor={x:.75,y:.25};
const zoomed=moveMap(start,anchor,anchor,2);
assert.deepEqual(zoomed,{x:.625,y:.375,zoom:2},'Zoom about the fingers');
assert.deepEqual(moveMap(zoomed,anchor,{x:.5,y:.5},2),{x:.75,y:.25,zoom:2},'Drag the city under the finger');
assert.deepEqual(moveMap(zoomed,anchor,{x:-10,y:10},9),{x:.875,y:.125,zoom:4},'Keep the map in bounds');
assert.deepEqual(moveMap(zoomed,anchor,anchor,.05),start,'Fit all lots at minimum zoom');

assert.deepEqual(buildingView(248,false),{x:.5,y:.5,zoom:3},'Match the starting block');
assert.deepEqual(buildingView(16,false),{x:5/6,y:1/6,zoom:3},'Match the top right block');
assert.deepEqual(buildingView(16,true),{x:1/6,y:5/6,zoom:3},'Turn the block with the phone');
