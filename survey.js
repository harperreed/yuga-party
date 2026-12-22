// ABOUTME: Operate a rotatable ship survey, its instruments and its test stand.
// ABOUTME: Only the flight clock belongs on disk. The camera stays in the terminal.

import { heart, telemetry } from './rockets.js';
import { projector } from './projection.js';
import { sectors } from './fleet.js';

function sky(ctx,w,h,color,now,power,sector) {
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.strokeStyle=ctx.fillStyle=color;
    ctx.globalAlpha=.32;
    const unit=Math.max(1,w/760);
    for (let i=1;i<=125;i++) {
        const speed=1+i%4;
        const x=((i*.618034-now*speed*.000012)%1+1)%1*w;
        const y=(i*.31918%1)*h;
        ctx.fillRect(x,y,(1+power*speed*4)*unit,unit);
        if (i%19===0) {
            ctx.fillRect(x-3*unit,y,7*unit,unit);
            ctx.fillRect(x,y-3*unit,unit,7*unit);
        }
    }
    ctx.globalAlpha=.14;
    ctx.beginPath();
    const step=w/18;
    for(let i=1;i<=17;i++) {
        ctx.moveTo(i*step,0);
        ctx.lineTo(i*step,h);
    }
    for(let y=h/2%step;y<h;y+=step) {
        ctx.moveTo(0,y);
        ctx.lineTo(w,y);
    }
    ctx.stroke();
    ctx.translate(w*.83,h*.78);
    ctx.rotate(-.28);
    const radius=Math.min(w*.085,h*.16);
    ctx.globalAlpha=.26;
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.stroke();
    if (sector%2===0) {
        ctx.beginPath();
        ctx.ellipse(0,0,radius*1.57,radius*.26,0,0,Math.PI*2);
        ctx.stroke();
    }
    ctx.globalAlpha=.15;
    for(let y=-radius+1;y<radius;y+=unit*3) {
        const width=Math.sqrt(radius*radius-y*y);
        ctx.fillRect(-width,y,width*(1.2+Math.cos(y*.32+sector)*.4),unit);
    }
    ctx.restore();
}

