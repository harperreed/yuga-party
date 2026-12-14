// ABOUTME: Boot DOSBox on a private virtual drive in a dedicated browser worker.
// ABOUTME: Feed its VGA frames and keyboard directly. Send only requested text to Fleet OS.

const get = id => document.getElementById(id);
const screen = document.querySelector('canvas');
const ctx = screen.getContext('2d',{alpha:false});
const status = document.querySelector('output');
const adapter = window.frameElement;
const config = `[dosbox]
machine=svga_s3
memsize=4
[cpu]
core=normal
cputype=386
cycles=fixed 7500
[mixer]
nosound=true
[ipx]
ipx=false
[autoexec]
@echo off
mount c .
c:
config -securemode
rocket /i
echo on`;
let pc, image, busy=false;
document.body.classList.toggle('amber',!!adapter?.amber);
get('back').onclick = () => adapter?.dispatchEvent(new Event('eject'));
adapter?.addEventListener('escape',()=>{
    screen.focus();
    tap('Escape');
});

function draw(rgb,rgba) {
    const w=pc.width(), h=pc.height();
    if (!image || image.width!==w || image.height!==h) {
        screen.width=w;
        screen.height=h;
        image=ctx.createImageData(w,h);
        image.data.fill(255);
        const flying=h===200;
        if (flying && !get('keys').hidden) get('type').click();
        document.body.dataset.mode=flying?'flight':'dos';
        document.querySelector('[data-key=Space]').textContent=flying?'BOOST':'SPACE';
        document.querySelector('[data-key=Escape]').textContent=flying?'LAND':'ESC';
        status.textContent=flying?'CATCH STARS / ESC TO LAND':'PC READY';
        get('boot').hidden=true;
    }
    if (rgba) image.data.set(rgba);
    else for (let i=0,j=0;i<rgb.length;i+=3,j+=4) {
        image.data[j]=rgb[i];
        image.data[j+1]=rgb[i+1];
        image.data[j+2]=rgb[i+2];
    }
    ctx.putImageData(image,0,0);
}

async function boot() {
    const response=await fetch('rocket.com');
    if (!response.ok) throw Error('Program missing');
    const disk=[config,{path:'ROCKET.COM',contents:new Uint8Array(await response.arrayBuffer())}];
    const encoder=new TextEncoder();
    for (const [path,text] of Object.entries({...adapter?.disk,'SHIPS.BAT':'@type SHIPS.DAT'})) {
        disk.push({path,contents:encoder.encode(text.replaceAll('\n','\r\n')+'\r\n')});
    }
    window.emulators.pathPrefix='vendor/';
    pc=await window.emulators.dosboxWorker(disk);
    pc.events().onFrame(draw);
    // In emulators 8.5.3, guest EXIT sets exited but only a host exit() fires onExit.
    const watch=setInterval(()=>{
        if (!pc.exited) return;
        clearInterval(watch);
        get('back').click();
    },150);
    screen.focus();
}

const codes={Enter:257,Escape:256,Backspace:259,Tab:258,ArrowRight:262,ArrowLeft:263,
    ArrowDown:264,ArrowUp:265,Delete:261,Space:32,ShiftLeft:340,ShiftRight:344,ControlLeft:341,
    ControlRight:345,Home:268,End:269,PageUp:266,PageDown:267,Insert:260};
const plain="1234567890-=[]\\;',./`";
const shifted='!@#$%^&*()_+{}|:"<>?~';
function tap(key) {
    if (!pc) return;
    const index=shifted.indexOf(key);
    // simulateKeyPress dates releases 16 ms ahead, which can reverse rapid taps in the guest queue.
    const code=index!==-1 ? plain.charCodeAt(index) : codes[key] ?? key.toUpperCase().charCodeAt(0);
    if (index!==-1) pc.sendKeyEvent(340,true);
    pc.sendKeyEvent(code,true);
    pc.sendKeyEvent(code,false);
    if (index!==-1) pc.sendKeyEvent(340,false);
}
async function command(line) {
    if (!pc || busy) return;
    busy=true;
    for (const key of [...line,'Enter']) {
        tap(key);
        await new Promise(resolve=>setTimeout(resolve,42));
    }
    busy=false;
}
const held=new Set();
function keyboard(event) {
    if (!pc || event.metaKey || event.altKey || event.isComposing) return;
    if (event.key==='Tab' || (event.target.matches('button') && ['Enter',' '].includes(event.key))) return;
    const index=shifted.indexOf(event.key);
    let code=codes[event.code];
    if (/^F([1-9]|1[012])$/.test(event.key)) code=289+Number(event.key.slice(1));
    if (!code && event.key.length===1) code=(index<0?event.key:plain[index]).toUpperCase().charCodeAt(0);
    if (!code) return;
    event.preventDefault();
    if (event.repeat) return;
    const down=event.type==='keydown';
    if (down) held.add(code);
    else held.delete(code);
    pc.sendKeyEvent(code,down);
}
window.addEventListener('keydown',keyboard);
window.addEventListener('keyup',keyboard);
window.addEventListener('blur',()=>{
    for (const code of held) pc.sendKeyEvent(code,false);
    held.clear();
});
for (const key of [...'1234567890QWERTYUIOPASDFGHJKLZXCVBNM./\\:><=-','Backspace','Space','Enter']) {
    const button=document.createElement('button');
    button.dataset.key=key;
    button.textContent=({Backspace:'DEL',Space:'SP',Enter:'RET'})[key] ?? key;
    if (key==='Enter') button.className='wide';
    get('keys').append(button);
}
get('type').onclick=()=>{
    const show=get('keys').hidden;
    get('keys').hidden=!show;
    document.querySelector('aside').hidden=show;
    get('type').ariaExpanded=String(show);
    get('type').textContent=show?'PAD':'KEYS';
};
document.addEventListener('click',event=>{
    const {key,run}=event.target.dataset;
    if (run) command(run);
    if (key) tap(key);
    if (run || key) screen.focus();
});
async function send(button,flight) {
    if (!pc || !adapter?.postLetter) return;
    button.disabled=true;
    try {
        const root=await pc.fsTree();
        const name=flight?'FLIGHT.LOG':'POST.TXT';
        const post=root.nodes.find(file=>file.name.toUpperCase()===name);
        if (!post?.size) status.textContent=flight?'FLY ROCKET FIRST':'POST EMPTY';
        else if (post.size>4096) status.textContent='POST TOO BIG / 4K MAX';
        else status.textContent=adapter.postLetter(new TextDecoder().decode(await pc.fsReadFile(post.name)),flight);
    } catch {
        status.textContent='DISK READ ERROR';
    } finally {
        button.disabled=false;
        screen.focus();
    }
}
get('send').onclick=event=>send(event.currentTarget,false);
get('log').onclick=event=>send(event.currentTarget,true);
boot().catch(()=>{
    get('boot').textContent='DISK ERROR / REOPEN DOS';
    status.textContent='BOOT FAILED';
});
