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
    for(let i=0;i<7;i++){
        const expected=i===6?'won':'upgrade';
        for(let j=0;j<130;j++){
            if(read('document.querySelector("#wings").dataset.mode')===expected)break;
            const x=195+110*Math.sin(j*.46);
            await touch('Start',x);
            await touch('End');
            browser('wait','160');
        }
        assert.equal(read('document.querySelector("#wings").dataset.mode'),expected,'Wave '+(i+1));
        if(i===6)break;
        if(!i) {
            await size(568,320);
            assert(read('[...document.querySelectorAll("#wings [data-power]")].every(b=>{const r=b.getBoundingClientRect();return r.height>=44 && r.width>=44 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth})'));
            await size(390,844);
        }
        click('[data-power='+['spread','rapid','shield'][i%3]+']');
    }
    click('#wings-again');
    assert.equal(read('document.querySelector("#wings-score").value'),'0');
    click('#home');
    assert(read('!document.querySelector("#wings canvas") && !!document.querySelector("[data-app=wings]").offsetWidth'));
    assert.equal(browser('errors'),'');
    console.log('Star Wings touch flight, pause, upgrades, boss, replay and Home passed.');
});
