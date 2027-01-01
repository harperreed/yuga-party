// ABOUTME: Fly sample rockets through the same physics as Rocket Lab.
// ABOUTME: Check staging, landmarks, parts that change the flight and damaged saves.
import assert from 'node:assert/strict';
import {advance,canDrop,dropStage,extras,fuelFor,landmarks,launch,roomFor,starter,validKit} from '../kit.js';

const part=(kind,art=0,side)=>({kind,art,...(side && {side})});
const engine=(art,side)=>part('engine',art,side),tank=side=>part('tank',0,side),cabin=side=>part('cabin',0,side);
function fly(stack,drop=true) {
    const flight=launch(stack);
    for(let t=0;t<200 && flight.v>=0 && flight.stack.length && flight.h<landmarks.at(-1).at;t+=1/60) {
        advance(flight,1/60);
        if(drop && !flight.fuel && canDrop(flight)) dropStage(flight);
    }
    return flight.top;
}

const first=fly(starter().stack);
assert(first>extras.rocket.at,'The first rocket reaches the first bubble without catching a star');
assert(first<landmarks[0].at,'The clouds need a better rocket or some stars');
assert(fly([engine(0),tank(),cabin()])>first*1.5,'A tank goes higher');
assert(fly([engine(2),tank(),cabin()])>fly([engine(0),tank(),cabin()]),'Three flames beat one');
assert(fly([engine(0),...Array.from({length:6},()=>cabin())])<first/2,'Six pilots weigh the rocket down');
const staged=[engine(2),tank(),engine(0),cabin()];
assert(fly(staged)>1.5*fly(staged,false),'Dropping an empty stage pays off');
assert(fly([engine(2,'volcano'),tank('castle'),engine(2,'truck'),tank('truck'),engine(1,'castle'),tank('rocket'),
    engine(2,'rocket'),tank('ball'),cabin('saucer'),cabin('duck')])>=landmarks.at(-1).at,'A giant rocket reaches Milliways');

const base=fly([engine(0),tank(),cabin()]);
for(const [side,extra] of Object.entries(extras)) {
    assert(extra.magnet || fly([engine(0),tank(side),cabin()])!==base,side+' changes the flight');
}
assert(extras.duck.magnet,'The duck pulls in stars');
assert(fuelFor([engine(0),tank('bear')])>fuelFor([engine(0),tank()]),'The bear packs extra fuel');

const upside=launch([cabin(),tank(),engine(0),cabin()]);
assert.deepEqual([upside.left.length,upside.stack.length],[2,2],'Leave parts below the lowest engine on the pad');
assert.equal(launch([cabin()]).stack.length,0,'A rocket without an engine stays put');
assert.equal(launch([]).stack.length,0);
const design=structuredClone(staged),flight=launch(design);
assert.deepEqual(dropStage(flight).map(p=>p.kind),['engine','tank']);
assert(flight.fuel>0 && !canDrop(flight),'Light the next engine and keep the last one');
assert.deepEqual(design,staged,'Flying never takes the saved design apart');

assert.equal(roomFor(0),3);
assert.equal(roomFor(landmarks[0].at),4);
assert.equal(roomFor(1e9),3+landmarks.length);
assert(Object.values(extras).every((e,i,all)=>!i || e.at>all[i-1].at),'Later bubbles float higher');

const good={best:600,owned:['rocket','duck'],nose:1,stack:[engine(2,'rocket'),tank(),cabin('duck')]};
assert(validKit(starter()) && validKit(good) && validKit({...good,stack:[]}));
for(const bad of [null,3,{},{...good,best:-1},{...good,best:NaN},{...good,best:'9'},{...good,nose:3},{...good,owned:['cow']},
    {...good,owned:['duck','duck']},{...good,owned:'duck'},{...good,owned:['duck']},{...good,best:0,stack:Array(4).fill(tank())},
    {...good,stack:[null]},{...good,stack:[part('wing')]},{...good,stack:[part('toString')]},{...good,stack:[engine(7)]},
    {...good,stack:[tank('constructor')]}]) assert(!validKit(bad),'Reject '+JSON.stringify(bad));
console.log('Rocket kit checks passed');
