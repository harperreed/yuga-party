// ABOUTME: Drive Tiny Town with real browser touch events from the building view.
// ABOUTME: Check that pinching leaves the lots and edit history alone.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';

if (!process.argv[2]) throw Error('Usage: node tests/town-touch.mjs SITE_URL');
await withTouch(process.argv[2],async ({send,browser,read,click})=>{
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});
    click('[data-app=town]');
    const width=()=>read('document.querySelector("#town-grid").getBoundingClientRect().width');
    const count=()=>read('document.querySelectorAll("#town-grid button").length');
    const save=()=>read('localStorage.getItem("vogon-town-v1")');
    const touch=(type,...points)=>send('Input.dispatchTouchEvent',{
        type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
    });
    const start=width();
    const before=save();
    await touch('Start',[100,380]);
    await touch('Move',[103,381]);
    await touch('Start',[103,381],[287,381]);
    assert.equal(count(),720,'Pinch directly on the building board');
    assert(Math.abs(width()/start-3)<.01,'Start at the same scale as the building lots');
    await touch('Move',[149,381],[241,381]);
    await touch('End');
    assert(Math.abs(width()/start-1.5)<.01,'Pinch in to see twice as far');
    assert.equal(count(),720,'Lifting both fingers stays on the map');
    await touch('Start',[149,381],[241,381]);
    await touch('Move',[103,381],[287,381]);
    await touch('End');
    assert(Math.abs(width()/start-3)<.01,'Spread to zoom back in');
    await touch('Start',[195,390]);
    await touch('End');
    assert.equal(count(),80,'Tap the map to build again');
    assert.equal(save(),before,'Navigation leaves the save alone');
    assert(read('document.querySelector("[data-town-tool=undo]").disabled'),'No accidental paint');
    await touch('Start',[45,190]);
    await touch('Cancel');
    assert.equal(save(),before,'Cancelling a pending tap leaves the town alone');
    await touch('Start',[45,190]);
    await touch('End');
    const lot=i=>read('document.querySelectorAll("#town-grid button")['+i+'].dataset.tile');
    assert.equal(lot(0),'house','A one-finger tap builds once');
    click('[data-town-tool=road]');
    await touch('Start',[45,190]);
    await touch('Move',[340,190]);
    await touch('Start',[340,190],[125,390]);
    assert.equal(count(),80,'A second finger cannot interrupt a stroke already being drawn');
    await touch('End');
    assert.equal(lot(0),'road');
    assert.equal(lot(7),'road');
    click('[data-town-tool=undo]');
    assert.equal(lot(0),'house','One Undo removes the whole stroke');
    assert.equal(lot(7),'grass');
    const edited=save();
    await touch('Start',[146,390],[244,390]);
    await touch('Move',[110,390],[280,390]);
    await touch('Cancel');
    assert.equal(count(),720);
    assert(width()>start*3,'Spread while building');
    assert.equal(save(),edited,'Cancelling a pinch preserves Redo');
    click('[data-town-tool=redo]');
    assert.equal(lot(7),'road');
    const wheel=modifiers=>send('Input.dispatchMouseEvent',{
        type:'mouseWheel',x:195,y:380,deltaX:0,deltaY:120,modifiers
    });
    await wheel(0);
    assert.equal(count(),80,'An ordinary scroll leaves building active');
    await wheel(2);
    browser('wait','--fn','document.querySelectorAll("#town-grid button").length===720');
    assert(width()<start*3,'A trackpad pinch also zooms from the building board');
    assert.equal(browser('errors'),'');
    console.log('Tiny Town touch zoom, cancellation, taps, strokes and history passed.');
});
