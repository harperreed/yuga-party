// ABOUTME: Connect the steering keys, start lights and replay button to the race.
// ABOUTME: Each visit owns one animation loop and one set of input listeners.

import { race, advance, lapLength } from './race.js';
import { circuit } from './circuit.js';

export function cometKarts(toy,sound) {
    const find = selector => toy.querySelector(selector);
    const canvas = find('canvas');
    const retry = find('#retry');
    const loading = find('#pit span');
    const arrows = [...toy.querySelectorAll('[data-steer]')];
    const again = find('#again');
    const count = find('#count');
    const place = find('#place'), lap = find('#lap'), points = find('#points');
    const places = ['','1st','2nd','3rd','4th'];
    const events = new AbortController();
    const options = {signal:events.signal};
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const held = new Map();
    let state, time, last, frame, tap, target, draw, deadline, pressed;
    let attempt=0;

    function press(key,direction) {
        if (direction) held.set(key,direction);
        else held.delete(key);
        for (const arrow of arrows) {
            arrow.ariaPressed = String([...held.values()].includes(Number(arrow.dataset.steer)));
        }
    }
    function release() {
        held.clear();
        press('key',0);
        tap=target=null;
        last=performance.now();
    }
    for (const arrow of arrows) {
        const direction=Number(arrow.dataset.steer);
        arrow.addEventListener('pointerdown',e=>{
            arrow.setPointerCapture(e.pointerId);
            press(e.pointerId,direction);
            tap={direction,until:Math.max(time,0)+.16};
        },options);
        arrow.addEventListener('lostpointercapture',e=>press(e.pointerId,0),options);
        arrow.addEventListener('click',e=>{
            if (!e.detail) tap={direction,until:Math.max(time,0)+.16};
        },options);
    }
    function aim(e) {
        const rect=canvas.getBoundingClientRect();
        target=Math.max(-.86,Math.min(.86,(e.clientX-rect.left)/rect.width*2-1));
    }
    canvas.addEventListener('pointerdown',e=>{
        if (!e.isPrimary || e.button!==0) return;
        pressed=e.timeStamp;
        press('track',0);
        canvas.setPointerCapture(e.pointerId);
        aim(e);
    },options);
    canvas.addEventListener('pointermove',e=>{
        if (canvas.hasPointerCapture(e.pointerId)) aim(e);
    },options);
    canvas.addEventListener('lostpointercapture',()=>{target=null;},options);
    canvas.addEventListener('click',e=>{
        if (!state || state.done || (e.detail && e.timeStamp-pressed>160)) return;
        aim(e);
        const direction=Math.sign(target-state.x);
        target=null;
        press('track',direction);
        tap={direction,until:Math.max(time,0)+.16};
    },options);
    function keyboard(e) {
        const direction={ArrowLeft:-1,ArrowRight:1,a:-1,d:1}[e.key];
        if (!direction || !state || state.done || e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        press(e.key,e.type==='keydown'?direction:0);
        if (e.type==='keydown' && !e.repeat) tap={direction,until:Math.max(time,0)+.16};
    }
    document.addEventListener('keydown',keyboard,options);
    document.addEventListener('keyup',keyboard,options);
    window.addEventListener('blur',release,options);
    document.addEventListener('visibilitychange',release,options);

    function render() {
        draw(state,Math.max(0,time),reduced.matches);
        const rank=places[state.place];
        const signal=state.done ? rank : time<0 ? String(Math.ceil(-time*1000/700)) : time<.65 ? 'GO!' : '';
        if (count.textContent!==signal) {
            count.textContent=signal;
            if (!state.done && signal) sound(time<0?'beep':'ignition');
        }
        if (place.textContent!==rank) place.textContent=rank;
        const round=state.distance<lapLength?'1/2':'2/2';
        if (lap.textContent!==round) lap.textContent=round;
        if (points.textContent!==String(state.stars)) points.textContent=state.stars;
    }
    function tick(now) {
        const dt=Math.max(0,Math.min(.1,(now-last)/1000));
        last=now;
        time+=dt;
        if (held.has('track') && time>=tap.until) press('track',0);
        if (time>0) {
            const steer=held.size ? [...held.values()].at(-1) : target!==null ?
                Math.max(-1,Math.min(1,(target-state.x)*6)) : tap && time<tap.until ? tap.direction : 0;
            // Small steps keep boosts and rail bounces consistent on slower devices.
            for (let remaining=Math.min(time,dt);remaining>0;remaining-=1/60) {
                const cue=advance(state,Math.min(remaining,1/60),steer);
                if (cue) sound(cue);
            }
        }
        render();
        if (state.done) {
            release();
            for (const arrow of arrows) arrow.hidden=true;
            again.hidden=false;
            again.focus({preventScroll:true});
        } else frame=requestAnimationFrame(tick);
    }
    function start() {
        release();
        state=race();
        time=-2.1;
        again.hidden=true;
        for (const arrow of arrows) arrow.hidden=false;
        render();
        frame=requestAnimationFrame(tick);
    }
    async function prepare() {
        canvas.hidden=true;
        loading.textContent='Loading…';
        retry.hidden=true;
        const id=++attempt;
        // A stalled request must leave an exit. Ignore late results after retry or Home.
        function failed() {
            if (id!==attempt || events.signal.aborted) return;
            attempt++;
            clearTimeout(deadline);
            loading.textContent='Drivers unavailable';
            retry.hidden=false;
        }
        deadline=setTimeout(failed,10000);
        let ready;
        try {
            ready=await circuit(canvas,id);
        } catch {
            failed();
            return;
        }
        if (id!==attempt || events.signal.aborted) return;
        clearTimeout(deadline);
        draw=ready;
        canvas.hidden=false;
        start();
    }
    retry.addEventListener('click',prepare,options);
    again.addEventListener('click',start,options);
    window.addEventListener('resize',()=>{if (state?.done) render();},options);
    prepare();
    return ()=>{
        clearTimeout(deadline);
        cancelAnimationFrame(frame);
        events.abort();
        release();
    };
}
