// ABOUTME: Fly a first-person ship with manual steering and assisted docking.
// ABOUTME: Project the stations, planets, lights and approach gates into the cockpit.

export const stations=[
    {name:'Star',color:'#ffca43',x:0,y:0,z:240},
    {name:'Whale',color:'#46e0ef',x:-210,y:66,z:105},
    {name:'Owl',color:'#ff8db7',x:190,y:-78,z:-125}
];

export function craft() {
    return {x:0,y:0,z:0,yaw:0,pitch:0,speed:0,flying:false,target:null,docked:null};
}

const {sin,cos,atan2,hypot,PI}=Math;
const limit=(n,max)=>Math.max(-max,Math.min(max,n));
const distance=(p,s)=>hypot(p.x-s.x,p.y-s.y,p.z-s.z);
function forwardDistance(p,s) {
    return ((p.x-s.x)*sin(s.yaw)+(p.z-s.z)*cos(s.yaw))*cos(s.pitch)+(p.y-s.y)*sin(s.pitch);
}

export function advanceFlight(s,dt,right,up) {
    if (right || up) {
        s.target=s.docked=null;
        s.yaw+=right*dt*1.7;
        s.pitch=limit(s.pitch+up*dt*1.4,PI/2);
    }
    let cruise=s.flying ? 65 : 0;
    const p=s.target;
    if (p) {
        const dx=p.x-s.x,dy=p.y-s.y,dz=p.z-s.z;
        const angle=atan2(dx,dz)-s.yaw;
        const turn=atan2(sin(angle),cos(angle));
        const lift=atan2(dy,hypot(dx,dz))-s.pitch;
        s.yaw+=limit(turn,dt*2);
        s.pitch+=limit(lift,dt*2);
        const gap=distance(p,s)-18;
        if (gap<=.6 && Math.abs(turn)+Math.abs(lift)<.1) {
            s.speed=0;
            s.docked=p;
            s.target=null;
            s.flying=false;
            return;
        }
        // Turn in place before accelerating. Ease into the last few metres.
        cruise=Math.abs(turn)+Math.abs(lift)>.2 ? 0 : Math.max(0,Math.min(85,gap*1.7));
    }
    s.speed+=limit(cruise-s.speed,dt*150);
    const step=s.speed*dt;
    s.x+=sin(s.yaw)*cos(s.pitch)*step;
    s.y+=sin(s.pitch)*step;
    s.z+=cos(s.yaw)*cos(s.pitch)*step;
    if (!p && s.flying) {
        const port=stations.find(a=>distance(a,s)<34 && forwardDistance(a,s)>0);
        if (port) s.target=port;
    }
}

function cockpit(canvas,images) {
    const ctx=canvas.getContext('2d');
    const stars=Array.from({length:1000},()=>Array.from({length:3},()=>Math.random()*500));
    return s=>{
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if (!w || !h) return;
        const scale=Math.min(devicePixelRatio,2);
        if (canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
            canvas.width=Math.round(w*scale);
            canvas.height=Math.round(h*scale);
        }
        ctx.setTransform(scale,0,0,scale,w*scale/2,h*scale/2);
        ctx.clearRect(-w/2,-h/2,w,h);
        const f=Math.min(w,h)*.86;
        const a=sin(s.yaw),b=cos(s.yaw),c=sin(s.pitch),d=cos(s.pitch);
        function project(x,y,z) {
            const forward=x*a+z*b,depth=forward*d+y*c;
            if (depth<1) return;
            const k=f/depth;
            return [(x*b-z*a)*k,(forward*c-y*d)*k,k];
        }
        function circle(x,y,r,color,line=0) {
            ctx.beginPath();
            ctx.arc(x,y,r,0,2*PI);
            if (line) {
                ctx.strokeStyle=color;
                ctx.lineWidth=line;
                ctx.stroke();
            } else {
                ctx.fillStyle=color;
                ctx.fill();
            }
        }
        const wrap=n=>n-500*Math.round(n/500);
        for(const star of stars) {
            const v=project(wrap(star[0]-s.x),wrap(star[1]-s.y),wrap(star[2]-s.z));
            if (v) circle(v[0],v[1],Math.min(2.5,.45+v[2]*.23),'#fffbe5');
        }
        for(const p of [...stations].sort((i,j)=>distance(j,s)-distance(i,s))) {
            const dx=p.x-s.x,dy=p.y-s.y,dz=p.z-s.z;
            const world=project(dx+90,dy+55,dz+120);
            if (world) {
                const [x,y,k]=world,r=55*k;
                const globe=ctx.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
                globe.addColorStop(0,'#fffaec');
                globe.addColorStop(.42,p.color);
                globe.addColorStop(1,'#302362');
                circle(x,y,r,globe);
                ctx.beginPath();
                ctx.ellipse(x,y,1.55*r,.31*r,-.3,0,PI);
                ctx.strokeStyle=p.color;
                ctx.lineWidth=.09*r;
                ctx.stroke();
            }
            const v=project(dx,dy,dz);
            if (!v) continue;
            const [x,y,k]=v,r=7*k;
            if (p===s.target) {
                for(let z=40;z<distance(s,p)-15;z+=40) {
                    const gate=project(dx*(1-z/distance(s,p)),dy*(1-z/distance(s,p)),dz*(1-z/distance(s,p)));
                    if (gate) circle(gate[0],gate[1],gate[2]*10,'#c4fffb70',2);
                }
            }
            ctx.fillStyle='#b7b1eb';
            ctx.fillRect(x-2*r,y-.12*r,4*r,.24*r);
            for(const side of [-1,1]) {
                for(let j=0;j<4;j++) {
                    ctx.fillStyle=j%2?'#6997ed':'#446fd4';
                    ctx.fillRect(x+side*(1.2+j*.28)*r,y-r*.44,side*.25*r,.88*r);
                }
            }
            circle(x,y,r,'#121736');
            circle(x,y,r,p.color,r*.18);
            for(let j=0;j<12;j++) circle(x+r*cos(j*PI/6),y+r*sin(j*PI/6),r*.054,'white');
            const img=images[stations.indexOf(p)];
            if (img.naturalWidth) ctx.drawImage(img,x-r*.77,y-r*.77,r*1.54,r*1.54);
        }
        circle(0,0,10,'#fff9',2);
        circle(0,0,2,'#fff');
    };
}

