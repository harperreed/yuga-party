// ABOUTME: Simulate grains, flowing liquids and their reactions in Sand Lab.
// ABOUTME: Draw the tank at pixel scale and share the brush between touch, mouse and keyboard.

export const materials={erase:0,sand:1,water:2,rock:3,plant:4,lava:5,steam:6,oil:7,fire:8,ember:9};
const {erase,sand,water,rock,plant,lava,steam,oil,fire,ember}=materials;

export function screenAngle(screenDegrees,windowDegrees) {
    // Safari can reverse the landscape angle while window.orientation stays correct (WebKit 254863).
    if ((screenDegrees===90 || screenDegrees===270) && Math.abs(windowDegrees)===90) return windowDegrees;
    return screenDegrees ?? windowDegrees ?? 0;
}

// Project gravity onto the screen's horizontal axis. Ignore a slight wobble.
export function gravity(beta,gamma,angle) {
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return 0;
    const rad=Math.PI/180;
    const x=Math.sin(gamma*rad)*Math.cos(beta*rad);
    const across=x*Math.cos(angle*rad)+Math.sin(beta*rad)*Math.sin(angle*rad);
    return Math.abs(across)<.07 ? 0 : Math.max(-.7,Math.min(.7,across*1.5));
}

export function sandbox(width,height) {
    const cells=new Uint8Array(width*height);
    const moved=new Uint8Array(cells.length);
    let tick=0;

    function stroke(type,radius,from,to=from) {
        const dx=to[0]-from[0],dy=to[1]-from[1];
        const steps=Math.max(1,Math.abs(dx),Math.abs(dy));
        for (let n=from===to ? 1 : 0;n<=steps;n++) {
            const cx=from[0]+Math.round(dx*n/steps),cy=from[1]+Math.round(dy*n/steps);
            for (let y=Math.max(0,cy-radius);y<=Math.min(height-1,cy+radius);y++) {
                for (let x=Math.max(0,cx-radius);x<=Math.min(width-1,cx+radius);x++) {
                    if ((x-cx)**2+(y-cy)**2>radius**2) continue;
                    const i=y*width+x;
                    if (!cells[i] || type===erase || type===rock || type===plant) cells[i]=type;
                }
            }
        }
    }

    function move(i,to) {
        const other=cells[to];
        const sinks=cells[i]===sand && other===water || (cells[i]===water || cells[i]===sand) && other===oil;
        if (other && other!==steam && !sinks) return false;
        cells[to]=cells[i];
        cells[i]=other;
        moved[to]=1;
        return true;
    }

    function step(tilt=0) {
        tick++;
        moved.fill(0);
        // Work up from the floor. Alternate the scan so neither side gets a head start.
        const dir=tick%2 ? 1 : -1;
        for (let y=height-1;y>=0;y--) {
            for (let x=dir===1 ? 0 : width-1;x>=0 && x<width;x+=dir) {
                const i=y*width+x,type=cells[i];
                if (!type || type===rock || moved[i]) continue;
                const lean=tilt && Math.random()<Math.abs(tilt);
                const side=lean ? Math.sign(tilt) : Math.random()<.5 ? -1 : 1;
                const inside=x+side>=0 && x+side<width;
                if (type===steam) {
                    if (!y || Math.random()<.025) cells[i]=0;
                    else if (!cells[i-width]) move(i,i-width);
                    continue;
                }
                if (type===ember) {
                    if (tick%10===0) cells[i]=erase;
                    continue;
                }
                if (type===plant || type===lava || type===fire) {
                    if (type===plant && tick%12) continue;
                    if (type===fire && tick%10) continue;
                    const nearby=[i-width,i+width,x ? i-1 : -1,x<width-1 ? i+1 : -1];
                    const wet=nearby.find(j=>cells[j]===water);
                    if (wet!==undefined) {
                        if (type===lava) cells[i]=rock;
                        if (type===fire) cells[i]=erase;
                        cells[wet]=type===plant ? plant : steam;
                        moved[wet]=1;
                        continue;
                    }
                    if (type===plant) continue;
                    for (const j of nearby) {
                        if (cells[j]!==plant && cells[j]!==oil) continue;
                        cells[j]=fire;
                        moved[j]=1;
                    }
                    if (type===fire) cells[i]=ember;
                    if (type===fire || tick%4) continue;
                }
                if (y<height-1) {
                    const below=i+width;
                    if (lean && inside && !cells[i+side] && move(i,below+side)) continue;
                    if (move(i,below)) continue;
                    if (inside && move(i,below+side)) continue;
                    if (x-side>=0 && x-side<width && move(i,below-side)) continue;
                }
                // On a level pool, let pressure carry surface water over its neighbours.
                if (lean && (type===water || type===oil) && y && tick%4===0 && !cells[i-width]) {
                    let end=x;
                    while (Math.abs(end-x)<8 && end+side>=0 && end+side<width &&
                        cells[y*width+end+side]===type && !cells[(y-1)*width+end+side]) end+=side;
                    if (Math.abs(end-x)>=3 && move(i,(y-1)*width+end)) continue;
                }
                if (lean && inside && !cells[i+side] && (type!==sand || tick%5===0)) {
                    move(i,i+side);
                } else if (type!==sand && !lean) {
                    if (inside && move(i,i+side)) continue;
                    if (x-side>=0 && x-side<width) move(i,i-side);
                }
            }
        }
    }

    return {cells,stroke,step};
}

