// ABOUTME: Play the whole Sky Tower climb in a fresh browser on a running site.
// ABOUTME: Switch rooms and screens, pass Earth and keep building.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';

if (!process.argv[2]) throw Error('Usage: node tests/tower-play.mjs SITE_URL');
await withTouch(process.argv[2], async ({send, browser, read, click}) => {
    const resize = (width,height) => send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
    await resize(390,844);
    assert(read('!!document.querySelector("[data-app=tower]")'), 'Show Sky Tower on the desktop');
    const open = () => click('[data-app=tower]');
    const height = () => read('document.querySelector("#tower-height").value');
    const tap = async (x,y) => {
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    browser('set','media','reduced-motion');
    open();
    const turn = (type,x,y)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x?[{x,y}]:[]});
    const image = 'document.querySelector("#tower canvas").toDataURL()';
    browser('eval', 'window.beforeTurn='+image+';true');
    await turn('Start',170,345);
    await turn('Move',280,375);
    browser('wait','--fn',image+'!==window.beforeTurn');
    await turn('Move',170,345);
    await turn('End');
    await turn('Start',170,345);
    await turn('Move',170,435);
    await turn('End');
    assert.equal(height(),'0 / 30','Turning back or dragging vertically never drops a brick');
    browser('set','media','light');
    click('[data-room=garden]');
    await tap(180,350);
    assert.equal(height(),'1 / 30');
    browser('wait','--fn','!document.querySelector("#tower-drop").disabled');
    const guest = () => read('document.querySelector("#tower-site").ariaDescription');
    assert.match(guest(), /Bumblebee/);
    const [vx,vy]=read('(()=>{const r=document.querySelector("#tower-site").getBoundingClientRect();return [r.x+r.width*.14,r.y+r.height*.46]})()');
    await tap(vx,vy);
    assert.equal(height(),'1 / 30','A visitor trick never drops a floor');
    click('[data-room=reef]');
    await tap(185,320);
    click('#home');
    browser('reload');
    browser('set','media','reduced-motion');
    open();
    assert.equal(height(),'2 / 30');
    assert.match(guest(), /Kite/);
    const floors=()=>read('JSON.parse(localStorage.getItem("vogon-tower-v1"))');
    assert.deepEqual(floors().map(f=>f.room),['garden','reef']);
    for (const [w,h] of [[320,568],[568,320],[844,390],[1280,900],[390,844]]) {
        await resize(w,h);
        assert(read(`[...document.querySelectorAll('#tower-site,#tower-view,#tower-tools button')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
        })`),'Toy controls fit at '+w);
    }
    browser('press','Space');
    assert.equal(height(),'3 / 30','Space drops one floor');
    click('#tower-undo');
    assert.equal(height(),'2 / 30');
    assert.match(guest(), /Kite/);
    click('#tower-drop');
    click('#tower-view');
    assert.equal(read('document.querySelector("#tower-view").ariaPressed'),'true');
    click('#tower-view');
    for (let n=4;n<30;n++) {
        await tap(165,345);
        assert.equal(height(),n+' / 30');
    }
    await tap(165,345);
    assert.equal(height(),'30 / 60');
    const world = () => read('document.querySelector("#tower-world").textContent');
    assert.equal(world(),'Earth');
    assert.match(guest(), /Solar monarch/);
    await tap(165,345);
    assert.equal(height(),'31 / 60');
    browser('eval','for(let i=31;i<90;i++)document.querySelector("#tower-drop").click();true');
    assert.equal(height(),'90 / 120');
    assert.equal(world(),'Mars');
    const saved=floors();
    click('#tower-view');
    assert.equal(height(),'90 / 90');
    click('#tower-ground');
    assert.equal(height(),'0 / 90');
    assert.equal(world(),'Sky');
    await turn('Start',160,280);
    await turn('Move',160,485);
    await turn('End');
    const floor=()=>read('Number(document.querySelector("#tower-lift").value)');
    assert(floor()>0 && floor()<30);
    const track=read('document.querySelector("#tower-lift").getBoundingClientRect().toJSON()');
    await tap(track.x+track.width/2,track.y+track.height/2);
    assert(Math.abs(floor()-45)<=1);
    assert.equal(world(),'Earth');
    const mid=floor();
    click('#tower-up');
    assert.equal(floor(),mid+1);
    click('#tower-down');
    assert.equal(floor(),mid);
    for(const [w,h] of [[320,568],[568,320],[844,390],[1280,900],[390,844]]) {
        await resize(w,h);
        assert(read(`[...document.querySelectorAll('#tower-tour button,#tower-lift,#tower-view')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
        })`),'Lift controls fit at '+w);
        assert.equal(floor(),mid);
    }
    await tap(165,340);
    await turn('Start',150,320);
    await turn('Move',240,310);
    await turn('Cancel');
    click('#tower-roof');
    assert.equal(height(),'90 / 90');
    click('#tower-build');
    assert.deepEqual(floors(),saved,'Exploring never edits the tower');
    assert.equal(height(),'90 / 120');
    click('#home');
    browser('reload');
    open();
    assert.equal(world(),'Mars');
    assert.equal(floors().length,90);
    click('#tower-undo');
    assert.equal(world(),'Moon');
    click('#tower-drop');
    for(let i=0;i<4;i++) await tap(320,350);
    assert.equal(read('document.querySelector("#tower-level").value'),4);
    await tap(320,350);
    assert.equal(height(),'90 / 120','Topple to the last support');
    assert.equal(read('document.querySelector("#tower-level").value'),0);
    await tap(165,345);
    assert.equal(height(),'91 / 120','Keep playing after falling');
    click('#home');
    browser('eval',`localStorage.setItem('vogon-tower-v1', JSON.stringify(Array.from({length:120},()=>({room:'home',offset:0}))));true`);
    open();
    click('#tower-view');
    const lift=read('document.querySelector("#tower-lift").getBoundingClientRect().toJSON()');
    await tap(lift.x+lift.width/2,lift.y+lift.height/2);
    const selected=floor();
    const site=read('document.querySelector("#tower-site").getBoundingClientRect().toJSON()');
    // This side faces the camera. Its centre projects below the middle of the screen.
    await tap(site.x+site.width/2-15,site.y+site.height/2+16);
    assert.equal(floor(),selected,'A tap on the side wall stays on the selected floor');
    await tap(site.x+site.width/2-15,site.y+site.height/2-16);
    assert.equal(floor(),selected+1,'Tap the room above to visit it');
    assert.equal(browser('errors'),'');
    console.log('Sky Tower touch, keyboard, resize, persistence, space and planets passed.');
});
