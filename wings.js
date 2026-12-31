// ABOUTME: Fly through three routes, each with six formations and a boss.
// ABOUTME: Keep combat, rescues and collectible powers independent of the drawing clock.

import {drawSky} from './wings-view.js';

const clamp=(value,lo,hi)=>Math.min(hi,Math.max(lo,value));
const drops=['wingman','spread','rapid','shield','wingman','spread'];
const routes=[
    ['sea','🌊','Islands'],
    ['ice','❄️','Ice'],
    ['fire','🌋','Volcanoes']
];
const routeLength=drops.length+1;
const stages=routes.length*routeLength;
const checkpoint='vogon-wings-route-v1';

function unlockedRoute() {
    try {
        const saved=localStorage.getItem(checkpoint);
        return routes.findIndex((_,i)=>String(i)===saved || (!i && saved===null));
    } catch { return -1; }
}

export const height=560;

export class Squadron {
    constructor(route=0) {
        this.width=400;
        this.x=this.aimX=200;
        this.y=this.aimY=460;
        this.wave=route*routeLength;
        this.stars=this.time=0;
        this.spread=this.rapid=this.shield=this.wingman=0;
        this.pickups=[];
        this.hearts=3;
        this.grace=0;
        this.sparks=[];
        this.formation();
        this.mode='ready';
    }
    get route() { return Math.floor(this.wave/routeLength); }
    get stage() { return this.wave%routeLength; }
    formation() {
        this.shots=[];
        this.bolts=[];
        this.mode='flying';
        this.cooldown=this.elapsed=0;
        this.returnFire=2;
        this.salvo=0;
        const boss=this.stage===drops.length;
        const count=boss?1:5+this.stage;
        this.enemies=Array.from({length:count},(_,i)=>{
            const kind=boss?'boss':this.stage && (i+this.stage)%3===0?'spinner':'drone';
            const life=boss?42+this.route*12:kind==='spinner'?3:1+this.route;
            return {i,kind,life,max:life,r:boss?58:24};
        });
        this.position();
    }
    position() {
        for(const e of this.enemies) {
            const t=this.elapsed,i=e.i;
            if(e.kind==='boss') {
                e.x=this.width*(.5+.24*Math.sin(t*(.94+.1*this.route)));
                e.y=155+30*Math.sin(t*[1.25,2.08,.57][this.route]);
                continue;
            }
            const row=Math.floor(i/3),col=[0,-1,1][i%3];
            const phase=t*(.94+this.stage*.09);
            if(this.route===1) {
                // The owls bank together in a V.
                e.x=this.width*(.5+col*(.24+.04*Math.cos(phase))+.12*Math.sin(phase+row*.5));
                e.y=245-row*43-Math.abs(col)*22+9*Math.cos(phase+col);
            } else if(this.route===2) {
                // The beetles dive one column at a time.
                e.x=this.width*(.5+col*.265+.105*Math.sin(phase*1.3+row));
                e.y=208-row*37+39*Math.sin(phase*1.4+col*2);
            } else {
                e.x=this.width*(.5+col*.265+.11*Math.sin(phase+row*1.8));
                e.y=99+(3-row)*44+14*Math.sin(t*1.5+i)+col*6;
            }
        }
    }
    resize(width) {
        const ratio=width/this.width;
        for(const obj of [...this.shots,...this.bolts,...this.sparks,...this.pickups]) obj.x*=ratio;
        this.x=clamp(this.x*ratio,31,width-31);
        this.aimX=clamp(this.aimX*ratio,31,width-31);
        this.width=width;
        this.position();
    }
    fly(x,y) {
        if(this.mode==='ready') this.mode='flying';
        if(this.mode!=='flying') return;
        this.aimX=clamp(x,31,this.width-31);
        this.aimY=clamp(y,294,517);
    }
    pause() {
        if(this.mode==='flying') this.mode='paused';
        else if(this.mode==='paused') this.mode='flying';
    }
    get escorts() {
        return Array.from({length:this.wingman},(_,i)=>{
            const x=clamp(this.x+(i?46:-46),18,this.width-18);
            return {x,y:Math.min(height-18,this.y+(Math.abs(x-this.x)<38?34:17))};
        });
    }
    burst(x,y,color) {
        this.sparks.push({x,y,color,age:0});
    }
    advance(dt) {
        if(this.mode!=='flying') return;
        this.time+=dt;
        this.elapsed+=dt;
        this.grace=Math.max(0,this.grace-dt);
        this.sparks=this.sparks.filter(p=>(p.age+=dt)<.55);
        this.x+=clamp(this.aimX-this.x,-this.width*dt*1.55,this.width*dt*1.55);
        this.y+=clamp(this.aimY-this.y,-dt*540,dt*540);
        let collected=false;
        this.pickups=this.pickups.filter(item=>{
            item.y+=dt*68;
            if(Math.hypot(item.x-this.x,item.y-this.y)>45) return item.y<height+27;
            this[item.power]++;
            collected=true;
            this.burst(this.x,this.y-25,'#ffdf49');
            this.cooldown=0;
            return false;
        });
        this.position();
        this.cooldown-=dt;
        if(this.cooldown<=0) {
            this.cooldown+=.26/(1+.36*this.rapid);
            for(let i=-this.spread;i<=this.spread;i++) {
                this.shots.push({x:this.x+4*i,y:this.y-24,vx:i*87});
            }
            for(const ship of this.escorts) this.shots.push({x:ship.x,y:ship.y-16,vx:0});
        }
        this.returnFire-=dt;
        if(this.returnFire<=0) {
            const e=this.enemies[this.salvo++%this.enemies.length];
            const boss=e.kind==='boss';
            this.returnFire=boss?1.13:2.55-this.stage*.18;
            const vy=110+this.stage*10;
            const vx=clamp((this.x-e.x)*vy/(this.y-e.y),-150,150);
            const fan=this.route===1?[-110,-34,34,110]:this.route===2 && this.salvo%2?[-48,48]:[-88,0,88];
            for(const delta of boss?fan:[0])
                this.bolts.push({x:e.x,y:e.y+14,vx:vx+delta,vy});
        }
        this.bolts=this.bolts.filter(b=>{
            b.x+=dt*b.vx;
            b.y+=dt*b.vy;
            if(Math.hypot(b.x-this.x,b.y-this.y)>23) return b.y<height+14 && b.x>-15 && b.x<this.width+15;
            if(!this.grace) {
                if(this.shield) this.shield--;
                else this.hearts--;
                this.burst(this.x,this.y,'#89fbff');
                this.grace=1.65;
                if(!this.hearts) {
                    this.hearts=3;
                    this.grace=4;
                }
            }
            return false;
        });
        let last;
        this.shots=this.shots.filter(b=>{
            b.y-=dt*575;
            b.x+=dt*b.vx;
            const e=this.enemies.find(enemy=>enemy.life && Math.hypot(b.x-enemy.x,b.y-enemy.y)<enemy.r+5);
            if(!e) return b.y>-15;
            e.life--;
            e.hit=.1;
            if(!e.life) {
                last=e;
                this.stars+=e.kind==='boss'?10:1;
                this.burst(e.x,e.y,'#ffe458');
            }
            return false;
        });
        this.enemies=this.enemies.filter(e=>e.life);
        for(const e of this.enemies) if(e.hit>0) e.hit-=dt;
        if(!this.enemies.length && this.wave===stages-1) {
            this.mode='won';
            this.bolts=[];
            this.shots=[];
            this.pickups=[];
        } else if(!this.enemies.length) {
            if(last.kind==='boss') this.pickups=[];
            else {
                const power=drops[this.stage];
                const pending=this.pickups.filter(item=>item.power===power).length;
                const full=this[power]+pending>=(power==='wingman'?2:3);
                this.pickups.push({x:last.x,y:last.y,power:full?'shield':power});
            }
            this.wave++;
            this.hearts=3;
            this.grace=0;
            this.formation();
        }
        return collected;
    }
}

