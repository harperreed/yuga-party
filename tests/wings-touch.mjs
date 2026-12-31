// ABOUTME: Fly on a phone, win upgrades, clear the boss and launch again.
// ABOUTME: Run against a disposable HTTP origin with agent-browser.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';

if(!process.argv[2]) throw Error('Usage: node tests/wings-touch.mjs SITE_URL');
await withTouch(process.argv[2],async ({send,browser,read,click})=>{
    const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
    const wait=condition=>browser('wait','--fn',condition);
    await size(390,844);
    click('[aria-label="Page 3"]');
    assert(read('!!document.querySelector("[data-app=wings]")'),'Find Star Wings on page three');
    click('[data-app=wings]');
    wait('document.querySelector("#wings").dataset.mode==="ready"');
    const screen=()=>read('document.querySelector("#wings canvas").getBoundingClientRect().toJSON()');
    assert.equal(read('document.querySelector("#wings-wave").value'),'1 / 21');
    assert(read('document.querySelector("[data-route=ice]").disabled'));
    const touch=(type,x=0)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x?[{x,y:460}]:[]});
    await touch('Start',100);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:100,y:460,id:0},{x:225,y:460,id:1}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x:225,y:460,id:1}]});
    await touch('Move',290);
    browser('wait','500');
    assert(read(`(()=>{
        const c=document.querySelector('#wings canvas');
        const pixels=c.getContext('2d').getImageData(c.width*.65,c.height*.5,c.width*.34,c.height*.4).data;
        return pixels.some((red,i)=>i%4===0 && red>185 && pixels[i+1]<75 && pixels[i+2]<85);
    })()`),'Lifting a second finger keeps steering the red plane with the first');
    await touch('Cancel');
    wait('document.querySelector("#wings").dataset.mode==="flying"');
    click('#wings-pause');
    assert.equal(read('document.querySelector("#wings").dataset.mode'),'paused');
    await size(568,320);
    assert(screen().height>150);
    await size(390,844);
    click('#wings-hint');
    assert.equal(read('document.querySelector("#wings").dataset.mode'),'flying');
    browser('press','ArrowLeft');
    // Follow the gold rim of a dropped power without lifting between waves.
    await touch('Start',195);
    let joined=false;
    for(let j=0;j<1900;j++) {
        const [mode,wingmen,target]=read(`(()=>{
            const c=document.querySelector('#wings canvas'),r=c.getBoundingClientRect();
            const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let sum=0,count=0;
            for(let i=0;i<pixels.length;i+=16) {
                if(pixels[i]===255 && pixels[i+1]===232 && pixels[i+2]===51) {
                    sum+=i/4%c.width;
                    count++;
                }
            }
            return [c.parentElement.dataset.mode,c.ariaDescription,count>8?r.x+sum/count*r.width/c.width:null];
        })()`);
        if(mode==='won') break;
        assert.equal(mode,'flying','Keep flying between formations');
        if(wingmen==='1 wingman') joined=true;
        await touch('Move',target??195+110*Math.sin(j*.46));
        browser('wait','120');
    }
    await touch('End');
    assert.equal(read('document.querySelector("#wings").dataset.mode'),'won');
    assert(joined,'Pick up a wingman during flight');
    click('#wings-again');
    assert.equal(read('document.querySelector("#wings canvas").ariaDescription'),'0 wingmen');
    assert.equal(read('document.querySelector("#wings-score").value'),'0');
    assert.equal(read('document.querySelector("#wings-wave").value'),'1 / 21');
    click('#home');
    browser('reload');
    click('[aria-label="Page 3"]');
    click('[data-app=wings]');
    wait('document.querySelector("#wings").dataset.mode==="ready"');
    assert.equal(read('document.querySelector("#wings-wave").value'),'15 / 21');
    click('[data-route=ice]');
    assert.equal(read('document.querySelector("#wings-wave").value'),'8 / 21');
    click('#home');
    assert(read('!document.querySelector("#wings canvas") && !!document.querySelector("[data-app=wings]").offsetWidth'));
    assert.equal(browser('errors'),'');
    console.log('Star Wings touch flight, pause, upgrades, boss, replay and Home passed.');
});
