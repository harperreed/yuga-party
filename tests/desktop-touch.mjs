// ABOUTME: Swipe the home screen in a touch browser on a disposable origin.
// ABOUTME: Check taps, abandoned swipes, page selection and Home after a toy.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';

if (!process.argv[2]) throw Error('Usage: node tests/desktop-touch.mjs SITE_URL');
await withTouch(process.argv[2], async ({send, browser, read, click}) => {
    await send('Emulation.setDeviceMetricsOverride', {width:390, height:844, mobile:true, deviceScaleFactor:1});
    const visible = () => read('[...document.querySelectorAll("[data-app]")].filter(b=>b.offsetWidth).map(b=>b.dataset.app)');
    const first = visible();
    assert.equal(first.length, 6, 'Show just six toys on the home screen');
    const touch = (type, x, y) => send('Input.dispatchTouchEvent', {
        type:'touch' + type, touchPoints:x === undefined ? [] : [{x,y}]
    });
    const swipe = async (toy, dx, end) => {
        const {x,y,width,height} = read(`document.querySelector('[data-app="${toy}"]').getBoundingClientRect().toJSON()`);
        const cx = x + width/2, cy = y + height/2;
        await touch('Start', cx, cy);
        await touch('Move', cx + dx, cy);
        if (end === 'return') await touch('Move', cx, cy);
        await touch(end === 'cancel' ? 'Cancel' : 'End');
    };
    await swipe('town', -90, 'cancel');
    await swipe('town', -90, 'return');
    assert.deepEqual(visible(), first, 'A cancelled or reversed swipe never launches the toy');
    await swipe('town', -90);
    const second = visible();
    assert.equal(second.length, 4);
    await swipe('whale', -80);
    const third = visible();
    assert.equal(third.length, 6);
    assert(third.includes('wings'));
    assert.equal(new Set([...first,...second,...third]).size, 16, 'Reach every toy by swiping');
    click('[data-app=roll]');
    browser('wait','--fn','document.querySelector("#roll canvas")?.width>1');
    const surface=read('document.querySelector("#roll canvas").getBoundingClientRect().toJSON()');
    const x=surface.x+surface.width/2,y=surface.y+surface.height*.31;
    await touch('Start',x,y);
    await touch('Move',x,y-24);
    browser('wait','--fn','Number(document.querySelector("#roll-score").value)>0');
    browser('wait','--fn','document.querySelector("#roll-toast").textContent==="Too big! Go around"');
    assert.equal(read('document.querySelector("#roll-score").value'),'1','Stop at the first wall');
    await touch('Cancel');
    click('#roll-pause');
    const score=read('document.querySelector("#roll-score").value');
    click('#home');
    click('[data-app=roll]');
    assert.equal(read('document.querySelector("#roll-score").value'),score,'Keep progress through Home');
    const other=JSON.stringify({level:12,count:0,worlds:[],art:[]});
    read(`localStorage.setItem('vogon-cosmic-roll-v1',${JSON.stringify(other)});true`);
    click('#roll-go');
    browser('wait','--fn',`Number(document.querySelector("#roll-score").value)>${score}`);
    assert.equal(read('localStorage.getItem("vogon-cosmic-roll-v1")'),other,'Preserve the trip from another window');
    click('#home');
    await swipe('guide',2);
    browser('wait','--fn','!!document.querySelector("#guide-picture")');
    const title=()=>read('document.querySelector("#guide h3").textContent');
    const firstEntry=title();
    const volume=()=>read('Number(document.querySelector("#volume").value)');
    const before=volume();
    browser('focus','#volume');
    browser('press','ArrowRight');
    assert.equal(volume(),before+1,'Arrow keys still adjust the focused volume slider');
    assert.equal(title(),firstEntry);
    click('#guide-back');
    assert.notEqual(title(),firstEntry);
    click('#guide-next');
    assert.equal(title(),firstEntry);
    click('#guide p [data-topic=sun]');
    assert.equal(title(),'The Sun');
    click('#guide-links [data-topic=stars]');
    assert.equal(title(),'Stars');
    click('#guide-return');
    assert.equal(title(),'The Sun');
    click('#guide-return');
    assert.equal(title(),firstEntry);
    click('#guide-index');
    click('#guide-atlas [data-topic=mars]');
    assert.equal(title(),'Mars');
    click('#guide-index');
    click('#guide-next');
    click('#guide-atlas [data-topic=mercury]');
    assert.equal(title(),'Mercury');
    click('#guide-picture');
    click('#guide-index');
    click('#guide-books');
    click('#guide-atlas [data-shelf="11"]');
    click('#guide-index');
    assert.equal(title(),'Mercury');
    assert(read('document.querySelector("#guide-picture").ariaPressed==="true"'));
    click('#guide-return');
    assert.equal(title(),'Mars');
    for(const [width,height] of [[320,568],[568,320],[1280,844],[390,844]]) {
        await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
        assert(read(`[...document.querySelectorAll("#guide button:not([hidden])")].filter(b=>b.offsetWidth).every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.bottom<=innerHeight && r.right<=innerWidth;
        })`),'Keep Guide controls reachable at '+width);
        click('#guide-index');
        assert(read(`[...document.querySelectorAll("#guide-atlas button")].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.bottom<=innerHeight && r.right<=innerWidth;
        })`),'Fit every index picture at '+width);
        click('#guide-index');
    }
    click('#home');
    assert.deepEqual(visible(),third);
    await swipe('letters', 70);
    assert.deepEqual(visible(), second);
    click('[data-app=band]');
    for(const [width,height] of [[320,568],[390,844],[568,320],[1280,844]]) {
        await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
        assert(read(`[...document.querySelectorAll('#band button')].filter(b=>b.offsetWidth).every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.bottom<=innerHeight && r.right<=innerWidth;
        })`),'Keep the band playable at '+width);
    }
    const pad=read('document.querySelector("#band [data-lane=\\\"1\\\"]").getBoundingClientRect().toJSON()');
    await touch('Start',pad.x+pad.width/2,pad.y+pad.height/2);
    await touch('End');
    assert.equal(read('document.querySelector("#band-score").value'),'1');
    click('#home');
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});
    await swipe('band', 90);
    assert.deepEqual(visible(), first, 'Swipe back over an icon');
    await swipe('town', 3);
    browser('wait', '--fn', '!!document.querySelector("#town-grid")');
    click('#home');
    assert.deepEqual(visible(), first, 'A tap still opens a toy after swiping');
    assert.equal(browser('errors'), '');
    console.log('Touch paging, cancellation and launch passed.');
});
