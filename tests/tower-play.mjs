// ABOUTME: Play the whole Sky Tower climb in a fresh browser on a running site.
// ABOUTME: Switch rooms and screens, revisit space, and start another tower.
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
    click('[data-room=reef]');
    await tap(185,320);
    click('#home');
    browser('reload');
    browser('set','media','reduced-motion');
    open();
    assert.equal(height(),'2 / 30');
    const floors=()=>read('JSON.parse(localStorage.getItem("vogon-tower-v1"))');
    assert.deepEqual(floors().map(f=>f.room),['garden','reef']);
    for (const [w,h] of [[320,568],[568,320],[844,390],[1280,900],[390,844]]) {
        await resize(w,h);
        assert(read(`[...document.querySelectorAll('#tower button:not([hidden])')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
        })`),'Toy controls fit at '+w);
    }
    browser('press','Space');
    assert.equal(height(),'3 / 30','Space drops one floor');
    click('#tower-undo');
    assert.equal(height(),'2 / 30');
    click('#tower-drop');
    click('#tower-view');
    assert.equal(read('document.querySelector("#tower-view").ariaPressed'),'true');
    click('#tower-view');
    for (let n=4;n<=30;n++) {
        await tap(165,345);
        assert.equal(height(),n+' / 30');
    }
    assert.equal(floors().length,30);
    await tap(165,345);
    assert.equal(height(),'30 / 30','Keep the finish until replay');
    click('#home');
    open();
    click('#tower-again');
    assert.equal(height(),'0 / 30');
    assert.equal(floors().length,0);
    assert.equal(browser('errors'),'');
    console.log('Sky Tower touch, keyboard, resize, persistence, space and replay passed.');
});
