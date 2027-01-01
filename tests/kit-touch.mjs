// ABOUTME: Build and fly a Rocket Lab rocket with one finger on a phone.
// ABOUTME: Check dragging, cancelled touches, Boom, screen sizes and save conflicts.
import assert from 'node:assert/strict';
import {withTouch} from './touch.mjs';

if (!process.argv[2]) throw Error('Usage: node tests/kit-touch.mjs SITE_URL');
const key='vogon-rocket-kit-v1';
await withTouch(process.argv[2], async ({send,browser,read,click})=>{
    const resize=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
    await resize(390,844);
    const touch=(type,at)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:at?[{x:at[0],y:at[1]}]:[]});
    async function drag(from,to,end='End') {
        await touch('Start',from);
        await touch('Move',[(from[0]+to[0])/2,(from[1]+to[1])/2]);
        await touch('Move',to);
        await touch(end);
    }
    const saved=()=>read(`JSON.parse(localStorage.getItem('${key}'))`);
    const kinds=()=>saved().stack.map(p=>p.kind+(p.side?'+'+p.side:'')).join(' ');
    const label=()=>read('document.querySelector("#rocket canvas").ariaLabel');
    const centre=part=>read(`(()=>{const r=document.querySelector('#kit-tray [data-part=${part}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    // Find a fitted part through the same layout that draws it.
    const fitted=i=>read(`(()=>{
        const canvas=document.querySelector('#rocket canvas'),r=canvas.getBoundingClientRect(),tray=document.querySelector('#kit-tray');
        const tall={cabin:.668,engine:.53,tank:.6},stack=JSON.parse(localStorage.getItem('${key}')).stack;
        const beside=tray.offsetHeight>=canvas.clientHeight,left=beside?tray.offsetWidth:0,base=r.height-(beside?0:tray.offsetHeight)-18,room=r.width-left;
        const total=.62+stack.reduce((s,p)=>s+tall[p.kind],0),size=Math.min(room*.3,r.height*.3,(base-44)/Math.max(2.9,total+.2));
        const below=stack.slice(0,${i}).reduce((s,p)=>s+tall[p.kind],0);
        return [r.x+left+room/2,r.y+base-(below+tall[stack[${i}].kind]/2)*size];
    })()`);
    const load=save=>{
        read(`localStorage.setItem('${key}',${JSON.stringify(JSON.stringify(save))});true`);
        click('[data-app=rocket]');
    };
    click('[aria-label="Page 2"]');
    click('[data-app=rocket]');
    await drag(centre('tank'),[195,300],'Cancel');
    assert.match(label(),/engine, pilot\./,'A cancelled drag adds nothing');
    const pad=read('(()=>{const r=document.querySelector("#rocket canvas").getBoundingClientRect();return [r.x+r.width/2,r.y+60]})()');
    await drag(centre('tank'),pad);
    assert.equal(kinds(),'engine cabin tank','Drop a part on top');
    await drag(fitted(2),fitted(0).map((v,i)=>v+(i?-8:0)));
    assert.equal(kinds(),'engine tank cabin','Move a part down the rocket');
    await drag(fitted(1),[40,300],'Cancel');
    assert.match(label(),/engine, fuel tank, pilot/,'A cancelled touch puts the part back');
    await touch('Start',fitted(0));
    await touch('End');
    assert.equal(saved().stack[0].art,1,'Tap an engine for two flames');
    await drag(fitted(2),[40,300]);
    assert.equal(kinds(),'engine tank','Drag a part off to remove it');
    click('#home');

    const part=(kind,art=0,side)=>({kind,art,...(side && {side})});
    const big={best:17000,owned:['rocket','duck','ball','truck','bear','castle','volcano','saucer'],nose:0,stack:[
        part('engine',2,'volcano'),part('tank',0,'castle'),part('engine',2,'truck'),part('tank',1,'truck'),part('engine',1,'castle'),
        part('tank',2,'rocket'),part('engine',2,'rocket'),part('tank',0,'ball'),part('cabin',2,'saucer'),part('cabin',1,'duck'),part('cabin'),part('cabin')]};
    load(big);
    for(const [width,height] of [[320,568],[390,844],[844,390],[568,320],[1280,800]]) {
        await resize(width,height);
        browser('wait','150');
        const bad=read(`(()=>{const box=document.querySelector('#rocket').getBoundingClientRect();
            return [...document.querySelectorAll('#kit-tray button,#kit-go')].filter(b=>{const r=b.getBoundingClientRect();
            return r.width<44 || r.left<box.left || r.right>box.right+1 || r.top<box.top || r.bottom>box.bottom+1}).length})()`);
        assert.equal(bad,0,`Keep every key on the glass at ${width} × ${height}`);
        if(process.argv[3]) browser('screenshot',`${process.argv[3]}/kit-${width}.png`);
        await touch('Start',fitted(5));
        await touch('End');
        assert.notEqual(saved().stack[5].art,2,`Reach a middle part at ${width} × ${height}`);
        read(`document.querySelector('#home').click();localStorage.setItem('${key}',${JSON.stringify(JSON.stringify(big))});document.querySelector('[data-app=rocket]').click();true`);
    }
    await resize(390,844);
    click('#home');

    load({best:600,owned:[],nose:0,stack:[part('engine',2),part('engine'),part('cabin')]});
    click('#kit-go');
    browser('wait','#kit-drop');
    click('#kit-drop');
    assert(!read('!!document.querySelector("#kit-drop").offsetWidth'),'Drop the empty engine once');
    browser('wait','#kit-card');
    browser('wait','#kit-go');
    assert.equal(kinds(),'engine engine cabin','Put the whole rocket back on the pad');
    const other=JSON.stringify({best:5000,owned:['duck'],nose:2,stack:[]});
    read(`localStorage.setItem('${key}',${JSON.stringify(other)});true`);
    await touch('Start',centre('tank'));
    await touch('End');
    assert(read('!!document.querySelector("#kit-warning").offsetWidth'),'Say when a rocket is not saved');
    assert.equal(read(`localStorage.getItem('${key}')`),other,'Keep the rocket from another window');
    click('#home');
    read(`localStorage.setItem('${key}','{"best":"broken"}');true`);
    click('[data-app=rocket]');
    click('#kit-tray [data-part=tank]');
    assert.match(label(),/engine, fuel tank, pilot/,'Play on after a damaged save');
    assert.equal(read(`localStorage.getItem('${key}')`),'{"best":"broken"}','Leave a damaged save alone');

});
console.log('Rocket touch checks passed');
