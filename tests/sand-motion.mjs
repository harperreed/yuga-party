// ABOUTME: Check Sand Lab with Chromium's phone sensors on a running site.
// ABOUTME: Flip the screen while holding the same physical tilt between readings.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';
import {setTimeout as wait} from 'node:timers/promises';

if (!process.argv[2]) throw Error('Usage: node tests/sand-motion.mjs SITE_URL');
await withTouch(process.argv[2],async ({send,browser,read,click})=>{
    assert(read('isSecureContext && ["accelerometer","gyroscope"].every(name=>document.featurePolicy.allowsFeature(name))'));
    await send('DeviceOrientation.setDeviceOrientationOverride',{alpha:0,beta:-26,gamma:0});
    click('[data-app=sand]');
    click('#sand-tilt');
    for (const angle of [90,270]) {
        await send('Emulation.setDeviceMetricsOverride',{
            width:844,height:390,mobile:true,deviceScaleFactor:1,
            screenOrientation:{angle,type:angle===90?'landscapePrimary':'landscapeSecondary'}
        });
        browser('wait','--fn','screen.orientation.angle==='+angle);
        click('#sand-clear');
        click('#sand canvas');
        await wait(800);
        const offset=read(`(()=>{
            const c=document.querySelector('#sand canvas');
            const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let sum=0,count=0;
            for (let i=0;i<pixels.length/4;i++) {
                if (pixels[i*4+3]) {sum+=i%c.width;count++}
            }
            return sum/count-c.width/2;
        })()`);
        assert(angle===90 ? offset < -12 : offset > 12,'Screen '+angle+' moved grains by '+offset);
    }
    click('#home');
    assert.equal(browser('errors'),'');
    console.log('Sand follows the screen in both landscape orientations.');
});
