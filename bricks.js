// ABOUTME: Generate a connected grid of brick towns around a little touring car.
// ABOUTME: Keep the trip and the builder's roadside mosaics alive between visits.

import { cityView } from './city-view.js';

const {sin,cos,round,abs,PI}=Math;
const block=32;

export function district(seed,column,row) {
    let state=seed^Math.imul(column,73856093)^Math.imul(row,19349663);
    const random=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
    const x=column*block,z=row*block;
    const items=[];
    const village=(!column && !row) || random()<.68;
    for (const side of [-1,1]) {
        for (const a of [-12,-6,6,12]) {
            const house=village && abs(a)===6;
            items.push({kind:house?'house':'tree',x:x+side*(6+random()*2),z:z+a,
                color:Math.floor(random()*5),height:1+Math.floor(random()*3)});
            if (random()<.65) items.push({kind:'tree',x:x+side*13,z:z+a,height:1+random()*2});
        }
    }
    items.push({kind:'star',x,z:z+6},{kind:'star',x:x+7,z},
        {kind:'pad',x,z:z+12},{kind:'pad',x:x-12,z});
    return items;
}

export function driveCar(car,dt,steer,gas,items) {
    car.boost=Math.max(0,car.boost-dt);
    const speed=gas ? car.boost ? 22 : 13 : 0;
    car.speed+=Math.max(-42*dt,Math.min(24*dt,speed-car.speed));
    car.angle+=steer*dt*2.4;
    // Ease toward a straight heading so a short tap can line up with a street.
    const straight=round(car.angle/(PI/2))*PI/2;
    if (!steer && abs(straight-car.angle)<.17) car.angle+=(straight-car.angle)*Math.min(1,dt*6);
    const dx=sin(car.angle)*car.speed*dt,dz=cos(car.angle)*car.speed*dt;
    let x=car.x+dx,z=car.z+dz;
    for (const item of items) {
        const a=x-item.x,b=z-item.z;
        if (item.kind==='star' || item.kind==='pad') {
            if (a*a+b*b<2.25 && !item.taken) {
                if (item.kind==='star') car.stars++;
                else car.boost=1;
                item.taken=true;
            }
            continue;
        }
        // Slide along walls. A stopped car can always turn in place.
        const r=item.kind==='house'?2.95:1.2;
        if (abs(a)<r && abs(b)<r) {
            if (abs(car.x-item.x)>=r) x=car.x;
            if (abs(car.z-item.z)>=r) z=car.z;
        }
    }
    car.x=x;
    car.z=z;
}

export function brickDrive(toy,sound) {
    const get=q=>toy.querySelector(q);
    const canvas=get('canvas'),go=get('#drive-go'),builder=get('#builder');
    const dashboard=get('#road'),counter=get('output');
    const arrows=toy.querySelectorAll('[data-turn]');
    const seed=Math.floor(Math.random()*2**32);
    const view=cityView(canvas);
    if (!view) {
        dashboard.hidden=true;
        builder.hidden=false;
        get('#drive-mode').hidden=true;
        return ()=>{};
    }
    let car,frame,last,region,items,gas=false,turn=0;
    let pointer,pressed,braking;
    const keys=new Set();
    function throttle(on) {
        gas=on;
        go.ariaPressed=String(gas);
    }
    function steer(direction) {
        turn=direction;
        for (const arrow of arrows) arrow.ariaPressed=String(Number(arrow.dataset.turn)===turn);
    }
    function release() {
        pointer=null;
        steer(0);
    }
    function reset() {
        car={x:0,z:0,angle:0,speed:0,boost:0,stars:0};
        counter.textContent='★ 0';
        region=null;
        stop();
    }
    function stop() {
        keys.clear();
        release();
        car.speed=car.boost=0;
        throttle(false);
    }
    function animate(now) {
        const dt=Math.max(0,Math.min(.05,(now-last)/1000));
        last=now;
        const x=round(car.x/block),z=round(car.z/block);
        if (region?.x!==x || region.z!==z) {
            region={x,z};
            items=[];
            for (let i=x-1;i<=x+1;i++) {
                for (let j=z-1;j<=z+1;j++) items.push(...district(seed,i,j));
            }
            view.build(x*block,z*block,items,[...get('#board').children].map(b=>b.style.getPropertyValue('--brick')));
        }
        const stars=car.stars;
        driveCar(car,dt,turn || keys.has('ArrowRight')-keys.has('ArrowLeft'),gas,items);
        if (stars!==car.stars) {
            sound('bell');
            counter.textContent='★ '+car.stars;
        }
        view.draw(car,items);
        frame=requestAnimationFrame(animate);
    }
    function park() {
        stop();
        cancelAnimationFrame(frame);
    }
    function start() {
        builder.hidden=true;
        dashboard.hidden=false;
        region=null;
        last=performance.now();
        animate(last);
    }
    go.onclick=()=>throttle(!gas);
    get('#drive-reset').onclick=reset;
    get('#build-mode').onclick=()=>{
        park();
        dashboard.hidden=true;
        builder.hidden=false;
    };
    get('#drive-mode').onclick=start;
    function aim(e) {
        const r=canvas.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width;
        steer(x<1/3?-1:x>2/3?1:0);
        if (turn) braking=false;
    }
    for (const control of [canvas,...arrows]) {
        control.onpointerdown=e=>{
            if (!e.isPrimary || e.button!==0 || pointer!=null) return;
            pointer=e.pointerId;
            pressed=e.timeStamp;
            control.setPointerCapture(pointer);
            braking=false;
            if (control===canvas) {
                const r=canvas.getBoundingClientRect();
                const y=(e.clientY-r.top)/r.height;
                braking=gas && y>=.49 && y<.84;
                aim(e);
                throttle(true);
            } else steer(Number(control.dataset.turn));
        };
        control.onpointerup=e=>{
            if (pointer!==e.pointerId) return;
            if (braking) throttle(false);
            // A tap can start and end between animation frames.
            if (e.timeStamp-pressed<90) car.angle+=turn*.2;
            release();
        };
        control.onpointercancel=control.onlostpointercapture=e=>{
            if (pointer===e.pointerId) release();
        };
    }
    canvas.onpointermove=e=>{if (e.pointerId===pointer) aim(e)};
    for (const arrow of arrows) arrow.onclick=e=>{
        if (!e.detail) car.angle+=Number(arrow.dataset.turn)*.2;
    };
    reset();
    return ()=>{
        const events=new AbortController();
        const options={signal:events.signal};
        document.addEventListener('keydown',e=>{
            if (dashboard.hidden || e.repeat) return;
            if (e.key==='ArrowUp' || e.key==='ArrowDown') {
                throttle(e.key==='ArrowUp');
            } else if (e.key==='ArrowLeft' || e.key==='ArrowRight') keys.add(e.key);
            else return;
            e.preventDefault();
        },options);
        document.addEventListener('keyup',e=>keys.delete(e.key),options);
        window.addEventListener('blur',stop,options);
        document.addEventListener('visibilitychange',stop,options);
        start();
        return ()=>{
            events.abort();
            park();
        };
    };
}