// The island uses the same grains as the brush. Everything can be dug away.
function island(board,w,h) {
    const {cells,stroke}=board;
    const unit=Math.min(w,h);
    // Keep the slope below one grain per column even on tall screens.
    const slope=Math.min(.95,.78*w/h);
    for (let x=0;x<w;x++) {
        const coast=Math.min(.94, .69+Math.abs(x/w-.23)*slope, .76+Math.abs(x/w-.91)*slope);
        for (let y=Math.floor(h*.81);y<h;y++) cells[y*w+x]=water;
        for (let y=Math.floor(h*coast);y<h;y++) {
            cells[y*w+x]=y>h*coast+unit*(.09+.025*Math.sin(x*.18)) ? rock : sand;
        }
    }
    const top=[Math.floor(w*.23),Math.floor(h*.69)];
    function branch(x,y) {
        return [top[0]+Math.round(x*unit),top[1]+Math.round(y*unit)];
    }
    const crown=branch(-.04,-.19);
    stroke(rock,Math.max(1,Math.round(unit*.014)),top,crown);
    for (const sign of [-1,1]) {
        for (const lift of [0,.08]) {
            const elbow=branch(sign*.04-.04,-.2-lift);
            stroke(plant,Math.ceil(unit*.014),crown,elbow);
            stroke(plant,Math.ceil(unit*.012),elbow,branch(sign*.1-.04,-.15-lift));
        }
    }
    for (let i=0;i<unit*.9;i++) {
        const x=Math.floor(w*.68+unit*(Math.random()-.5)*.15);
        const y=Math.floor(h*(.08+Math.random()*.52));
        stroke(sand,1,[x,y]);
    }
}

const colors=[
    [],[0xffc045,0xffd86a,0xf7a836,0xffe38d],[0x2296ff,0x2589ed,0x1384f0,0x178bf6],
    [0x716397,0x8978b2,0x60507e,0x77679f],[0x32935e,0x55c353,0x87dc54,0x64b449],
    [0xff6628,0xff3f21,0xff941c,0xffd333],[0xd8faff,0x9ee7ff,0xe3eeff,0xa5d7f9],
    [0x733d96,0xa055aa,0x824696,0x5b317f],[0xffec73,0xfffcde,0xffb613,0xffda55],
    [0xe93617,0xfd5916,0xc42732,0xfe8721]
];

