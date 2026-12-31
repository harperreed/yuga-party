// ABOUTME: Steer Cosmic Roll by holding, tapping a prize or using the keyboard.
// ABOUTME: Save the scale and planets on each catch and stop all motion on exit.

import {Dustball,levels,measure,planets,validTrip} from './roll.js';
import {rollView} from './roll-view.js';

const checkpoint='vogon-cosmic-roll-v1';

export function cosmicRoll(toy,sound) {
    toy.innerHTML=`
        <canvas aria-label="Tap a prize or drag to roll. Use the arrow keys to steer."></canvas>
        <header>
            <div id="roll-meter"><output id="roll-size"></output><span></span><div><i></i></div></div>
            <div id="roll-count">★ <output id="roll-score"></output></div>
            <button id="roll-pause" aria-label="Pause">Ⅱ</button>
        </header>
        <div id="roll-toast" role="status"></div>
        <footer><span id="roll-tip">Tap or drag</span><button id="roll-go" aria-label="Roll to a prize">
            <svg viewBox="0 0 32 32"><path d="M6 19 16 9 26 19M16 10V27"/></svg></button></footer>
        <div id="roll-card" hidden>
            <img src="toys/roll.webp" alt="">
            <strong></strong><p></p>
            <div><button id="roll-resume">▶ Play</button><button id="roll-reset">Restart</button>
            <button id="roll-cancel">Go back</button><button id="roll-confirm">Start tiny</button></div>
        </div>`;
    const get=id=>toy.querySelector('#roll-'+id);
    const canvas=toy.querySelector('canvas'),view=rollView(canvas);
    const card=get('card'),pause=get('pause'),go=get('go'),tip=get('tip');
    const keys=new Set(),events=new AbortController();
    const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal});
    let saved,baseline;
    try {
        const text=localStorage.getItem(checkpoint);
        saved=JSON.parse(text);
        if(text===null || validTrip(saved)) baseline=text;
    } catch { /* Storage is optional. */ }
    let game=new Dustball(saved);
    let pointer,aim,hint,frame,previous,toastUntil=0,lastBump;
    function save() {
        try {
            if(localStorage.getItem(checkpoint)!==baseline) throw Error('Trip changed');
            const text=JSON.stringify(game.save());
            localStorage.setItem(checkpoint,text);
            baseline=text;
        } catch {
            baseline=undefined;
            tip.textContent='Not saved';
        }
    }
    function update() {
        get('score').value=game.total;
        get('size').value=measure(game.metres);
        const meter=get('meter');
        meter.querySelector('span').textContent=game.space?'Planets':'To space';
        meter.querySelector('i').style.width=100*(game.space?game.count/game.goal:game.scale/(levels.length-1))+'%';
        go.ariaLabel=game.total<2?'Roll to a prize':'Show a prize';
        tip.textContent=game.space?game.count+' / 8 planets':game.total<2?'Tap or drag':'Tap a prize';
    }
    function release() {
        if(pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
        pointer=aim=hint=null;
        keys.clear();
        game.stop();
    }
    function notice(text,seconds) {
        get('toast').textContent=text;
        get('toast').hidden=false;
        toastUntil=game.time+seconds;
    }
    function panel(mode) {
        cancelAnimationFrame(frame);
        release();
        toy.dataset.mode=mode;
        const rolling=mode==='rolling',confirm=mode==='confirm';
        card.hidden=rolling;
        pause.hidden=go.hidden=tip.hidden=!rolling;
        if(rolling) {
            previous=performance.now();
            frame=requestAnimationFrame(run);
            return;
        }
        const won=game.finished && !confirm;
        card.querySelector('strong').textContent=confirm?'Start tiny again?':won?'All eight planets!':levels[game.level];
        card.querySelector('p').textContent=confirm?'This clears this trip.':won?planets.map(p=>p.name).join(' · '):
            measure(game.metres)+' · '+game.total+' collected';
        get('resume').hidden=confirm || won;
        get('reset').hidden=confirm;
        get('reset').textContent=won?'Play again':'Restart';
        get('cancel').hidden=get('confirm').hidden=!confirm;
        card.querySelector('button:not([hidden])').focus({preventScroll:true});
    }
    function seek() {
        if(!card.hidden || pointer) return;
        if(game.total<2) {
            keys.clear();
            aim=game.nearest();
        } else {
            hint=game.nearest();
            notice('Follow the arrow',1);
        }
    }
    function toggle() {
        if(game.finished) return;
        panel(card.hidden?'paused':'rolling');
    }
    pause.onclick=toggle;
    get('resume').onclick=toggle;
    get('reset').onclick=()=>panel('confirm');
    get('cancel').onclick=()=>panel(game.finished?'won':'paused');
    get('confirm').onclick=()=>{
        game=new Dustball();
        get('toast').hidden=true;
        toastUntil=0;
        update();
        save();
        panel('rolling');
    };
    go.onclick=seek;
    function point(e) {
        const rect=canvas.getBoundingClientRect();
        return {x:e.clientX-rect.left,y:e.clientY-rect.top};
    }
    on(canvas,'pointerdown',e=>{
        if(!card.hidden || pointer || e.button!==0) return;
        canvas.setPointerCapture(e.pointerId);
        keys.clear();
        const p=point(e);
        aim=view.target(p.x,p.y);
        pointer={...p,from:p,id:e.pointerId,since:performance.now()};
    });
    on(canvas,'pointermove',e=>{
        if(e.pointerId!==pointer?.id) return;
        const p=point(e);
        Object.assign(pointer,p);
        if(Math.hypot(p.x-pointer.from.x,p.y-pointer.from.y)>8) pointer.drag=true;
    });
    on(canvas,'pointerup',e=>{
        if(e.pointerId!==pointer?.id) return;
        if(pointer.drag || performance.now()-pointer.since>230) aim=null;
        pointer=null;
    });
    for(const type of ['pointercancel','lostpointercapture']) on(canvas,type,e=>{
        if(e.pointerId===pointer?.id) release();
    });
    on(window,'blur',release);
    on(document,'visibilitychange',()=>{ if(document.hidden && card.hidden) panel('paused'); });
    const moves={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',arrowdown:'down',s:'down'};
    on(document,'keydown',e=>{
        if(e.altKey || e.ctrlKey || e.metaKey || e.target.id==='volume') return;
        const key=e.key.toLowerCase();
        if(key==='p' && !e.repeat) return toggle();
        if(!card.hidden) return;
        if(key===' ' && e.target.tagName!=='BUTTON') {e.preventDefault();seek();return;}
        if(!Object.hasOwn(moves,key)) return;
        e.preventDefault();
        aim=null;
        keys.add(moves[key]);
    });
    on(document,'keyup',e=>keys.delete(moves[e.key.toLowerCase()]));
    function move(dt,now) {
        let x=Number(keys.has('right'))-Number(keys.has('left'));
        let z=Number(keys.has('up'))-Number(keys.has('down'));
        if(pointer && (pointer.drag || now-pointer.since>230)) {
            aim=null;
            x=(pointer.x-canvas.clientWidth/2)/40;
            z=(canvas.clientHeight*.57-pointer.y)/32;
        } else if(aim) {
            x=aim.x;
            z=aim.z;
        }
        const oldX=game.x,oldZ=game.z;
        const picked=game.step(dt,x,z);
        if(aim && aim.art===undefined) {
            aim.x-=game.x-oldX;
            aim.z-=game.z-oldZ;
            if(Math.hypot(aim.x,aim.z)<.35*game.diameter) aim=null;
        } else if(aim && !game.items.includes(aim)) aim=null;
        if(game.bump && game.bump!==lastBump) {
            lastBump=game.bump;
            aim=null;
            sound('drum');
            notice('Too big! Go around',.85);
        }
        if(picked) {
            hint=null;
            view.collect(picked.planet);
            notice('+ '+picked.name,.83);
            sound(game.finished?'launch':picked.planet?'bell':'pop');
            update();
            save();
        }
    }
    function run(now) {
        const dt=Math.min(.075,Math.max(0,(now-previous)/1000));
        previous=now;
        // Subdivide slow frames so a small pickup cannot slip between collisions.
        const steps=Math.ceil(dt*60);
        for(let i=0;i<steps;i++) move(dt/steps,now);
        if(game.time>=toastUntil && !get('toast').hidden) get('toast').hidden=true;
        if(hint && !game.items.includes(hint)) hint=null;
        const next=hint || game.nearest();
        if(next) go.querySelector('svg').style.rotate=Math.atan2(next.x,next.z)+'rad';
        view.draw(game,dt,aim,hint);
        if(game.finished) return panel('won');
        frame=requestAnimationFrame(run);
    }
    const resize=new ResizeObserver(()=>{
        view.resize();
        view.draw(game,0,aim);
    });
    resize.observe(canvas);
    view.resize();
    update();
    view.draw(game,0);
    panel(game.finished?'won':'rolling');
    return ()=>{
        events.abort();
        release();
        cancelAnimationFrame(frame);
        resize.disconnect();
        delete toy.dataset.mode;
        toy.replaceChildren();
    };
}
