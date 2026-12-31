// ABOUTME: Play through all three skies with real aiming, shots and power choices.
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
const choices=['spread','rapid','shield','rapid','shield','spread'];
let bosses=0;
for(let wave=0;wave<7;wave++) {
    assert.equal(game.wave,wave);
    if(game.enemies.some(e=>e.kind==='boss')) bosses++;
    for(let i=0;i<2400 && game.mode==='flying';i++) {
        game.fly(game.enemies[0].x,480);
        tick();
    }
    if(wave===6) break;
    assert.equal(game.mode,'upgrade','Clear wave '+wave);
    const score=game.stars;
    assert(score>0);
    assert(!game.choose('other'));
    assert(game.choose(choices[wave]));
    assert(!game.choose('shield'),'Only one upgrade per wave');
    if(wave===0) {tick();assert.equal(game.shots.length,3);}
    if(wave===1) {tick();assert(game.cooldown>0 && game.cooldown<.22);}
    if(wave===2) {
        const hearts=game.hearts;
        hit();
        assert.equal(game.hearts,hearts);
        assert.equal(game.shield,0);
    }
}
assert.equal(bosses,1);
assert.equal(game.mode,'won');
assert(game.stars>=30);
console.log('Star Wings flight, recovery, 6 upgrades, boss and finish passed.');
