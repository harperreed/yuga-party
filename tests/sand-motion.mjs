// ABOUTME: Check Sand Lab with Chromium's phone sensors on a running site.
// ABOUTME: Flip the screen while holding the same physical tilt between readings.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';

if (!process.argv[2]) throw Error('Usage: node tests/sand-motion.mjs SITE_URL');
const url=new URL('/',process.argv[2]).href;
const session='sand-motion-'+randomUUID();
const browser=(...args)=>execFileSync('agent-browser',['--session',session,...args],{encoding:'utf8'}).trim();
const read=expression=>JSON.parse(browser('eval',expression));
const click=selector=>browser('click',selector);

try {
    browser('open',url);
    assert(read('isSecureContext && ["accelerometer","gyroscope"].every(name=>document.featurePolicy.allowsFeature(name))'));
    const socket=new WebSocket(browser('get','cdp-url'));
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
    let serial=0,sessionId;
    function send(method,params={}) {
        const id=++serial;
        return new Promise((resolve,reject)=>{
            socket.onmessage=({data})=>{
                const message=JSON.parse(data);
                if (message.id!==id) return;
                if (message.error) reject(Error(message.error.message));
                else resolve(message.result);
            };
            socket.send(JSON.stringify({id,method,params,sessionId}));
        });
    }

    const {targetInfos}=await send('Target.getTargets');
    const {targetId}=targetInfos.find(t=>t.type==='page' && t.url===url);
    ({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}));
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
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
    socket.close();
    console.log('Sand follows the screen in both landscape orientations.');
} finally {
    browser('close');
}
