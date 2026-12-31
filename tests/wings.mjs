// ABOUTME: Play through all three skies with real aiming, shots and floating pickups.
// ABOUTME: Exercise impacts, recovery, pause and resizing without a browser.
import assert from 'node:assert/strict';
import {Squadron} from '../wings.js';

const game=new Squadron();
const turned=new Squadron();
turned.resize(1300);
turned.fly(0,410);
for(let i=0;i<60;i++) turned.advance(1/60);
turned.resize(310);
assert(turned.x>=31 && turned.aimX>=31,'Keep both wings inside the screen after turning the phone');
const tick=()=>game.advance(1/60);
tick();
assert.equal(game.mode,'ready');
assert(!game.shots.length);
game.fly(120,430);
tick();
assert(game.x<200 && game.shots.length===1);
game.pause();
const frozen=JSON.stringify(game);
game.fly(400,500);
tick();
assert.equal(JSON.stringify(game),frozen);
game.pause();
game.resize(800);
assert(game.x>300 && game.x<400);
game.resize(400);
game.fly(-80,50);
for(let i=0;i<90;i++) tick();
assert(game.x>=25 && game.y>250,'Stay below the enemies and inside the screen');
const hit=()=>{
    game.bolts.push({x:game.x,y:game.y,vx:0,vy:100});
    tick();
};
hit();
assert.equal(game.hearts,2);
hit();
assert.equal(game.hearts,2,'Grace after a collision');
for(let j=0;j<2;j++) {
    for(let i=0;i<130;i++) tick();
    hit();
}
assert.equal(game.hearts,3,'A rescue keeps the child in the game');
assert.equal(game.mode,'flying');
const powers=['wingman','spread','rapid','shield','wingman','spread'];
let bosses=0;
for(let wave=0;wave<7;wave++) {
    assert.equal(game.wave,wave);
    if(game.enemies.some(e=>e.kind==='boss')) bosses++;
    for(let i=0;i<2400 && game.wave===wave && game.mode==='flying';i++) {
        game.fly(game.enemies[0].x,480);
        tick();
    }
    if(wave===6) break;
    assert.equal(game.mode,'flying','No interruption between formations');
    assert.equal(game.wave,wave+1);
    const item=game.pickups[0],power=powers[wave];
    assert.equal(item.power,power);
    const before=game[power];
    if(!wave) {
        assert.equal(before,0,'A drop alone gives no wingman');
        game.pause();
        const y=item.y;
        tick();
        assert.equal(item.y,y);
        game.pause();
        const x=item.x;
        game.resize(800);
        assert.equal(item.x,2*x);
        game.resize(400);
    }
    for(let i=0;i<380 && game.pickups.includes(item);i++) {
        game.fly(item.x,395);
        tick();
    }
    assert.equal(game[power],before+1,'Fly into '+power);
    assert(!game.pickups.includes(item));
    if(wave===0 || wave===4) {
        assert.equal(game.escorts.length,wave===0?1:2);
        const guns=game.escorts;
        game.cooldown=0;
        tick();
        for(const gun of guns) assert(game.shots.some(s=>Math.abs(s.x-gun.x)<3),'Each little ship fires');
    }
    if(wave===1) assert.equal(game.spread,1);
    if(wave===2) {game.cooldown=0;tick();assert(game.cooldown>0 && game.cooldown<.22);}
    if(wave===3) {
        const hearts=game.hearts;
        hit();
        assert.equal(game.hearts,hearts);
        assert.equal(game.shield,0);
    }
}
assert.equal(bosses,1);
assert.equal(game.mode,'flying','Defeating the airship starts the ice route');
assert.equal(game.wave,7);
assert.equal(game.stars,55);
assert(!game.pickups.length);
for(let wave=7;wave<21;wave++) {
    assert.equal(game.wave,wave);
    const boss=game.enemies[0].kind==='boss';
    assert.equal(boss,wave===13 || wave===20);
    if(boss) bosses++;
    for(let i=0;i<3600 && game.wave===wave && game.mode==='flying';i++) {
        game.fly(game.enemies[0].x,460);
        tick();
        assert(game.enemies.every(e=>e.x>=e.r && e.x<=game.width-e.r && e.y+e.r<290));
        assert(game.wingman<=2);
    }
}
assert.equal(bosses,3);
assert.equal(game.mode,'won');
assert(!game.pickups.length);
for(const route of [1,2]) {
    const start=new Squadron(route);
    assert.equal(start.wave,route*7);
    assert.equal(start.mode,'ready');
    assert.equal(start.wingman,0,'Starting from a checkpoint still requires collecting allies');
}
const missed=new Squadron();
missed.fly(40,480);
for(let i=0;i<1800 && missed.wave===0;i++) {
    missed.fly(missed.enemies[0].x,480);
    missed.advance(1/60);
}
assert.equal(missed.pickups.length,1);
missed.fly(missed.pickups[0].x<200?360:40,510);
for(let i=0;i<420;i++) missed.advance(1/60);
assert.equal(missed.pickups.length,0);
assert.equal(missed.wingman,0,'An uncollected ship flies past');
assert.equal(missed.mode,'flying');
console.log('Star Wings flight, recovery, pickups, three routes and 21 stages passed.');
