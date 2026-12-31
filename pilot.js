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

// Share a single decoded sheet per group. Keep a coloured locator while it loads.
function badges(images,signal) {
    for(const [file,start,cell,rows] of [['worlds',3,418,3],['probes',12,512,2]]) {
        const sheet=new Image();
        sheet.addEventListener('load',()=>{
            for(let i=0;i<3*rows;i++) {
                const canvas=images[start+i];
                const row=Math.floor(i/3),col=i%3;
                canvas.width=canvas.height=cell;
                const ctx=canvas.getContext('2d');
                // The rings of Saturn and Uranus share a little horizontal space.
                if (file==='worlds' && row===2 && col<2) {
                    const x=col ? 410 : 0;
                    ctx.beginPath();
                    ctx.moveTo(col?24:0,0);
                    ctx.lineTo(418,0);
                    ctx.lineTo(col?418:392,418);
                    ctx.lineTo(0,418);
                    ctx.clip();
                    ctx.drawImage(sheet,x,836,434,418,0,0,418,418);
                } else {
                    // The Voyager and Hubble cutouts sit left of the regular grid.
                    const edges=file==='probes' && !row ? [0,496,1002,1536] : [0,cell,cell*2,cell*3];
                    const width=edges[col+1]-edges[col];
                    const scale=Math.min(1,cell/width);
                    ctx.drawImage(sheet,edges[col],row*cell,width,cell,
                        (cell-width*scale)/2,(cell-cell*scale)/2,width*scale,cell*scale);
                }
            }
        },{signal});
        sheet.src='toys/'+file+'.webp';
    }
}

function locator({color}) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(32,32,26,0,Math.PI*2);
    ctx.fill();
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
            const [x,y,k]=v;
            const friend=stations.indexOf(p)<3;
            const r=friend ? 7*k : Math.min(10*k,Math.min(w,h)*.46);
            if (p===s.target) {
                for(let z=40;z<distance(s,p)-15;z+=40) {
                    const gate=project(dx*(1-z/distance(s,p)),dy*(1-z/distance(s,p)),dz*(1-z/distance(s,p)));
                    if (gate) circle(gate[0],gate[1],gate[2]*10,'#c4fffb70',2);
                }
            }
            const image=images[stations.indexOf(p)];
            if (image instanceof HTMLCanvasElement) {
                const glow=ctx.createRadialGradient(x,y,r*.54,x,y,r*1.13);
                glow.addColorStop(0,p.color+'70');
                glow.addColorStop(1,p.color+'00');
                circle(x,y,r*1.13,glow);
                ctx.drawImage(image,x-r,y-r,2*r,2*r);
                continue;
            }
            // A sunlit docking collar, segmented solar arrays and inset running lights.
            ctx.save();
            ctx.translate(x,y);
            ctx.scale(r,r);
            const alloy=ctx.createLinearGradient(0,-1,0,1);
            for (const [i,c] of ['#ffffff','#9eb4ed','#445585','#223466','#8fa0cc'].entries())
                alloy.addColorStop(i/4,c);
            ctx.fillStyle=alloy;
            ctx.fillRect(-2,-.09,4,.18);
            for(const side of [-1,1]) {
                ctx.save();
                ctx.scale(side,1);
                ctx.fillStyle=alloy;
                ctx.fillRect(1.16,-.52,1.24,1.04);
                for(let j=0;j<5;j++) for(let k=0;k<4;k++) {
                    ctx.fillStyle=['#4357ba','#283877','#567ce5','#202863'][(j+k)%4];
                    ctx.fillRect(1.2+j*.235,-.48+k*.245,.215,.225);
                }
                ctx.restore();
            }
            circle(0,0,1.12,alloy);
            circle(0,0,.94,'#141a48');
            circle(0,0,.85,p.color,.045);
            for(let j=0;j<20;j++) circle(cos(j*PI/10),sin(j*PI/10),.04,j%2?p.color:'white');
            if (image.naturalWidth) ctx.drawImage(image,-.76,-.76,1.52,1.52);
            ctx.restore();
        }
        if (s.docked) return;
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
        const image=buttons[i]?.querySelector('img').cloneNode() || locator(p);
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
    badges(images,events.signal);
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
