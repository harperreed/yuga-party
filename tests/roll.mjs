// ABOUTME: Roll a fresh speck to the last planet using the same steering as the game.
// ABOUTME: Check size gates, travel, replay and restoring an interrupted trip.
import assert from 'node:assert/strict';
import {Dustball,planets,levels,measure} from '../roll.js';

const game=new Dustball();
for(const [x,z] of [[1,0],[0,1],[-.6,-.8]]) {
    const ball=new Dustball();
    ball.items=[];
    for(let i=0;i<12;i++) ball.step(1/60,x,z);
    const angle=Math.hypot(ball.x,ball.z)/(ball.diameter/2);
    const top=ball.axes?.[1];
    assert(top && Math.hypot(top.x-x*Math.sin(angle),top.y-Math.cos(angle),top.z-z*Math.sin(angle))<1e-9,
        'The body turns with distance and heading before the first catch');
    ball.stop();
    const pose=structuredClone(ball.axes);
    ball.step(1/60,0,0);
    assert.deepEqual(ball.axes,pose,'The body rests when the ball stops');
}
assert.equal(game.metres,.000001);
assert.equal(measure(game.metres),'1 µm');
assert.equal(measure(.001),'1 mm');
assert.equal(measure(.1),'10 cm');
assert.equal(measure(1),'1 m');
assert.equal(measure(1000),'1 km');
assert.equal(planets.length,8);
const last=new Dustball({level:levels.length-1,count:7,worlds:planets.slice(0,7).map(p=>p.name)});
const position={...last.items[0]};
last.step(1/60,0,0);
assert.deepEqual(last.items[0],position,'A stationary planet stays put');
assert.equal(new Set(planets.map(p=>p.name)).size,8);
assert.equal(game.total,0);
assert(!game.items.some(item=>item.z>0 && item.z<3 && Math.abs(item.x)<1 && !game.canTake(item)),
    'Keep a clear path to the first prize');
assert(!game.canTake(game.items.find(item=>item.size>game.diameter)));
const obstacle=game.items.find(item=>!game.canTake(item));
game.items=[obstacle];
obstacle.x=0;
obstacle.z=3;
let rebounded=false;
for(let i=0;i<120;i++) {
    game.step(1/60,0,1);
    assert(Math.abs(obstacle.z+game.z-3)<1e-8 && Math.abs(obstacle.x+game.x)<1e-8,
        'A large obstacle stays where it was hit');
    assert(obstacle.z>=(game.diameter+obstacle.size)/2-1e-8,'Holding forward cannot cross a wall');
    if(game.vz<0) rebounded=true;
}
assert(rebounded,'Bounce back after a direct hit');
for(let i=0;i<45;i++) game.step(1/60,1,0);
assert(game.x>2,'Steer away from a wall');
assert.equal(game.total,0,'A big item must wait until the ball grows');

const crossing=new Dustball({level:0,count:7,worlds:[],art:[0,1,0,2,0,1,2]});
const landmark={art:4,name:'Dust',x:0,z:3,size:1.96};
const seed={art:2,name:'Crystal',x:0,z:.8,size:.9};
crossing.items=[landmark,seed];
assert(!crossing.canTake(landmark));
const before=crossing.diameter;
assert.equal(crossing.step(1/60,0,0),seed);
assert(crossing.diameter>before && crossing.items.includes(landmark),'Grow in place across the old reset');
assert.equal(crossing.stuck.length,8,'Keep the shell through growth');
assert(crossing.canTake(landmark),'A former obstacle now fits');
let collected;
for(let i=0;i<50 && !collected;i++) collected=crossing.step(1/60,0,1);
assert.equal(collected,landmark,'Return for the same landmark');
const behind=new Dustball();
const open={x:3,z:0,size:.6};
behind.items=[open,{x:0,z:1.2,size:.6},{x:0,z:1.6,size:2}];
assert.equal(behind.nearest(),open,'Do not point at a prize buried in the near edge of a wall');

const trip=new Dustball();
let size=trip.metres;
const visited=new Set(),worlds=new Set();
for(let frame=0;frame<60*300 && !trip.finished;frame++) {
    visited.add(trip.level);
    const goal=trip.nearest();
    assert(goal && trip.canTake(goal),'Always offer something small enough');
    const distance=Math.hypot(goal.x,goal.z);
    const picked=trip.step(1/60,goal.x/distance,goal.z/distance);
    assert(trip.items.length<130 && trip.stuck.length<=24,'Keep the world bounded');
    if(picked) {
        if(picked.planet) worlds.add(picked.name);
        assert(trip.metres>=size);
        size=trip.metres;
        const restored=new Dustball(trip.save());
        assert.equal(restored.metres,size);
        assert.equal(restored.total,trip.total);
        assert.deepEqual(restored.worlds,trip.worlds);
        assert.equal(restored.finished,trip.finished);
        assert.deepEqual(restored.stuck.map(p=>p.art),trip.stuck.map(p=>p.art),'Keep the same souvenirs through Home');
        if(!restored.finished) assert(restored.nearest());
    }
}
assert(trip.finished);
assert.equal(visited.size,levels.length);
assert.deepEqual([...worlds].sort(),planets.map(p=>p.name).sort());
assert(trip.metres>140000000);
const score=trip.total;
trip.step(.05,1,0);
assert.equal(trip.total,score);
for(const bad of [null,{}, {level:-1},{level:900}, {...trip.save(),worlds:['Earth','Earth']},
    {...trip.save(),worlds:['Mars','Atlantis']},{...trip.save(),level:1}]) {
    assert.equal(new Dustball(bad).total,0);
}
const run=new Dustball();
for(let i=0;i<60*10;i++) run.step(1/60,0,1);
assert.equal(run.total,1,'Holding forward earns a first prize, then requires a turn');
assert.equal(new Dustball().total,0);
console.log('Collected',score,'objects through',visited.size,'scales and all eight planets.');
