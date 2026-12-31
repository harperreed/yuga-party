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
    assert.equal(third.length, 4);
    assert(third.includes('wings'));
    assert.equal(new Set([...first,...second,...third]).size, 14, 'Reach every toy by swiping');
    await swipe('letters', 70);
    assert.deepEqual(visible(), second);
    await swipe('band', 90);
    assert.deepEqual(visible(), first, 'Swipe back over an icon');
    await swipe('town', 3);
    browser('wait', '--fn', '!!document.querySelector("#town-grid")');
    click('#home');
    assert.deepEqual(visible(), first, 'A tap still opens a toy after swiping');
    assert.equal(browser('errors'), '');
    console.log('Touch paging, cancellation and launch passed.');
});