function initial() {
    return {yaw:.6, pitch:.48, split:0, zoom:1, wire:false, selected:-1, auto:true};
}
export function survey(sound,modelFor) {
    const lens=projector();
    let camera=initial(), id, display, frame, testUntil=0, jumpUntil=0, apart=false;
    function reset() {
        camera=initial();
        apart=false;
        testUntil=0;
        jumpUntil=0;
    }
    function control(index, cmd) {
        if (id!==index || cmd==='FIT' || cmd==='GO' || cmd==='TEST') reset();
        id=index;
        if (cmd==='WIRE') camera.wire=!camera.wire;
        if (cmd==='SPLIT') apart=!apart;
        if (cmd==='ZOOM') camera.zoom=camera.zoom===1?1.55:1;
        if (cmd==='TEST') testUntil=Date.now()+3000;
        if (cmd==='JUMP') jumpUntil=Date.now()+560;
        if (cmd==='PART') {
            const parts=modelFor(id).modules;
            camera.selected=camera.selected===parts.length-1?-1:camera.selected+1;
            const offset=parts[camera.selected]?.offset;
            if (offset) {
                camera.auto=false;
                camera.yaw=offset[2]<0 ? Math.PI-.65 : offset[0]>0 ? -.65 : .65;
                camera.pitch=offset[1]<0 ? -.45 : .45;
            }
        }
    }
    function stop() {
        cancelAnimationFrame(frame);
        display=null;
    }
    function close() {
        stop();
        reset();
    }
    function attach(canvas,state,motion,full,drive) {
        stop();
        if (!canvas) {
            reset();
            return;
        }
        display=canvas;
        control(state.active);
        let model=modelFor(id);
        const ship=state.ships[id];
        const holder=canvas.parentElement;
        const ctx=canvas.getContext('2d');
        const caption=document.createElement('span');
        const info=document.createElement('span');
        caption.className='caption';
        caption.setAttribute('aria-live','polite');
        info.className='instrument';
        holder.append(caption,info);
        canvas.tabIndex=0;
        const jump = drive && (() => drive.jump.click());
        const color=getComputedStyle(canvas).color;
        const keys=holder.closest('article');
        for (const [cmd,on] of [['SPLIT',apart],['WIRE',camera.wire],['ZOOM',camera.zoom>1]]) {
            const key=keys.querySelector('[data-cmd='+cmd+']');
            if (key) key.ariaPressed=String(on);
        }
        let drag, last=0, lastWidth, lastHeight, lastAuto, lastFitted=null;
        function hold() {
            if (camera.auto && !motion.matches) camera.yaw+=.22*Math.sin(Date.now()/3300);
            camera.auto=false;
        }
        function turn(dx,dy) {
            hold();
            camera.yaw+=dx;
            camera.pitch=Math.max(-1.55,Math.min(1.55,camera.pitch+dy));
            draw();
        }
        function identify(index) {
            camera.selected=index;
            hold();
            sound('beep');
            draw();
        }
        canvas.onpointerdown=e=>{
            if (!e.isPrimary || e.button!==0) return;
            canvas.setPointerCapture(e.pointerId);
            drag={x:e.clientX,y:e.clientY,moved:false};
        };
        canvas.onpointermove=e=>{
            if (!e.isPrimary || !drag) return;
            const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
            if (!drag.moved && Math.hypot(dx,dy)<4) return;
            drag={x:e.clientX,y:e.clientY,moved:true};
            turn(dx*5/canvas.clientWidth,dy*3/canvas.clientHeight);
        };
        canvas.onpointerup=e=>{
            if (!e.isPrimary || !drag) return;
            if (!drag.moved && jump) jump();
            else if (!drag.moved) {
                const rect=canvas.getBoundingClientRect();
                const hit=lens.pick(model,(e.clientX-rect.left)*canvas.width/rect.width,
                    (e.clientY-rect.top)*canvas.height/rect.height);
                identify(camera.selected===hit?-1:hit);
            }
            drag=null;
        };
        canvas.onlostpointercapture=()=>{drag=null;};
        canvas.onkeydown=e=>{
            const delta={ArrowRight:[.18,0],ArrowLeft:[-.18,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]}[e.key];
            if (delta) turn(...delta);
            else if (jump && (e.key==='Enter' || e.key===' ')) jump();
            else if (e.key==='Enter') {
                control(id,'PART');
                draw();
            }
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        function draw() {
            const width=canvas.clientWidth,height=canvas.clientHeight;
            if (!width || !height) return;
            lastWidth=width;
            lastHeight=height;
            const scale=Math.min(2,Math.max(1,devicePixelRatio),1120/width,780/height);
            const w=Math.round(width*scale), h=Math.round(height*scale);
            if (canvas.width!==w || canvas.height!==h) {
                canvas.width=w;
                canvas.height=h;
            }
            const now=Date.now();
            const animated=!motion.matches;
            const time=animated?now:0;
            const flight=ship.task?.kind==='GO';
            const trial=!ship.task && now<testUntil;
            const {power,progress,phase}=telemetry(ship.task,now);
            const pulse=animated && jump ? Math.max(0,(jumpUntil-now)/560) : 0;
            lastAuto=drive?.auto;
            if (lastFitted!==drive?.fitted) {
                lastFitted=drive?.fitted;
                const action = !jump ? 'inspect' : lastFitted===undefined ? 'jump' : 'build or launch';
                canvas.ariaLabel=model.name+'. Drag or use arrow keys to rotate. Tap or press Enter to '+action+'.';
            }
            const thrust=Math.max(lastAuto ? .46 : 0,pulse,trial?Math.min(1,(testUntil-now)/540,(now-testUntil+3000)/425):power);
            const yaw=camera.yaw+(animated && camera.auto ? .22*Math.sin(now/3300) : 0);
            lens.render(ctx,model,{...camera,yaw},model===heart || state.color==='amber',thrust,time);
            sky(ctx,w,h,color,time,flight?thrust:pulse,ship.at);
            const empty=!model.modules.length;
            const label=empty ? 'EMPTY BAY' : model.modules[camera.selected]?.label || model.name;
            if (caption.textContent!==label) caption.textContent=label;
            let readout='DRAG / TAP';
            if (empty) readout='FIT HULL TO BEGIN';
            else if (trial) readout='TEST FIRE  '+Math.ceil((testUntil-now)/1000)+' S';
            else if (flight) readout=phase+' / '+sectors[ship.task.to].name+'  '+Math.floor(progress*100)+'%';
            else if (ship.task) readout='BUILD  '+Math.floor(progress*100)+'%';
            else if (!camera.auto) readout='AZ '+((Math.round(yaw*180/Math.PI)%360+360)%360)+' / EL '+Math.round(camera.pitch*180/Math.PI);
            if (info.textContent!==readout) info.textContent=readout;
            if (full) {
                const meter=keys.querySelector('.thrust');
                const value=Math.round(thrust*100);
                const text='THRUST '+value+'%';
                if (meter.textContent!==text) {
                    meter.textContent=text;
                    meter.style.setProperty('--power',value+'%');
                }
            }
        }
        function repaint(t) {
            if (display!==canvas) return;
            frame=requestAnimationFrame(repaint);
            const moving=ship.task || testUntil || Date.now()<jumpUntil || camera.split!==Number(apart);
            if (t-last<(moving ? 32 : 65)) return;
            if (testUntil && Date.now()>=testUntil) testUntil=0;
            const dt=Math.min(100,t-last);
            last=t;
            const end=Number(apart);
            camera.split=motion.matches?end:camera.split+(end-camera.split)*Math.min(1,dt/105);
            if (Math.abs(end-camera.split)<.005) camera.split=end;
            const nextModel=modelFor(id);
            const changed=nextModel!==model;
            model=nextModel;
            if (changed || !motion.matches || moving || drive?.auto!==lastAuto || drive?.fitted!==lastFitted ||
                canvas.clientWidth!==lastWidth || canvas.clientHeight!==lastHeight) draw();
        }
        draw();
        frame=requestAnimationFrame(repaint);
    }
    return {attach,control,close};
}
