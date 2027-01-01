// ABOUTME: Build a rocket by dragging parts, then steer it and drop its empty engines.
// ABOUTME: Save the design, bubbles and best height, and stop all motion on exit.

import {advance,canDrop,dropStage,extras,landmarks,launch,roomFor,starter,validKit} from './kit.js';
import {height,kitView} from './kit-view.js';

const checkpoint='vogon-rocket-kit-v1';
const titles={engine:'engine',tank:'fuel tank',cabin:'pilot',rocket:'booster',duck:'duck',ball:'beach ball',
    truck:'ice cream truck',bear:'bear',castle:'castle',volcano:'volcano',saucer:'flying saucer'};
const calm=matchMedia('(prefers-reduced-motion: reduce)');

export function rocketKit(toy,sound) {
    toy.innerHTML=`
        <canvas tabindex="0" role="application"></canvas>
        <div id="kit-card" role="status" hidden></div>
        <div id="kit-warning" role="status" hidden>Not saved</div>
        <button id="kit-drop" hidden>Boom!</button>
        <div id="kit-tray" role="group" aria-label="Rocket parts"></div>
        <button id="kit-go">Go!</button>`;
    const get=id=>toy.querySelector('#kit-'+id);
    const canvas=toy.querySelector('canvas'),tray=get('tray'),go=get('go'),drop=get('drop'),card=get('card');
    const stage=kitView(canvas),{view}=stage;
    const events=new AbortController(),keys=new Set();
    const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal});
    let saved,baseline;
    try {
        const text=localStorage.getItem(checkpoint);
        saved=JSON.parse(text);
        if(text===null || validKit(saved)) baseline=text;
    } catch { /* Storage is optional. */ }
    const kit=validKit(saved)?saved:starter();
    const nose={kind:'nose',art:kit.nose};
    const scene={mode:'build',kit,nose,things:[],bits:[],clock:0,slot:null,shake:0};
    let fresh=[],drag,frame,previous,passed,starAt,emptyAt;

    function save() {
        try {
            if(localStorage.getItem(checkpoint)!==baseline) throw Error('Another rocket is on this disk');
            const text=JSON.stringify({...kit,nose:nose.art});
            localStorage.setItem(checkpoint,text);
            baseline=text;
        } catch {
            baseline=undefined;
            get('warning').hidden=false;
        }
    }
    function describe() {
        const list=kit.stack.map(p=>titles[p.kind]+(p.side?' with '+titles[p.side]:''));
        const room=roomFor(kit.best)-kit.stack.length;
        canvas.ariaLabel='Rocket from the bottom: '+(list.join(', ') || 'just a nose')+'. Room for '+room+' more. '+
            'Use the up and down arrows to pick a part, Enter to change it and Delete to remove it.';
    }
    function changed() {
        describe();
        save();
    }
    function refuse() {
        scene.shake=.4;
        sound('drum');
    }

    function insert(part,at) {
        if(kit.stack.length>=roomFor(kit.best)) return refuse();
        kit.stack.splice(at,0,part);
        stage.bounce(part);
        sound('snap');
        changed();
    }
    function strap(name,at) {
        const part=kit.stack[at];
        if(!part) return refuse();
        part.side=name;
        stage.bounce(part);
        sound(name==='duck'?'whistle':'crunch');
        changed();
    }
    // A tap puts a part where it helps: engines below, fuel above them and pilots on top.
    function add(kind) {
        const {stack}=kit;
        if(extras[kind]) return strap(kind,Math.max(0,stack.findIndex(p=>!p.side)));
        insert({kind,art:0},kind==='engine'?0:kind==='tank'?Math.min(1,stack.length):stack.length);
    }
    function restyle(spot) {
        const part=spot==='nose'?nose:kit.stack[spot];
        part.art=(part.art+1)%3;
        stage.bounce(part);
        sound('crunch');
        changed();
    }

    function fillTray() {
        tray.replaceChildren();
        for(const kind of ['engine','tank','cabin',...Object.keys(extras).filter(name=>kit.owned.includes(name))]) {
            const key=document.createElement('button'),picture=document.createElement('span');
            key.dataset.part=kind;
            key.ariaLabel='Add '+titles[kind];
            key.classList.toggle('fresh',fresh.includes(kind));
            const item=extras[kind];
            if(item) {
                picture.style.backgroundImage='url(toys/roll-'+item.sheet+'.webp)';
                picture.style.backgroundPosition=item.slot%4*100/3+'% '+Math.floor(item.slot/4)*100/3+'%';
            }
            key.append(picture);
            key.onpointerdown=e=>{
                if(drag || !e.isPrimary || e.button!==0) return;
                key.setPointerCapture(e.pointerId);
                begin(e,{kind,part:{kind,art:0}});
            };
            key.onclick=e=>{if(!e.detail) add(kind);};
            tray.append(key);
        }
        measure();
    }
    function measure() {
        stage.resize(tray);
        go.style.bottom=view.bottom+14+'px';
        stage.draw(scene);
    }

    function point(e) {
        const r=canvas.getBoundingClientRect();
        return {x:e.clientX-r.left,y:e.clientY-r.top};
    }
    function spotAt({x,y}) {
        const {x:middle,size,spots}=stage.pad(kit.stack);
        if(Math.abs(x-middle)>size*1.05) return null;
        const spot=spots.find(s=>y>=s.top && y<s.bottom);
        if(!spot) return null;
        return {i:spot.i,side:Math.abs(x-middle)>size*.4 && spot.i!=='nose' && !!kit.stack[spot.i].side};
    }
    // Count the parts below the finger. Return null once it leaves the rocket.
    function slotAt({x,y}) {
        const {x:middle,size,spots}=stage.pad(kit.stack);
        if(Math.abs(x-middle)>size*1.1 || y>view.height-view.bottom) return null;
        return spots.filter(s=>s.i!=='nose' && y<(s.top+s.bottom)/2).length;
    }
    function begin(e,details) {
        drag=scene.drag={...details,...point(e),id:e.pointerId,from:point(e),before:structuredClone(kit.stack)};
        scene.picked=undefined;
    }
    function moveDrag(e) {
        Object.assign(drag,point(e));
        if(!drag.moved) {
            if(Math.hypot(drag.x-drag.from.x,drag.y-drag.from.y)<9) return;
            drag.moved=true;
            if(drag.spot) {
                const {i,side}=drag.spot;
                if(i==='nose') return cancelDrag();
                if(side) {
                    drag.kind=kit.stack[i].side;
                    drag.part={kind:drag.kind};
                    delete kit.stack[i].side;
                } else {
                    [drag.part]=kit.stack.splice(i,1);
                    drag.kind=drag.part.kind;
                }
                sound('pop');
            }
        }
        scene.slot=slotAt(drag);
    }
    function endDrag() {
        const {moved,kind,part,spot,x,y}=drag;
        const slot=moved?slotAt(drag):null;
        drag=scene.drag=null;
        if(!moved) return spot?restyleOrCheer(spot):add(kind);
        if(slot!==null) {
            if(!extras[kind]) return insert(part,slot);
            return strap(kind,Math.min(kit.stack.length-1,Math.max(0,spotIndex(y))));
        }
        scene.bits.push({part,x,y,vx:(Math.random()-.5)*200,vy:-180,turn:0,spin:5,size:stage.pad(kit.stack).size});
        changed();
    }
    function spotIndex(y) {
        return stage.pad(kit.stack).spots.filter(s=>s.i!=='nose' && y<s.top).length;
    }
    function restyleOrCheer({i,side}) {
        if(!side) return restyle(i);
        stage.bounce(kit.stack[i]);
        sound(kit.stack[i].side==='duck'?'whistle':'bell');
    }
    function cancelDrag() {
        if(!drag) return;
        kit.stack=drag.before;
        drag=scene.drag=null;
    }

    on(canvas,'pointerdown',e=>{
        if(!e.isPrimary || e.button!==0) return;
        if(scene.mode==='down') return land();
        const at=point(e);
        if(scene.mode==='fly') {
            canvas.setPointerCapture(e.pointerId);
            scene.aim=at.x;
            return;
        }
        const spot=spotAt(at);
        if(drag || !spot) return;
        canvas.setPointerCapture(e.pointerId);
        begin(e,{spot});
    });
    on(toy,'pointermove',e=>{
        if(drag?.id===e.pointerId) moveDrag(e);
        else if(scene.mode==='fly' && canvas.hasPointerCapture(e.pointerId)) scene.aim=point(e).x;
    });
    on(toy,'pointerup',e=>{if(drag?.id===e.pointerId) endDrag();});
    for(const type of ['pointercancel','lostpointercapture']) on(toy,type,e=>{if(drag?.id===e.pointerId) cancelDrag();});
    on(window,'blur',()=>{keys.clear();cancelDrag();});

    on(canvas,'keydown',e=>{
        if(scene.mode!=='build' || e.altKey || e.ctrlKey || e.metaKey) return;
        const order=[...kit.stack.keys(),'nose'],at=order.indexOf(scene.picked);
        if(e.key==='ArrowUp' || e.key==='ArrowDown') {
            const step=e.key==='ArrowUp'?1:-1;
            scene.picked=order[at<0?0:Math.max(0,Math.min(order.length-1,at+step))];
        } else if(at>=0 && (e.key==='Enter' || e.key===' ')) restyle(scene.picked);
        else if(at>=0 && scene.picked!=='nose' && (e.key==='Delete' || e.key==='Backspace')) {
            const part=kit.stack[at];
            if(part.side) delete part.side;
            else kit.stack.splice(at,1);
            scene.picked=undefined;
            sound('pop');
            changed();
        } else return;
        e.preventDefault();
    });
    const turns={arrowleft:-1,a:-1,arrowright:1,d:1};
    on(document,'keydown',e=>{
        if(scene.mode!=='fly' || e.altKey || e.ctrlKey || e.metaKey || e.target.id==='volume') return;
        const key=e.key.toLowerCase();
        if(turns[key]) keys.add(key);
        else if(key===' ' && !e.repeat && e.target.tagName!=='BUTTON') release();
        else return;
        e.preventDefault();
    });
    on(document,'keyup',e=>keys.delete(e.key.toLowerCase()));

    function burst(x,y,count) {
        if(calm.matches) return;
        for(let i=0;i<count;i++) {
            const angle=Math.random()*2*Math.PI,speed=80+Math.random()*260;
            scene.bits.push({color:['#ffdf56','#ff7fb0','#7ff0ff','#a6ff8a'][i%4],x,y,
                vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1});
        }
    }
    function tumble(parts,x,base,size) {
        for(const part of parts) {
            const h=stage.tall[part.kind]*size;
            base-=h;
            scene.bits.push({part,x,y:base+h/2,vx:(Math.random()-.5)*260,vy:-60,turn:0,spin:(Math.random()-.5)*9,size});
        }
    }
    go.onclick=()=>{
        cancelDrag();
        const flight=launch(kit.stack);
        if(!flight.stack.length) return refuse();
        const {x,base,size}=stage.pad(kit.stack);
        tumble(flight.left,x,base,size);
        fresh=[];
        passed=emptyAt=0;
        starAt=.7;
        Object.assign(scene,{mode:'fly',flight,x,aim:x,things:[],since:0,picked:undefined});
        tray.hidden=go.hidden=true;
        canvas.focus({preventScroll:true});
        sound('ignition');
    };
    function release() {
        if(scene.mode!=='fly' || !canDrop(scene.flight)) return;
        const base=view.height*.8,size=stage.flightSize(scene.flight.stack);
        tumble(dropStage(scene.flight),scene.x,base,size);
        burst(scene.x,base,20);
        drop.hidden=true;
        emptyAt=0;
        sound('crunch');
        sound('launch');
    }
    drop.onclick=()=>{
        release();
        canvas.focus({preventScroll:true});
    };
    function bank() {
        const {top}=scene.flight;
        if(top<=kit.best) return false;
        kit.best=Math.round(top);
        save();
        return true;
    }
    function finish(won) {
        const before=roomFor(kit.best),record=bank(),note=document.createElement('small');
        scene.mode='down';
        scene.fall=0;
        keys.clear();
        drop.hidden=true;
        if(won) scene.things=[{place:landmarks.at(-1),x:view.width*.76,y:view.height*.26,size:Math.min(view.width,view.height)*.44}];
        note.textContent=won?'🍔 Lunch at Milliways!':roomFor(kit.best)>before?'★ Room for more parts!':record?'★ Highest yet!':'';
        card.replaceChildren(Math.round(scene.flight.top).toLocaleString('en-US')+' m',note);
        card.hidden=false;
        if(record) burst(view.width/2,view.height*.3,40);
        sound(record?'launch':'bell');
    }
    function land() {
        Object.assign(scene,{mode:'build',things:[],flight:null});
        card.hidden=true;
        tray.hidden=go.hidden=false;
        fillTray();
        describe();
        go.focus({preventScroll:true});
    }

    function collect(thing) {
        thing.gone=true;
        burst(thing.x,thing.y,thing.gift?26:7);
        if(!thing.gift) {
            scene.flight.v+=6;
            return sound('pop');
        }
        kit.owned.push(thing.gift);
        fresh.push(thing.gift);
        sound('bell');
        save();
    }
    function spawn(before) {
        const {flight,things,since}=scene,{width,height:tall}=view,span=Math.min(width,tall);
        if(since>starAt && flight.v>0) {
            starAt=since+.85+Math.random()*.5;
            things.push({star:true,x:width*(.14+Math.random()*.66),y:-30,size:span*.1,pace:1});
        }
        while(flight.h>=landmarks[passed]?.at) {
            things.push({place:landmarks[passed],x:width*(passed%2?.74:.24),y:-tall*.22,size:span*.44,pace:.45});
            passed++;
        }
        for(const [gift,{at}] of Object.entries(extras)) {
            if(kit.owned.includes(gift) || before>=at || flight.h<at) continue;
            things.push({gift,x:width*(.3+Math.random()*.4),y:-50,size:span*.17,pace:.5});
        }
    }
    function fly(dt) {
        const {flight,things}=scene,{width,height:tall}=view,before=flight.h;
        // Hurry the coast once the last engine is out.
        advance(flight,flight.fuel || canDrop(flight)?dt:dt*1.9);
        scene.since+=dt;
        for(const key of keys) scene.aim+=turns[key]*width*.9*dt;
        scene.aim=Math.max(28,Math.min(width-28,scene.aim));
        scene.x+=(scene.aim-scene.x)*(1-Math.exp(-dt*7));
        spawn(before);
        const speed=tall*(.16+.75*flight.v/(Math.abs(flight.v)+260));
        const size=stage.flightSize(flight.stack),half=height(flight.stack)*size/2,middle=tall*.8-half;
        const magnet=flight.stack.some(p=>extras[p.side]?.magnet);
        for(const t of things) {
            // Bring a bubble down in time for even the smallest rocket to catch it.
            t.y+=(t.gift?Math.max(speed*t.pace,tall*.5):speed*t.pace)*dt;
            if(!t.star && !t.gift) continue;
            // Bubbles drift toward the rocket, so a near miss still counts.
            if(Math.abs(middle-t.y)<tall*.4) t.x+=(scene.x-t.x)*Math.min(1,(t.gift?.9:magnet?3.2:0)*dt);
            if(Math.abs(scene.x-t.x)<size*.55+t.size*.5 && Math.abs(middle-t.y)<half+t.size*.3) collect(t);
        }
        scene.things=things.filter(t=>!t.gone && t.y<tall*1.3);
        if(flight.h>=landmarks.at(-1).at) return finish(true);
        if(!flight.fuel && canDrop(flight)) {
            if(!emptyAt) {
                emptyAt=scene.since;
                drop.hidden=false;
                sound('beep');
            }
            if(scene.since-emptyAt>2.2) release();
        }
        if(flight.v<=0) finish(false);
    }
    function run(now) {
        const dt=Math.min(.05,Math.max(0,(now-previous)/1000));
        previous=now;
        scene.clock+=dt;
        scene.shake-=dt;
        // Small steps keep a slow device from skipping past a star.
        for(let left=dt;left>0 && scene.mode==='fly';left-=1/60) fly(Math.min(left,1/60));
        if(scene.mode==='down') {
            scene.fall+=dt;
            if(scene.fall>1.3) for(const t of scene.things) t.y-=view.height*1.4*dt;
            if(scene.fall>3) land();
        }
        for(const b of scene.bits) {
            b.x+=b.vx*dt;
            b.y+=b.vy*dt;
            b.vy+=(b.color?160:620)*dt;
            if(b.color) b.life-=dt*1.2;
            else b.turn+=b.spin*dt;
        }
        scene.bits=scene.bits.filter(b=>b.color?b.life>0:b.y<view.height+200);
        stage.draw(scene);
        frame=requestAnimationFrame(run);
    }
    const resize=new ResizeObserver(measure);
    resize.observe(canvas);
    fillTray();
    describe();
    previous=performance.now();
    frame=requestAnimationFrame(run);
    return ()=>{
        if(scene.mode==='fly') bank();
        cancelAnimationFrame(frame);
        events.abort();
        resize.disconnect();
        toy.replaceChildren();
    };
}
