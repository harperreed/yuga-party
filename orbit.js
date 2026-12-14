// ABOUTME: Paint six procedurally shaded globes for the tape reader and passport.
// ABOUTME: Composite the active 3D ship over the planet in its actual flight.

import { heart, telemetry } from './rockets.js';
import { projector } from './projection.js';

const worlds=new Map();
const {sin,cos,PI}=Math;
function terrain(id,x,y) {
    const clouds=sin(x*5+sin(y*8))+cos(y*7+x)+.45*sin(x*12-y*14)+.18*cos(35*y+13*x);
    switch(id) {
        case 0: return 90+30*sin(28*y+clouds)+30*clouds;
        case 1: return Math.abs(y)>1.16 ? 220 : clouds>.12 ? 155+clouds*22 : 55+20*sin(y*30+x);
        case 2: return 132+54*sin(y*20+sin(5*x)+clouds)+25*sin(47*y);
        case 3: return ((Math.floor(x*17)^Math.floor(y*12))&3)*38+60;
        case 4: return 125+clouds*32+25*sin(y*50+x*50)+22*cos(80*y);
        default: return 36+35*Math.max(0,clouds)+85*(Math.abs(y)<.03);
    }
}
function globe(id,amber) {
    const key=id+6*Number(amber);
    if (worlds.has(key)) return worlds.get(key);
    const world=document.createElement('canvas');
    world.width=world.height=320;
    const ctx=world.getContext('2d');
    const image=ctx.createImageData(320,320);
    for (let j=0;j<320;j++) for(let i=0;i<320;i++) {
        const x=(i-160)/159, y=(j-160)/159;
        if (x*x+y*y>1) continue;
        const z=Math.sqrt(1-x*x-y*y);
        const light=Math.max(0,-.65*x-.56*y+.5*z);
        const surface=terrain(id,Math.atan2(x,z),Math.asin(y));
        const dither=((j%2)*2+(i%2)) * 6;
        const value=18+surface*(.12+light)+165*(1-z)**5+dither;
        const level=Math.floor(value/15)*15;
        image.data.set([amber?level*1.28:level*.54,level,amber?level*.34:level*.73,255],4*(j*320+i));
    }
    ctx.putImageData(image,0,0);
    worlds.set(key,world);
    return world;
}
function planet(ctx,id,x,y,r,amber) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate([-.35,.3,.32,-.6,.1,-.28][id]);
    ctx.strokeStyle=amber?'#ffcd65':'#85ff99';
    function rings(a) {
        if (id!==0 && id!==2 && id!==5) return;
        for(const b of [1.23,1.34,1.38,1.5,1.53]) {
            ctx.beginPath();
            ctx.ellipse(0,0,r*b,r*b*.21,0,a,a+PI);
            ctx.stroke();
        }
    }
    rings(PI);
    ctx.drawImage(globe(id,amber),-r,-r,2*r,2*r);
    ctx.beginPath();
    ctx.arc(0,0,r,0,PI*2);
    ctx.stroke();
    rings(0);
    if (id===1 || id===4) ctx.drawImage(globe(3,amber),r*.84,-1.22*r,.43*r,.43*r);
    ctx.restore();
}

export function planetIcon(id,amber) {
    const icon=document.createElement('canvas');
    icon.width=144;
    icon.height=112;
    icon.setAttribute('aria-hidden','true');
    planet(icon.getContext('2d'),id,72,56,44,amber);
    return icon;
}

export function orbitCamera(modelFor) {
    const lens=projector();
    const craft=document.createElement('canvas');
    function draw(canvas,state,deck,now,motion) {
        const w=Math.min(960,Math.round(canvas.clientWidth*devicePixelRatio));
        const h=Math.min(650,Math.round(canvas.clientHeight*devicePixelRatio));
        if (!w || !h) return;
        if (canvas.width!==w || canvas.height!==h) {
            canvas.width=w;
            canvas.height=h;
            craft.width=Math.round(w*.61);
            craft.height=Math.round(h*.83);
        }
        const shipId=deck.running?deck.pilot:state.active;
        const ship=state.ships[shipId];
        const model=modelFor(shipId);
        const amber=model===heart || state.color==='amber';
        const ctx=canvas.getContext('2d');
        ctx.clearRect(0,0,w,h);
        ctx.fillStyle=ctx.strokeStyle=amber?'#ffcd65':'#85ff99';
        const t=motion?now:0;
        const {progress,power}=telemetry(ship.task,now);
        const travel=ship.task?.kind==='GO';
        for (let i=0;i<145;i++) {
            ctx.globalAlpha=.25+.14*(i%5);
            const x=((i*.413-t*.000018*(1+i%3))%1+1)%1;
            ctx.fillRect(w*x,h*((i*.3273)%1),1.5+power*(i%15),1.5);
        }
        ctx.globalAlpha=.35;
        ctx.beginPath();
        ctx.ellipse(.72*w,.5*h,w*.57,h*.22,-.31,0,PI*2);
        ctx.stroke();
        ctx.globalAlpha=1;
        const radius=Math.min(w*.208,h*.34);
        const offset=travel && motion ? progress*1.25 : 0;
        planet(ctx,ship.at,(.72-offset)*w,h*.48,radius,amber);
        if (travel && motion) planet(ctx,ship.task.to,(1.97-offset)*w,h*.48,radius,amber);
        const yaw=.63+.15*sin(t/2100);
        lens.render(craft.getContext('2d'),model,
            {yaw,pitch:.46,zoom:1,split:0,selected:-1},amber,power,t);
        ctx.drawImage(craft,.005*w,h*(.14+.035*sin(t/1100)));
        if (deck.running && deck.code[deck.position-1]==='SCAN') {
            ctx.globalAlpha=.45;
            const y=motion?(now%1100)/1100:.5;
            ctx.fillRect(.5*w,h*.48+radius*(2*y-1),w*.44,3);
        }
        ctx.globalAlpha=1;
    }
    return draw;
}