function renderer(canvas,cells) {
    const ctx=canvas.getContext('2d');
    const w=canvas.width;
    const image=ctx.createImageData(w,canvas.height);
    const pixels=new Uint32Array(image.data.buffer);
    const grain=Uint8Array.from(cells,()=>Math.floor(Math.random()*4));
    const palette=colors.map(row=>row.map(rgb=>{
        const bytes=new Uint8ClampedArray([rgb>>16,rgb>>8&255,rgb&255,255]);
        return new Uint32Array(bytes.buffer)[0];
    }));
    return ()=>{
        for (let i=0;i<cells.length;i++) {
            const type=cells[i];
            if (!type) pixels[i]=0;
            else if (type===water && cells[i-w]!==water) pixels[i]=palette[steam][1];
            else pixels[i]=palette[type][grain[i]];
        }
        ctx.putImageData(image,0,0);
    };
}

export function sandLab(toy) {
    const get=q=>toy.querySelector(q);
    const canvas=get('canvas'), cursor=get('#sand-cursor');
    const pause=get('#sand-pause'), clear=get('#sand-clear'), size=get('#sand-size');
    const tilt=get('#sand-tilt'),tip=get('#sand-tip');
    const tools=toy.querySelectorAll('[data-material]');
    const events=new AbortController();
    const options={signal:events.signal};
    const angle=()=>screenAngle(screen.orientation?.angle,window.orientation);
    let w,h,board,render,point,rotation=angle(),pristine=true;
    let frame,backup,pointer,paused=false,material=sand;
    let sensor,notice,beta=0,gamma=0,keys=0;
    let last=performance.now(),elapsed=0;

    function resize() {
        const width=canvas.clientWidth,height=canvas.clientHeight;
        if (!width || !height) return;
        release();
        if (pristine) {
            const pixel=Math.max(3,width/320,height/220);
            w=Math.round(width/pixel);
            h=Math.round(height/pixel);
            board=sandbox(w,h);
            island(board,w,h);
        } else if ((width>height)!==(w>h)) {
            // Turn each grain and the undo snapshot together without resampling either.
            const turn=(angle()-rotation+360)%360;
            const clockwise=turn===90 || (turn!==270 && w<h);
            function rotate(cells) {
                const result=new Uint8Array(cells.length);
                for (let i=0;i<cells.length;i++) {
                    const j=(i%w)*h+h-1-Math.floor(i/w);
                    result[clockwise ? j : cells.length-1-j]=cells[i];
                }
                return result;
            }
            const cells=rotate(board.cells);
            if (backup) backup=rotate(backup);
            [w,h]=[h,w];
            board=sandbox(w,h);
            board.cells.set(cells);
        } else return;
        rotation=angle();
        canvas.width=w;
        canvas.height=h;
        point=[Math.floor(w/2),Math.floor(h/3)];
        render=renderer(canvas,board.cells);
        render();
    }

    function message(text) {
        clearTimeout(notice);
        tip.textContent=text;
        tip.hidden=false;
        notice=setTimeout(()=>{tip.hidden=true},2500);
    }

    function stopTilt() {
        sensor?.abort();
        sensor=null;
        beta=gamma=keys=0;
        tilt.ariaPressed='false';
    }

    async function toggleTilt() {
        if (sensor) {
            stopTilt();
            message('Tilt off');
            return;
        }
        pristine=false;
        sensor=new AbortController();
        const {signal}=sensor;
        tilt.ariaPressed='true';
        const orientation=window.DeviceOrientationEvent;
        if (!orientation || !navigator.maxTouchPoints) return message('Hold A or D');
        try {
            if (orientation.requestPermission && await orientation.requestPermission()!=='granted') {
                if (!signal.aborted) message('Motion off · use A / D');
                return;
            }
        } catch {
            if (!signal.aborted) message('Motion off · use A / D');
            return;
        }
        if (signal.aborted) return;
        message('Tip left or right');
        window.addEventListener('deviceorientation',event=>{
            beta=event.beta;
            gamma=event.gamma;
        },{signal});
    }

    function select(button) {
        material=materials[button.dataset.material];
        for (const tool of tools) tool.ariaPressed=String(tool===button);
    }

    function aim(x,y) {
        point=[Math.min(w-1,Math.max(0,x)),Math.min(h-1,Math.max(0,y))];
        cursor.style.left=(point[0]+.5)/w*100+'%';
        cursor.style.top=(point[1]+.5)/h*100+'%';
        cursor.style.width=(2*size.value+1)/w*100+'%';
        cursor.style.height=(2*size.value+1)/h*100+'%';
        cursor.hidden=false;
    }

    function draw(from=point) {
        pristine=false;
        if (!tip.hidden) tip.hidden=true;
        if (backup) {
            backup=null;
            clear.textContent='Clear';
        }
        board.stroke(material,Number(size.value),from,point);
    }

    function move(event) {
        if (!event.isPrimary) return;
        const r=canvas.getBoundingClientRect(),previous=point;
        aim(Math.floor((event.clientX-r.left)*w/r.width),Math.floor((event.clientY-r.top)*h/r.height));
        if (event.pointerId===pointer) {
            draw(previous);
            if (paused) render();
        }
    }

    function release() {
        pointer=null;
        cursor.hidden=true;
    }

    canvas.addEventListener('pointerdown',event=>{
        if (!event.isPrimary || event.button!==0) return;
        canvas.setPointerCapture(event.pointerId);
        move(event);
        pointer=event.pointerId;
        draw();
        render();
    },options);
    canvas.addEventListener('pointermove',move,options);
    canvas.addEventListener('lostpointercapture',release,options);
    canvas.addEventListener('pointerleave',()=>{if (pointer==null) release()},options);
    canvas.addEventListener('focus',()=>aim(...point),options);
    canvas.addEventListener('blur',release,options);
    function interrupt() {
        release();
        beta=gamma=keys=0;
    }
    window.addEventListener('blur',interrupt,options);
    window.addEventListener('resize',resize,options);
    document.addEventListener('visibilitychange',interrupt,options);
    document.addEventListener('keydown',event=>{
        if (event.metaKey || event.altKey || event.ctrlKey) return;
        if (sensor && /^[ad]$/i.test(event.key)) {
            keys=event.key.toLowerCase()==='a' ? -.65 : .65;
            return;
        }
        if (document.activeElement!==canvas) return;
        const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
        if (delta) aim(point[0]+delta[0],point[1]+delta[1]);
        else if (event.key===' ') {
            draw();
            render();
        } else return;
        event.preventDefault();
    },options);
    document.addEventListener('keyup',event=>{
        if (/^[ad]$/i.test(event.key)) keys=0;
    },options);

    for (const button of tools) button.addEventListener('click',()=>select(button),options);
    tilt.addEventListener('click',toggleTilt,options);
    pause.addEventListener('click',()=>{
        pristine=false;
        paused=!paused;
        pause.ariaPressed=String(paused);
        pause.textContent=paused ? 'Play' : 'Pause';
    },options);
    clear.addEventListener('click',()=>{
        pristine=false;
        release();
        if (backup) {
            board.cells.set(backup);
            backup=null;
        } else {
            backup=board.cells.slice();
            board.cells.fill(0);
        }
        clear.textContent=backup ? 'Undo' : 'Clear';
        render();
    },options);

    function animate(now) {
        elapsed+=Math.min(60,now-last);
        last=now;
        // The screen can rotate without another sensor reading.
        const force=keys || (sensor ? gravity(beta,gamma,angle()) : 0);
        while (elapsed>=10) {
            if (!paused) {
                if (pointer!=null) draw();
                board.step(force);
            }
            elapsed-=10;
        }
        if (!paused) render();
        frame=requestAnimationFrame(animate);
    }

    pause.ariaPressed='false';
    pause.textContent='Pause';
    clear.textContent='Clear';
    tip.textContent='Drag to pour';
    tip.hidden=false;
    select(get('[data-material=sand]'));
    resize();
    frame=requestAnimationFrame(animate);
    return ()=>{
        release();
        stopTilt();
        clearTimeout(notice);
        events.abort();
        cancelAnimationFrame(frame);
    };
}
