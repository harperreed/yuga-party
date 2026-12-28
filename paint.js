// ABOUTME: Paint on a sheet that stays on the computer across visits to other toys.
// ABOUTME: Keep a bounded undo stack and export the current drawing as a local PNG.

export function fill(pixels,width,start,color) {
    const original=pixels[start];
    if (original===color) return;
    // Mark each pixel on entry so even an empty sheet needs at most one slot per pixel.
    const stack=new Uint32Array(pixels.length);
    let count=0;
    function visit(i) {
        if (pixels[i]!==original) return;
        pixels[i]=color;
        stack[count++]=i;
    }
    visit(start);
    while (count) {
        const i=stack[--count];
        if (i%width) visit(i-1);
        if ((i+1)%width) visit(i+1);
        visit(i-width);
        visit(i+width);
    }
}

const colors={
    Ink:'#242048',Red:'#ff3652',Orange:'#ff8c19',Yellow:'#ffcf1d',Lime:'#87d922',Green:'#15b795',
    Sky:'#29b6ff',Blue:'#2563ef',Purple:'#953be2',Pink:'#ff65b0',Brown:'#8c4d35',White:'#ffffff'
};
const tools={
    brush:['Brush','M9 15 19 3q3-2 2 2L12 18M9 15C3 14 6 20 2 21Q12 23 12 18Z'],
    fill:['Fill','M4 4l8 8M3 13l9-9 8 8-9 9zM5 14h12M21 16q-4 6 0 6t0-6'],
    erase:['Eraser','M3 15 15 3l7 7-11 11H9ZM7 11l7 7M10 21h12'],
    undo:['Undo','M9 4 3 10l6 6M4 10h11a6 6 0 0 1 0 12'],
    clear:['Clear','M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4 0v-7'],
    save:['Save PNG','M12 3v12m-6-6 6 6 6-6M4 16v5h16v-5']
};

let leave;
export function paint(toy) {
    // The sheet owns its handlers for the lifetime of this page.
    if (leave) return leave;
    toy.innerHTML=`
        <div id="paper"><canvas aria-label="Drag to paint"></canvas></div>
        <div id="paint-colors" role="group" aria-label="Colors"></div>
        <div id="paint-tools" role="group" aria-label="Tools">
            <input type="range" min="2" max="60" value="15" aria-label="Brush size">
        </div>`;
    const get=q=>toy.querySelector(q);
    const canvas=get('canvas'), paper=get('#paper'), size=get('input');
    let ink=colors.Ink,tool='brush',pointer,last;
    const history=[];

    function select(key,value) {
        for (const b of toy.querySelectorAll('[data-'+key+']')) {
            if (key==='color' || ['brush','fill','erase'].includes(b.dataset.tool)) {
                b.ariaPressed=String(b.dataset[key]===value);
            }
        }
    }
    for (const [name,color] of Object.entries(colors)) {
        const button=document.createElement('button');
        button.ariaLabel=button.title=name;
        button.dataset.color=color;
        button.style.backgroundColor=color;
        button.onclick=()=>{
            select('color',ink=color);
            if (tool==='erase') select('tool',tool='brush');
        };
        get('#paint-colors').append(button);
    }
    for (const [key,[name,path]] of Object.entries(tools)) {
        const button=document.createElement('button');
        button.ariaLabel=button.title=name;
        button.dataset.tool=key;
        button.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
        button.onclick=()=>action(key);
        size.before(button);
    }
    select('color',ink);
    select('tool',tool);
    const undo=get('[data-tool=undo]');
    undo.disabled=true;
    const scale=1024/Math.max(paper.clientWidth,paper.clientHeight);
    const w=canvas.width=Math.max(1,Math.round(paper.clientWidth*scale));
    const h=canvas.height=Math.max(1,Math.round(paper.clientHeight*scale));
    canvas.style.setProperty('--ratio',w/h);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.lineCap='round';
    function clear() {
        ctx.fillStyle=colors.White;
        ctx.fillRect(0,0,w,h);
    }
    clear();

    function snapshot() {
        if (history.length===8) history.shift();
        history.push(ctx.getImageData(0,0,w,h));
        undo.disabled=false;
    }
    function action(key) {
        leave();
        if (key==='undo') {
            ctx.putImageData(history.pop(),0,0);
            undo.disabled=!history.length;
        } else if (key==='clear') {
            snapshot();
            clear();
        } else if (key==='save') {
            const a=document.createElement('a');
            a.download='vogon-paint.png';
            a.href=canvas.toDataURL();
            a.click();
        } else select('tool',tool=key);
    }
    function draw(event) {
        if (pointer!==event.pointerId) return;
        const r=canvas.getBoundingClientRect();
        const x=(event.clientX-r.left)*w/r.width,y=(event.clientY-r.top)*h/r.height;
        if (tool==='fill') {
            const image=ctx.getImageData(0,0,w,h);
            const rgb=ink.slice(1).match(/../g).map(v=>parseInt(v,16));
            const color=new Uint32Array(new Uint8Array([...rgb,255]).buffer)[0];
            fill(new Uint32Array(image.data.buffer),w,Math.floor(y)*w+Math.floor(x),color);
            ctx.putImageData(image,0,0);
            leave();
            return;
        }
        ctx.strokeStyle=ctx.fillStyle=tool==='erase' ? colors.White : ink;
        ctx.lineWidth=size.value*w/r.width;
        ctx.beginPath();
        if (last) {
            ctx.moveTo(...last);
            ctx.lineTo(x,y);
            ctx.stroke();
        } else {
            ctx.arc(x,y,ctx.lineWidth/2,0,2*Math.PI);
            ctx.fill();
        }
        last=[x,y];
    }
    canvas.onpointerdown=event=>{
        if (!event.isPrimary || event.button!==0) return;
        if (tool!=='fill') canvas.setPointerCapture(event.pointerId);
        pointer=event.pointerId;
        snapshot();
        draw(event);
    };
    canvas.onpointermove=draw;
    leave=()=>{
        if (pointer!=null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
        pointer=last=null;
    };
    canvas.onlostpointercapture=leave;
    return leave;
}