export function starWings(toy,sound) {
    toy.innerHTML=`<canvas tabindex="0" aria-label="Tap or drag to fly. Arrow keys steer. Shoot automatically."></canvas>
        <div id="wings-hud"><span>⭐ <output id="wings-score">0</output></span>
            <output id="wings-wave"></output><output id="wings-life"></output>
            <button id="wings-pause" aria-label="Pause">Ⅱ</button></div>
        <button id="wings-hint" disabled>Loading…</button>
        <div id="wings-routes" role="group" aria-label="Starting sky" hidden>
            ${routes.map(([id,icon,name],i)=>`<button data-route="${id}" aria-label="${name}, stage ${i*routeLength+1}">${icon}</button>`).join('')}
        </div>
        <div id="wings-panel" hidden>
            <strong>★ Sky Ace!</strong>
            <button id="wings-again">↻ Again</button>
        </div>`;
    const get=q=>toy.querySelector(q);
    const canvas=get('canvas'),g=canvas.getContext('2d'),hint=get('#wings-hint');
    const panel=get('#wings-panel'),pause=get('#wings-pause'),again=get('#wings-again');
    const events=new AbortController();
    const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const art=new Image(),skies=new Image();
    const menu=get('#wings-routes');
    const keys=new Set();
    let unlocked=Math.max(0,unlockedRoute());
    let game=new Squadron(unlocked),loaded=false,frame,last,pointer;
    function release() {
        pointer=null;
        keys.clear();
    }
    function controls() {
        const {mode,wave,stars,hearts,shield}=game;
        toy.dataset.mode=loaded?mode:'loading';
        get('#wings-score').value=stars;
        get('#wings-life').value='♥'.repeat(hearts)+(shield?' ⬟'+shield:'');
        get('#wings-wave').value=(wave+1)+' / '+stages;
        menu.hidden=!loaded || mode!=='ready';
        if(!menu.hidden) for(const [i,key] of Array.from(menu.children).entries()) {
            key.disabled=i>unlocked;
            key.setAttribute('aria-pressed',i===game.route);
        }
        canvas.ariaDescription=game.wingman===1?'1 wingman':game.wingman+' wingmen';
        pause.disabled=!loaded || !['flying','paused'].includes(mode);
        pause.ariaLabel=mode==='paused'?'Resume':'Pause';
        pause.textContent=mode==='paused'?'▶':'Ⅱ';
        hint.hidden=mode!=='ready' && mode!=='paused';
        hint.disabled=mode!=='paused';
        if(loaded) hint.textContent=mode==='paused'?'▶ Resume':'Tap to fly';
        panel.hidden=mode!=='won';
        if(!panel.hidden) {
            release();
            again.focus({preventScroll:true});
        }
    }
    function toggle() {
        release();
        game.pause();
        controls();
        canvas.focus({preventScroll:true});
    }
    pause.onclick=toggle;
    hint.onclick=()=>{
        if(game.mode==='paused') return toggle();
        if(toy.dataset.mode==='error') load();
    };
    function start(route) {
        game=new Squadron(route);
        controls();
        canvas.focus({preventScroll:true});
    }
    again.onclick=()=>start(0);
    for(const [i,key] of Array.from(menu.children).entries()) key.onclick=()=>start(i);
    function steer(e) {
        const box=canvas.getBoundingClientRect();
        game.fly((e.clientX-box.x)/box.width*game.width,(e.clientY-box.y)/box.height*height);
        if(toy.dataset.mode!==game.mode) controls();
    }
    canvas.onpointerdown=e=>{
        if(!loaded || !e.isPrimary || e.button!==0 || !['ready','flying'].includes(game.mode)) return;
        canvas.setPointerCapture(e.pointerId);
        pointer=e.pointerId;
        steer(e);
    };
    canvas.onpointermove=e=>{if(e.pointerId===pointer) steer(e);};
    canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>{
        if(e.pointerId===pointer) pointer=null;
    };
    canvas.onclick=e=>{
        if(!loaded || e.detail || game.mode!=='ready') return;
        game.fly(game.x,game.y);
        controls();
    };
    on(document,'keydown',e=>{
        if(!loaded || e.altKey || e.metaKey || e.ctrlKey) return;
        if(e.key==='p' && !e.repeat && !pause.disabled) return toggle();
        if(!['ready','flying'].includes(game.mode)) return;
        if(!e.key.startsWith('Arrow') && !(e.code==='Space' && e.target===canvas)) return;
        e.preventDefault();
        if(e.repeat) return;
        keys.add(e.key);
        game.fly(game.x,game.y);
        controls();
    });
    on(document,'keyup',e=>keys.delete(e.key));
    on(window,'blur',()=>{if(game.mode==='flying') toggle();});
    on(document,'visibilitychange',()=>{if(document.hidden && game.mode==='flying') toggle();});

    function render(now) {
        const w=canvas.clientWidth,h=canvas.clientHeight;
        const dt=Math.min(.05,(now-(last??now))/1000);
        last=now;
        frame=requestAnimationFrame(render);
        if(!w || !h) return;
        const dpr=Math.min(2,devicePixelRatio);
        if(canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {
            canvas.width=Math.round(w*dpr);
            canvas.height=Math.round(h*dpr);
        }
        const width=clamp(height*w/h,310,1300);
        if(game.width!==width) game.resize(width);
        if(game.mode==='flying') {
            const dx=keys.has('ArrowRight')-keys.has('ArrowLeft');
            const dy=keys.has('ArrowDown')-keys.has('ArrowUp');
            if(dx || dy) game.fly(game.x+width*dt*dx,game.y+dt*dy*380);
            const {stars,hearts,shield,route}=game;
            const collected=game.advance(dt);
            if(game.route>unlocked) {
                unlocked=game.route;
                const saved=unlockedRoute();
                if(saved>=0 && saved<unlocked) {
                    try { localStorage.setItem(checkpoint,String(unlocked)); } catch { /* Keep flying in memory. */ }
                }
            }
            if(collected || game.mode==='won' || game.route!==route) sound('bell');
            else if(stars!==game.stars) sound('pop');
            else if(hearts!==game.hearts || shield!==game.shield) sound('snap');
            if(collected || stars!==game.stars || hearts!==game.hearts || shield!==game.shield) controls();
        }
        g.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
        drawSky(g,game,art,reduced.matches,skies);
    }
    async function load() {
        controls();
        hint.textContent='Loading…';
        art.src='toys/planes.webp';
        skies.src='toys/skies.webp';
        try {
            await Promise.all([art.decode(),skies.decode()]);
        } catch {
            if(events.signal.aborted) return;
            hint.textContent='Tap to retry';
            hint.disabled=false;
            toy.dataset.mode='error';
            return;
        }
        if(events.signal.aborted) return;
        loaded=true;
        controls();
        frame=requestAnimationFrame(render);
    }
    load();
    return ()=>{
        events.abort();
        cancelAnimationFrame(frame);
        toy.replaceChildren();
        delete toy.dataset.mode;
    };
}
