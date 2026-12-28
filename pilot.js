// ABOUTME: Fly a first-person ship with manual steering and assisted docking.
// ABOUTME: Project the stations, planets, lights and approach gates into the cockpit.

export const stations=[
    {name:'Star',color:'#ffca43',x:0,y:0,z:240},
    {name:'Whale',color:'#46e0ef',x:-210,y:66,z:105},
    {name:'Owl',color:'#ff8db7',x:190,y:-78,z:-125},
    {name:'Mercury',color:'#bd9e87',x:-240,y:-120,z:220},
    {name:'Venus',color:'#ffb547',x:106,y:156,z:264},
    {name:'Earth',color:'#2786fa',x:170,y:0,z:290},
    {name:'Moon',color:'#ddd9ce',x:210,y:85,z:225},
    {name:'Mars',color:'#ff6941',x:310,y:-105,z:65},
    {name:'Jupiter',color:'#f1bc8c',x:-310,y:160,z:-65},
    {name:'Saturn',color:'#ffe092',x:290,y:154,z:-175},
    {name:'Uranus',color:'#83e9eb',x:-195,y:35,z:-255},
    {name:'Neptune',color:'#5674fe',x:15,y:-16,z:-365},
    {name:'Voyager',color:'#ffd45b',x:25,y:-248,z:60},
    {name:'Hubble',color:'#98baf4',x:50,y:246,z:-202},
    {name:'Hayabusa2',color:'#fdc568',x:-175,y:205,z:232},
    {name:'Kibo',color:'#ff859b',x:-256,y:-158,z:-168},
    {name:'Vogons',color:'#c1ee66',x:310,y:84,z:-55},
    {name:'Milliways',color:'#ff89bc',x:-35,y:-247,z:-239}
];

// Paint each badge once. The map and cockpit share its pixels.
function badge({name,color}) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=320;
    const ctx=canvas.getContext('2d');
    ctx.scale(3.2,3.2);
    function oval(x,y,w,h,ink) {
        ctx.beginPath();
        ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
        ctx.fillStyle=ink;
        ctx.fill();
    }
    function path(d,ink) {
        ctx.fillStyle=ink;
        ctx.fill(new Path2D(d));
    }
    function panel(x,y,w,h,ink) {
        ctx.fillStyle=ink;
        ctx.beginPath();
        ctx.roundRect(x,y,w,h,Math.min(4,w/2,h/2));
        ctx.fill();
    }
    const dark='#1a2147',gold='#ffd454',white='#fffde5';
    function panels() {
        panel(2,46,96,8,white);
        for(const x of [2,15,72,85]) {
            panel(x,26,12,48,dark);
            for(let y=28;y<72;y+=12) panel(x+1,y,10,10,'#358af5');
        }
    }
    switch(name) {
        case 'Voyager':
            path('M46 48h10L42 98h-5zM48 49h5L99 83h-6zM32 51h6L2 74v-5Z',white);
            panel(29,43,42,23,gold);
            oval(49,34,36,26,white);
            oval(49,32,31,21,'#adc3de');
            path('M46 33 57 5l-3 29Z',dark);
            oval(57,7,6,6,gold);
            break;
        case 'Hubble':
            ctx.translate(50,50);
            ctx.rotate(.56);
            ctx.translate(-50,-50);
            panels();
            panel(33,15,34,72,'#c8d7ef');
            panel(35,19,7,64,white);
            panel(31,49,38,10,gold);
            oval(50,15,17,10,dark);
            oval(50,15,12,6,'#5dd7ff');
            break;
        case 'Hayabusa2':
            panels();
            panel(30,32,40,37,gold);
            oval(50,31,20,11,white);
            panel(35,47,30,12,dark);
            for(const x of [43,57]) oval(x,53,4,4,'#79e6ff');
            path('M46 69h8l4 20H42Z',white);
            break;
        case 'Kibo':
            path('M50 39V13h32v7H58v19Z',gold);
            panel(18,27,64,48,'#d8e6f0');
            panel(20,31,60,11,white);
            for(const x of [9,79]) panel(x,35,12,32,'#788ec4');
            oval(50,50,11,11,'#ed4353');
            panel(30,66,40,4,'#8196b8');
            break;
        case 'Vogons':
            panel(40,68,20,26,'#7c8c9e');
            panel(12,25,76,50,color);
            panel(21,34,58,10,dark);
            panel(30,40,40,25,white);
            path('M30 40 50 56 70 40v5L50 61 30 45Z','#f76d46');
            path('M74 47V5h23v14H81v28Z','#f55157');
            break;
        case 'Milliways':
            oval(50,76,46,9,white);
            panel(13,61,74,15,gold);
            panel(10,48,80,16,'#8f432a');
            path('M10 48 83 44 67 64 49 51 29 58Z','#ffdd4c');
            panel(9,38,82,12,'#7ada48');
            path('M12 40C14 1 87 1 88 40Z',gold);
            for(const x of [33,50,67]) oval(x,25,3,2,white);
            break;
        default: {
            const ring=name==='Saturn'||name==='Uranus';
            if (ring) {
                ctx.translate(50,50);
                ctx.rotate(name==='Saturn'?-.38:1.27);
                ctx.scale(.72,.72);
                ctx.translate(-50,-50);
            }
            oval(50,50,44,44,color);
            ctx.save();
            ctx.clip();
            if (name==='Mercury'||name==='Moon') {
                for(const [x,y,r] of [[26,31,10],[57,65,16],[75,27,6],[23,77,5],[80,80,8]]) {
                    oval(x,y+2,r,r,'#ffffff88');
                    oval(x,y,r,r,'#43384c55');
                }
            } else if (name==='Earth') {
                path('M0 21 29 9 49 20 36 37 20 40 46 54 27 89 20 60 0 48ZM60 0 95 11 90 70 69 88 58 50 77 40 53 21Z','#7cdd6c');
                oval(28,44,16,3,white);
                oval(77,25,21,3,white);
            } else {
                for(const y of [22,33,46,53,70,76]) oval(50,y,57,y%5+1,y%2?'#85354755':'#ffffff66');
                if (name==='Jupiter') oval(66,63,13,7,'#c45a33');
                if (name==='Mars') {
                    oval(50,9,21,6,white);
                    path('M12 38 33 55 57 47 70 55 52 53 29 64Z','#803c32');
                }
                if (name==='Neptune') oval(30,50,12,6,'#224bbd');
            }
            const shade=ctx.createRadialGradient(30,24,2,50,50,44);
            shade.addColorStop(0,'#ffffff5c');
            shade.addColorStop(.65,'#ffffff00');
            shade.addColorStop(1,'#1c164680');
            oval(50,50,44,44,shade);
            ctx.restore();
            if (ring) {
                ctx.beginPath();
                ctx.ellipse(50,50,63,15,0,-.45,Math.PI+.45);
                ctx.strokeStyle=white;
                ctx.lineWidth=7;
                ctx.stroke();
            }
        }
    }
    return canvas;
}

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
            if (world && stations.indexOf(p)<3) {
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
            const image=images[stations.indexOf(p)];
            if (image instanceof HTMLCanvasElement) {
                ctx.drawImage(image,x-r,y-r,2*r,2*r);
                continue;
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
            if (image.naturalWidth) ctx.drawImage(image,x-r*.77,y-r*.77,r*1.54,r*1.54);
        }
        circle(0,0,10,'#fff9',2);
        circle(0,0,2,'#fff');
    };
}

