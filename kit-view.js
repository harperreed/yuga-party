// ABOUTME: Draw the launch pad, the rocket and everything it passes on the way up.
// ABOUTME: Keep part positions in one layout so touches land on what the child sees.

import {canDrop,extras,fuelFor,landmarks,roomFor} from './kit.js';

const tall={nose:.62,cabin:.668,engine:.53,tank:.6};
const wide={nose:.66,cabin:.69,engine:1};
const nozzles=[[.5],[.36,.64],[.31,.5,.69]];
const tanks=[['#ff6b5a','#fff1d6'],['#ffc33d','#ff8a3c'],['#35cdb9','#a9f5d8']];
const sheets={world:['worlds',418],probe:['probes',512]};
const names=['worlds','probes','sky','roll-1','roll-2','roll-3',...['nose','cabin','engine'].flatMap(kind=>[0,1,2].map(i=>kind+i))];
const metres=h=>Math.round(h).toLocaleString('en-US')+' m';
const calm=matchMedia('(prefers-reduced-motion: reduce)');

export const height=stack=>tall.nose+stack.reduce((sum,p)=>sum+tall[p.kind],0);

export function kitView(canvas) {
    const c=canvas.getContext('2d');
    const art=Object.fromEntries(names.map(name=>{
        const image=new Image();
        image.src='toys/'+name+'.webp';
        return [name,image];
    }));
    const view={width:1,height:1,left:0,bottom:0};
    const bounced=new WeakMap();
    let clock=0;

    function resize(tray) {
        view.width=canvas.clientWidth;
        view.height=canvas.clientHeight;
        // On short screens the parts sit beside the pad instead of below it.
        const beside=tray.offsetHeight>=view.height;
        view.left=beside?tray.offsetWidth:0;
        view.bottom=beside?0:tray.offsetHeight;
        const scale=Math.min(2,devicePixelRatio || 1);
        canvas.width=view.width*scale;
        canvas.height=view.height*scale;
        c.setTransform(scale,0,0,scale,0,0);
    }

    // The pad and the touch targets share this layout.
    function pad(stack) {
        const base=view.height-view.bottom-18;
        const room=view.width-view.left;
        const size=Math.min(room*.3,view.height*.3,(base-44)/Math.max(2.9,height(stack)+.2));
        const x=view.left+room/2;
        let y=base;
        const spots=stack.map((p,i)=>{
            const bottom=y;
            y-=tall[p.kind]*size;
            return {i,top:y,bottom};
        });
        spots.push({i:'nose',top:y-tall.nose*size,bottom:y});
        return {x,base,size,spots};
    }
    const flightSize=stack=>Math.min(view.width*.24,view.height*.17,view.height*.46/height(stack));

    function sprite(item,x,y,size,turn=0,flip=false) {
        let image,sx,sy,cell;
        const group=item.world?'world':item.probe?'probe':null;
        if(group) {
            const [name,span]=sheets[group];
            image=art[name];
            cell=span-8;
            sx=item[group][0]*span+4;
            sy=item[group][1]*span+4;
        } else {
            image=art['roll-'+item.sheet];
            cell=250;
            sx=item.slot%4*256+3;
            sy=Math.floor(item.slot/4)*256+3;
        }
        if(!image.naturalWidth) return;
        c.save();
        c.translate(x,y);
        c.rotate(turn);
        if(flip) c.scale(-1,1);
        c.drawImage(image,sx,sy,cell,cell,-size/2,-size/2,size,size);
        c.restore();
    }
    function star(x,y,r,inner=.48) {
        c.beginPath();
        for(let i=0;i<10;i++) {
            const d=i%2?r*inner:r;
            c.lineTo(x+Math.sin(i*Math.PI/5)*d,y-Math.cos(i*Math.PI/5)*d);
        }
        c.closePath();
    }
    function flame(x,y,w,length,hue) {
        length*=calm.matches?.9:.75+Math.random()*.4;
        const glow=c.createLinearGradient(0,y,0,y+length);
        glow.addColorStop(0,'#fffbd0');
        glow.addColorStop(.3,hue);
        glow.addColorStop(1,'#ff4a1c00');
        c.fillStyle=glow;
        c.beginPath();
        c.moveTo(x-w/2,y);
        c.quadraticCurveTo(x-w*.7,y+length*.5,x,y+length);
        c.quadraticCurveTo(x+w*.7,y+length*.5,x+w/2,y);
        c.fill();
    }
    function tank(style,w,h) {
        const [color,band]=tanks[style];
        const shine=c.createLinearGradient(-w/2,0,w/2,0);
        for(const [at,fill] of [[0,'#0003'],[.3,'#fff5'],[.6,'#fff0'],[1,'#0005']]) shine.addColorStop(at,fill);
        for(const fill of [color,shine]) {
            c.fillStyle=fill;
            c.beginPath();
            c.roundRect(-w/2,-h/2,w,h,w*.11);
            c.fill();
        }
        c.fillStyle=band;
        c.fillRect(-w/2,-h*.2,w,h*.4);
        c.fillStyle=color;
        star(0,0,h*.17);
        c.fill();
    }
    function body(p,x,y,size) {
        const since=clock-(bounced.get(p) ?? -1);
        const grow=calm.matches || since>.25?1:1+.25*(1-since/.25)*Math.sin(since*22);
        c.save();
        c.translate(x,y);
        c.scale(grow,grow);
        if(p.kind==='tank') tank(p.art,size*.64,tall.tank*size);
        else {
            const image=art[p.kind+p.art],w=wide[p.kind]*size;
            const h=w*image.naturalHeight/image.naturalWidth;
            if(h) c.drawImage(image,-w/2,-h/2,w,h);
        }
        c.restore();
    }
    function pair(name,x,y,size,burning) {
        const item=extras[name],d=size*.6;
        for(const side of [-1,1]) {
            const at=x+side*size*.62;
            if(burning && item.flame) flame(at,y+d*.32,d*(name==='volcano'?.5:.28),d*(name==='volcano'?1.5:.8),item.flame);
            sprite(item,at,y,d,calm.matches?0:side*Math.sin(clock*5)*.06,side>0);
        }
    }
    function rocket(stack,nose,x,base,size,burning=false) {
        let y=base;
        const middles=stack.map(p=>{
            const h=tall[p.kind]*size;
            y-=h;
            return y+h/2;
        });
        if(burning) {
            const engine=stack[0],top=middles[0]+tall.engine*size*.44;
            for(const at of nozzles[engine.art]) flame(x+(at-.5)*size,top,size*.17,size*(.6+engine.art*.12),'#ffcf3a');
        }
        stack.forEach((p,i)=>{if(p.side) pair(p.side,x,middles[i],size,burning);});
        stack.forEach((p,i)=>body(p,x,middles[i],size));
        body(nose,x,y-tall.nose*size/2,size);
    }

    function cloud(x,y,size) {
        c.fillStyle='#ffffffd9';
        c.beginPath();
        for(const [dx,dy,r] of [[-.5,.05,.28],[-.15,-.1,.38],[.25,-.02,.32],[.55,.1,.22]]) {
            c.moveTo(x+(dx+r)*size,y+dy*size);
            c.arc(x+dx*size,y+dy*size,r*size,0,7);
        }
        c.fill();
    }
    function landmark(place,x,y,size) {
        if(place.name==='Clouds') cloud(x,y,size);
        else sprite(place,x,y,size);
    }
    function backdrop(h) {
        const dusk=Math.min(1,h/1100);
        const mix=(a,b)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*dusk))})`;
        const sky=c.createLinearGradient(0,0,0,view.height);
        sky.addColorStop(0,mix([72,178,255],[14,12,62]));
        sky.addColorStop(1,mix([206,241,255],[52,38,128]));
        c.fillStyle=sky;
        c.fillRect(0,0,view.width,view.height);
        if(h>500 && art.sky.naturalWidth) {
            c.globalAlpha=Math.min(1,(h-500)/800);
            c.drawImage(art.sky,0,0,view.width,view.height);
            c.globalAlpha=1;
        }
    }
    function ground(x,base,size) {
        if(base>view.height+300) return;
        c.fillStyle='#5fc46b';
        c.beginPath();
        c.ellipse(view.width/2,base+view.height*.5+6,view.width*.95,view.height*.53,0,0,7);
        c.fill();
        c.fillStyle='#464a72';
        c.beginPath();
        c.roundRect(x-size*.8,base-4,size*1.6,20,8);
        c.fill();
        c.fillStyle='#ffc33d';
        for(let i=-2;i<3;i++) c.fillRect(x+i*size*.3-5,base-1,10,6);
    }
    // Each lamp on the crane is one place for a part. Bright lamps are free.
    function crane(used,room,x,base,size) {
        const step=Math.min(tall.cabin*size,(base-34)/room);
        c.fillStyle='#e8553f';
        c.fillRect(x-5,base-room*step,10,room*step);
        for(let i=0;i<room;i++) {
            c.fillStyle=i<used?'#7a2b2b':'#ffe45c';
            c.beginPath();
            c.arc(x,base-(i+.5)*step,Math.min(9,step*.3),0,7);
            c.fill();
        }
    }
    function label(text) {
        c.font='800 24px Nunito,sans-serif';
        c.textAlign='center';
        c.lineWidth=5;
        c.lineJoin='round';
        c.strokeStyle='#26205a';
        c.fillStyle='white';
        const x=view.left+(view.width-view.left)/2;
        c.strokeText(text,x,32);
        c.fillText(text,x,32);
    }
    function ladder(h,best) {
        const x=view.width-25,top=26,count=landmarks.length;
        const step=(view.height-Math.min(120,view.height*.2))/count,size=Math.min(34,step*.85);
        function rung(value) {
            const next=landmarks.findIndex(place=>value<place.at);
            if(next<0) return top;
            const from=next?landmarks[next-1].at:0;
            return top+(count-next-(value-from)/(landmarks[next].at-from))*step;
        }
        c.strokeStyle='#ffffff66';
        c.lineWidth=4;
        c.beginPath();
        c.moveTo(x,top);
        c.lineTo(x,top+count*step);
        c.stroke();
        landmarks.forEach((place,i)=>{
            c.globalAlpha=Math.max(best,h)>=place.at?1:.45;
            landmark(place,x,top+(count-i-1)*step,size);
        });
        c.globalAlpha=1;
        if(best) {
            const y=rung(best);
            c.fillStyle='#ffdf56';
            c.beginPath();
            c.moveTo(x-34,y-6);
            c.lineTo(x-20,y);
            c.lineTo(x-34,y+6);
            c.fill();
        }
        c.fillStyle='#ff5a4a';
        c.strokeStyle='white';
        c.lineWidth=3;
        c.beginPath();
        c.arc(x,rung(h),8,0,7);
        c.fill();
        c.stroke();
    }
    function gauge(flight) {
        const top=view.height*.3,h=view.height*.4,left=flight.fuel/fuelFor(flight.stack);
        c.fillStyle='#17163fb0';
        c.beginPath();
        c.roundRect(16,top,18,h,9);
        c.fill();
        c.fillStyle=left>.3?'#7dff8a':'#ff8a3c';
        c.beginPath();
        c.roundRect(19,top+3+(h-6)*(1-left),12,(h-6)*left,6);
        c.fill();
    }

    function build({kit,nose,drag,slot,picked,shake}) {
        const {x,base,size,spots}=pad(kit.stack),room=roomFor(kit.best);
        cloud(view.width*.2,view.height*.2,view.width*.2);
        cloud(view.width*.82,view.height*.13,view.width*.15);
        ground(x,base,size);
        crane(kit.stack.length,room,x-size*1.18,base,size);
        rocket(kit.stack,nose,x+(shake>0 && !calm.matches?Math.sin(clock*60)*6:0),base,size);
        const spot=spots.find(s=>s.i===picked);
        if(spot) {
            c.strokeStyle='#27d9ff';
            c.lineWidth=4;
            c.strokeRect(x-size*.55,spot.top,size*1.1,spot.bottom-spot.top);
        }
        if(drag?.moved) {
            if(slot!==null && !extras[drag.kind] && kit.stack.length<room) {
                c.fillStyle='white';
                c.beginPath();
                c.roundRect(x-size*.6,(slot?spots[slot-1].top:base)-4,size*1.2,8,4);
                c.fill();
            }
            if(extras[drag.kind]) sprite(extras[drag.kind],drag.x,drag.y,size*.75);
            else {
                if(drag.part.side) pair(drag.part.side,drag.x,drag.y,size);
                body(drag.part,drag.x,drag.y,size);
            }
        }
        if(kit.best) label('★ '+metres(kit.best));
    }
    function fly({flight,nose,x,aim,things,kit,since}) {
        for(const t of things) {
            if(t.star) {
                star(t.x,t.y,t.size*.5);
                c.fillStyle='#ffcf33';
                c.strokeStyle='#e8741c';
                c.lineWidth=3;
                c.stroke();
                c.fill();
            } else if(t.gift) {
                sprite(extras[t.gift],t.x,t.y,t.size*.75);
                c.fillStyle='#ffffff30';
                c.strokeStyle='white';
                c.lineWidth=3;
                c.beginPath();
                c.arc(t.x,t.y,t.size*.62,0,7);
                c.fill();
                c.stroke();
            }
        }
        const from=view.height-view.bottom-18,to=view.height*.8;
        c.save();
        c.translate(x,from+(to-from)*Math.min(1,since/1.2));
        c.rotate(Math.max(-.4,Math.min(.4,(aim-x)*.004)));
        rocket(flight.stack,nose,0,0,flightSize(flight.stack),flight.fuel>0);
        c.restore();
        ladder(flight.h,kit.best);
        if(flight.fuel || canDrop(flight)) gauge(flight);
        label(metres(flight.h));
    }
    function parachute({flight,nose,fall}) {
        const size=flightSize(flight.stack),r=Math.max(size*1.1,42),top=-height(flight.stack)*size,y=top-r*.6;
        c.save();
        c.translate(view.width/2,view.height*.74);
        c.rotate(calm.matches?0:Math.sin(fall*4)*.09);
        c.fillStyle='#ff6b5a';
        c.beginPath();
        c.arc(0,y,r,Math.PI,0);
        c.fill();
        c.fillStyle='#fff1d6';
        c.beginPath();
        c.ellipse(0,y,r*.35,r,0,Math.PI,0);
        c.fill();
        c.strokeStyle='white';
        c.lineWidth=2;
        c.beginPath();
        for(const at of [-1,-.35,.35,1]) {
            c.moveTo(at*r,y);
            c.lineTo(0,top+size*.2);
        }
        c.stroke();
        rocket(flight.stack,nose,0,0,size);
        c.restore();
    }
    function debris(bits) {
        for(const b of bits) {
            if(b.color) {
                c.globalAlpha=Math.max(0,b.life);
                c.fillStyle=b.color;
                c.beginPath();
                c.arc(b.x,b.y,5,0,7);
                c.fill();
                c.globalAlpha=1;
                continue;
            }
            c.save();
            c.translate(b.x,b.y);
            c.rotate(b.turn);
            if(b.part.side) pair(b.part.side,0,0,b.size);
            if(extras[b.part.kind]) sprite(extras[b.part.kind],0,0,b.size*.7);
            else body(b.part,0,0,b.size);
            c.restore();
        }
    }
    function draw(scene) {
        clock=scene.clock;
        const {mode,flight,fall,things,bits}=scene;
        const h=mode==='build'?0:mode==='fly'?flight.h:flight.top*Math.max(0,1-fall/2)**2;
        backdrop(h);
        if(mode==='build') build(scene);
        else {
            for(const t of things) {
                if(t.cloud) cloud(t.x,t.y,t.size);
                else if(t.place) landmark(t.place,t.x,t.y,t.size);
            }
            const sink=mode==='fly'?h*5:Math.max(0,2-fall)**2*view.height;
            ground(view.width/2,view.height-18+sink,view.width*.2);
            if(mode==='fly') fly(scene);
            else parachute(scene);
        }
        debris(bits);
    }
    return {view,resize,pad,flightSize,draw,bounce:p=>bounced.set(p,clock),tall};
}
