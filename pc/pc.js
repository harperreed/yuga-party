// ABOUTME: Boot DOSBox on a private virtual drive in a dedicated browser worker.
// ABOUTME: Feed its VGA frames and keyboard directly. Send only requested text to Fleet OS.

import {connectCabinet,supplied} from './cabinet.js';
import {configuration,settings} from './drives.js';
import {controls,speaker} from './peripherals.js';

const get = id => document.getElementById(id);
const screen = document.querySelector('canvas');
const ctx = screen.getContext('2d',{alpha:false});
const status = document.querySelector('output');
const adapter = window.frameElement;
let pc, disk, image, busy=false;
const cabinet=get('cabinet');
const audio=speaker(adapter);
const pad=controls(screen,()=>pc,()=>disk?.stick);
document.body.classList.toggle('amber',!!adapter?.amber);
get('back').onclick = () => adapter?.dispatchEvent(new Event('eject'));
adapter?.addEventListener('escape',()=>{
    if (cabinet.open) return get('close').click();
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
        const flying=h===200 && ['fleet','rocket'].includes(disk.id);
        if (flying && !get('keys').hidden) get('type').click();
        document.body.dataset.mode=flying?'flight':'dos';
        document.querySelector('[data-key=Space]').textContent=flying?'BOOST':'SPACE';
        document.querySelector('[data-key=Escape]').textContent=flying?'LAND':'ESC';
        status.textContent=flying?'CATCH STARS / ESC TO LAND':disk.tip || 'PC READY';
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

async function boot(next,activeRequest=()=>true) {
    const config=configuration(next);
    const files=[...next.files];
    if (next.stick) {
        if (files.some(f=>f.path==='VCFSTK.COM')) throw Error('VCFSTK.COM IS RESERVED');
        const response=await fetch('stick.com');
        if (!response.ok) throw Error('STICK DRIVER MISSING');
        files.push({path:'VCFSTK.COM',contents:new Uint8Array(await response.arrayBuffer())});
    }
    if (!activeRequest()) return;
    pad.release();
    const previous=pc;
    pc=null;
    image=null;
    document.body.dataset.mode='boot';
    get('boot').hidden=false;
    get('boot').textContent='READING DISK ...';
    get('disks').disabled=true;
    cabinet.close();
    if (previous) {
        previous.resume();
        await previous.exit();
    }
    disk=next;
    get('label').textContent=disk.title;
    get('model').textContent=settings(disk.profile).cpu==='386'?'VCF / 386':'VCF / 486';
    const guest=!['fleet','rocket'].includes(disk.id);
    get('mail').hidden=['basic','eliza','defender','snake'].includes(disk.id);
    get('pad').hidden=!guest;
    for (const id of ['rocket','flight','commands']) get(id).hidden=guest;
    if (!get('keys').hidden) get('type').click();
    get('running').textContent='DOS';
    window.emulators.pathPrefix='vendor/';
    pc=await window.emulators.dosboxWorker([config,...files]);
    get('disks').disabled=false;
    const active=pc;
    pc.events().onFrame((rgb,rgba)=>{
        if (pc===active) draw(rgb,rgba);
    });
    pc.events().onSoundPush(samples=>{
        if (pc===active && !cabinet.open) audio.play(samples,pc.soundFrequency());
    });
    // In emulators 8.5.3, guest EXIT sets exited but only a host exit() fires onExit.
    const watch=setInterval(async()=>{
        if (pc!==active) return clearInterval(watch);
        if (pc.exited) {
            clearInterval(watch);
            return get('back').click();
        }
        if (cabinet.open) return;
        const name=(await active.getRunningProgram()).trim().toUpperCase();
        // The emulator reports its own name while the guest is at the prompt.
        if (pc===active) get('running').textContent=!name || name==='DOSBOX'?'SHELL':name;
    },250);
    screen.focus();
}

const codes={Enter:257,Escape:256,Backspace:259,Tab:258,ArrowRight:262,ArrowLeft:263,
    ArrowDown:264,ArrowUp:265,Delete:261,Space:32,ShiftLeft:340,ShiftRight:344,ControlLeft:341,
    ControlRight:345,Home:268,End:269,PageUp:266,PageDown:267,Insert:260};
const plain="1234567890-=[]\\;',./`";
const shifted='!@#$%^&*()_+{}|:"<>?~';
function tap(key) {
    if (!pc) return;
    if (disk.stick && pad.stick(key,true)) {
        pad.stick(key,false);
        return;
    }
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
        if (cabinet.open) break;
        tap(key);
        await new Promise(resolve=>setTimeout(resolve,42));
    }
    busy=false;
}
const held=new Set();
function keyboard(event) {
    if (!pc || cabinet.open || event.metaKey || event.altKey || event.isComposing) return;
    if (event.key==='Tab' || (event.target.matches('button') && ['Enter',' '].includes(event.key))) return;
    const index=shifted.indexOf(event.key);
    // Soft keyboards can supply only the logical key, including a literal space.
    const key=event.code || ({' ':'Space',Shift:'ShiftLeft',Control:'ControlLeft'})[event.key] || event.key;
    let code=codes[key];
    if (/^F([1-9]|1[012])$/.test(event.key)) code=289+Number(event.key.slice(1));
    if (!code && event.key.length===1) code=(index<0?event.key:plain[index]).toUpperCase().charCodeAt(0);
    if (!code) return;
    event.preventDefault();
    if (event.repeat) return;
    const down=event.type==='keydown';
    if (disk.stick && pad.stick(key,down)) return;
    if (down) held.add(code);
    else held.delete(code);
    pc.sendKeyEvent(code,down);
}
window.addEventListener('keydown',keyboard);
window.addEventListener('keyup',keyboard);
function releaseKeyboard() {
    for (const code of held) pc?.sendKeyEvent(code,false);
    held.clear();
}
window.addEventListener('blur',releaseKeyboard);
get('disks').addEventListener('click',releaseKeyboard);
for (const key of [...'1234567890QWERTYUIOPASDFGHJKLZXCVBNM./\\:><=-"()','Backspace','Space','Enter']) {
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
    if (key && !(event.detail && event.target.closest('#pad'))) tap(key);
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
function failed() {
    get('boot').textContent='DISK ERROR / REOPEN DOS';
    status.textContent='BOOT FAILED';
    get('disks').disabled=false;
}
connectCabinet(()=>({pc,disk}),async (next,active)=>{
    try { await boot(next,active); }
    catch (e) {
        if (cabinet.open) throw e;
        failed();
    }
});
get('disks').disabled=true;
supplied('fleet').then(boot).catch(failed);