export function spacePilot(toy,sound) {
    const canvas=toy.querySelector('canvas'),go=toy.querySelector('#pilot-go');
    const buttons=[...toy.querySelectorAll('#destinations button:not(#pilot-go)')];
    const message=toy.querySelector('output');
    const toggle=document.createElement('button');
    toggle.id='star-map';
    toggle.ariaLabel=toggle.title='Places';
    toggle.setAttribute('aria-controls','places');
    toggle.ariaExpanded='false';
    toggle.innerHTML='<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#9083ff"/><ellipse cx="16" cy="16" rx="15" ry="4" transform="rotate(-30 16 16)"/><path d="M6 2v6M3 5h6"/></svg>';
    const places=document.createElement('div');
    places.id='places';
    places.hidden=true;
    const images=stations.map((p,i)=>{
        const button=document.createElement('button');
        const image=buttons[i]?.querySelector('img').cloneNode() || badge(p);
        button.append(image,p.name);
        button.ariaLabel='Dock at '+p.name;
        button.onclick=()=>visit(p);
        places.append(button);
        return image;
    });
    toy.append(toggle,places);
    function map(open) {
        release();
        places.hidden=!open;
        toggle.ariaExpanded=String(open);
        if (open) places.firstChild.focus();
        else toggle.focus({preventScroll:true});
    }
    toggle.onclick=()=>map(places.hidden);
    const draw=cockpit(canvas,images);
    const events=new AbortController();
    const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
    const keys=new Set();
    const ship=craft();
    let frame,last=performance.now(),drag,right=0,up=0;
    function status() {
        go.ariaPressed=String(ship.flying);
        go.textContent=ship.flying?'■ Stop':'▶ Go';
        for(const [i,b] of buttons.entries()) b.ariaPressed=String(stations[i]===(ship.target||ship.docked));
        message.textContent=ship.docked?'★ Docked at '+ship.docked.name+'!':ship.target?ship.target.name:ship.flying?'Drag to steer':'Tap a friend or press Go';
    }
    function visit(p) {
        if (!places.hidden) map(false);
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
    function dismiss(e) {
        if (!places.hidden && e.key==='Escape') {
            e.stopPropagation();
            map(false);
        }
    }
    window.addEventListener('keydown',dismiss,{capture:true,signal:events.signal});
    on(document,'keydown',e=>{
        if (!places.hidden) return;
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
        if (!places.hidden) {
            last=now;
            frame=requestAnimationFrame(fly);
            return;
        }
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
        toggle.remove();
        places.remove();
    };
}