export function spacePilot(toy,sound) {
    const canvas=toy.querySelector('canvas'),go=toy.querySelector('#pilot-go');
    const buttons=[...toy.querySelectorAll('#destinations button:not(#pilot-go)')];
    const message=toy.querySelector('output');
    const draw=cockpit(canvas,buttons.map(b=>b.querySelector('img')));
    const events=new AbortController();
    const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
    const keys=new Set();
    const ship=craft();
    let frame,last=performance.now(),drag,right=0,up=0;
    function status() {
        go.ariaPressed=String(ship.flying);
        go.textContent=ship.flying?'■ Stop':'▶ Go';
        for(const [i,b] of buttons.entries()) b.ariaPressed=String(stations[i]===(ship.target||ship.docked));
        message.textContent=ship.docked?'★ Docked!':ship.target?ship.target.name:ship.flying?'Drag to steer':'Tap a friend or press Go';
    }
    function visit(p) {
        ship.target=p;
        ship.docked=null;
        ship.flying=true;
        ship.speed=0;
        status();
    }
    buttons.forEach((b,i)=>on(b,'click',()=>visit(stations[i])));
    on(go,'click',()=>{
        if (ship.docked) { ship.yaw+=PI; ship.pitch=-ship.pitch; }
        ship.docked=ship.target=null;
        ship.flying=!ship.flying;
        status();
    });
    function release() {
        right=up=0;
        drag=null;
        keys.clear();
    }
    on(canvas,'pointerdown',e=>{
        if (!e.isPrimary || e.button!==0) return;
        canvas.setPointerCapture(e.pointerId);
        drag=e;
    });
    on(canvas,'pointermove',e=>{
        if (drag?.pointerId!==e.pointerId) return;
        right=limit((e.clientX-drag.clientX)/65,1);
        up=limit((drag.clientY-e.clientY)/65,1);
        if (Math.abs(right)+Math.abs(up)>.12) ship.flying=true;
        else right=up=0;
    });
    on(canvas,'pointerup',e=>{
        if (drag?.pointerId!==e.pointerId) return;
        if (!right && !up) {
            const forward=p=>forwardDistance(p,ship)/distance(p,ship);
            visit([...stations].sort((a,b)=>forward(b)-forward(a))[0]);
        }
        release();
    });
    on(canvas,'lostpointercapture',release);
    on(document,'keydown',e=>{
        if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            keys.add(e.key);
            ship.flying=true;
        } else if (e.code==='Space' && !e.repeat && e.target.tagName!=='BUTTON') go.click();
    });
    on(document,'keyup',e=>keys.delete(e.key));
    on(window,'blur',release);
    on(document,'visibilitychange',release);
    function fly(now) {
        const {docked,target}=ship;
        advanceFlight(ship,Math.min(.05,(now-last)/1000),right+keys.has('ArrowRight')-keys.has('ArrowLeft'),
            up+keys.has('ArrowUp')-keys.has('ArrowDown'));
        if (ship.docked && ship.docked!==docked) sound('bell');
        if (ship.docked!==docked || ship.target!==target || go.ariaPressed!==String(ship.flying)) status();
        last=now;
        draw(ship);
        frame=requestAnimationFrame(fly);
    }
    status();
    frame=requestAnimationFrame(fly);
    return ()=>{
        cancelAnimationFrame(frame);
        events.abort();
    };
}
