// ABOUTME: Present the local DOS disks and choose the program, speed and pointing device.
// ABOUTME: Stage media before replacing a running guest. Only Save writes to browser storage.
import {archive,programs,readMedia,snapshot} from './drives.js';

const disks={
    rocket:['Star Courier','ROCKET.COM','CATCH STARS · SPACE TO BOOST', 'rocket.com'],
    snake:['Amazon Snake','AMAZON.EXE','ARROWS TO STEER · ENTER TO PICK', 'disks/AMAZON/AMAZON.EXE AMAZON.CFG AMAZON.GFX AMAZON.HSR'],
    defender:['DOS Defender','DOSDEF.COM','SPACE TO PLAY · ARROWS TO STEER', 'disks/DOSDEF/DOSDEF.COM'],
    basic:['BASIC','BWBASIC.EXE','LOAD "YUGA.BAS" · RUN · SYSTEM TO EXIT', 'basic/bwbasic.exe dos4gw.exe yuga.bas'],
    eliza:['ELIZA','ELIZA.EXE','1988 TEXT CHAT · TYPE A HELLO', 'disks/ELIZA/ELIZA.EXE RESPONSE.DAT'],
    fleet:['Fleet DOS','','C: PROMPT · TYPE DIR TO LIST FILES','rocket.com']
};
const labels={
    rocket:'<path d="M13 1h6v3h3v5h2v10h-3v3H11v-3H8V9h2V4h3z"/><path fill="#e44b35" d="M8 13v8H4v-6h2v-2zm16 0h2v2h2v6h-4zM12 22h8v3h-8z"/><path fill="#8ae7ef" d="M13 8h6v6h-6z"/>',
    snake:'<path d="M2 5h16v4H6v3h15v7h3V8h5v15H17v-7H2z"/><path fill="#147134" d="M12 3h10v8H12z"/><path fill="white" d="M17 4h3v3h-3z"/><path fill="#e44024" d="M25 2h5v4h-5z"/>',
    defender:'<path d="M14 2h4v4h2v6h3v3h3V9h3v14h-5v-3H8v3H3V9h3v6h3v-3h3V6h2z"/><path fill="#e8592f" d="M14 9h4v7h-4zM3 2h3v4H3zm23 0h3v4h-3z"/>',
    basic:'<path d="M1 2h30v22H1z"/><path fill="#a4fc88" d="M5 6h4v3H5zm4 3h4v3H9zm4 3h4v3h-4zm-4 3h4v3H9zm-4 3h4v3H5zm12 0h10v3H17z"/>',
    eliza:'<path d="M2 2h28v17H16l-7 6v-6H2z"/><path fill="#ff9faa" d="M7 6h4v4H7zm14 0h4v4h-4zM11 12h10v3H11z"/>',
    fleet:'<path d="M3 1h26v18H18v2h5v3H9v-3h5v-2H3z"/><path fill="#89daae" d="M6 4h20v12H6z"/><path d="M11 7h3v3h-3zm7 0h3v3h-3zm-4 4h4v2h-4z"/>'
};
const get=id=>document.getElementById(id);
const shelf=get('shelf');
const hint=get('hint');
const setup=get('setup');
const cabinet=get('cabinet');

export async function supplied(id) {
    const [title,program,tip,paths]=disks[id];
    const folder=paths.slice(0,paths.lastIndexOf('/')+1);
    const files=await Promise.all(paths.split(' ').map(async name=>{
        const response=await fetch(new URL(name.includes('/')?name:folder+name,import.meta.url));
        if (!response.ok) throw Error('DISK READ FAILED / TRY AGAIN');
        return {path:name.split('/').pop().toUpperCase(),contents:new Uint8Array(await response.arrayBuffer())};
    }));
    if (id==='fleet' || id==='rocket') {
        const encoder=new TextEncoder();
        const fleet = window.frameElement?.fleetFiles?.(id==='fleet');
        for (const [path,text] of Object.entries({...fleet,'SHIPS.BAT':'@type SHIPS.DAT'})) {
            files.push({path,contents:encoder.encode(text.replaceAll('\n','\r\n')+'\r\n')});
        }
    }
    return {title:title.toUpperCase(),program,files,tip,id,stick:id==='defender',profile:id==='snake'?'classic':'normal'};
}

function button(text,action) {
    const b=document.createElement('button');
    b.textContent=text;
    b.onclick=action;
    return b;
}

function floppy(title,action,id) {
    const b=button(title,action);
    const icon=document.createElement('span');
    icon.className='floppy';
    icon.ariaHidden='true';
    icon.innerHTML='<i></i><em></em>';
    if (id) {
        b.dataset.disk=id;
        icon.lastChild.innerHTML='<svg viewBox="0 0 32 26" fill="#202033" shape-rendering="crispEdges">'+labels[id]+'</svg>';
    } else {
        icon.lastChild.textContent=title.split(/\s+/).map(word=>word[0]).join('').slice(0,3);
    }
    b.prepend(icon);
    return b;
}

async function published({title,sha256,program}) {
    const response=await fetch(new URL('library/'+sha256+'.zip',import.meta.url));
    if (!response.ok) throw Error('DISK UNAVAILABLE / TRY AGAIN');
    const bytes=await response.arrayBuffer();
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==sha256) throw Error('DISK CHECKSUM ERROR');
    const disk=await readMedia([new File([bytes],'disk.zip')]);
    if (!programs(disk.files).includes(program)) throw Error('PROGRAM NOT FOUND');
    return {...disk,title,program};
}

export function connectCabinet(current,restart) {
    let version=0;
    function lockSave(locked) {
        for (const button of cabinet.querySelectorAll('button')) button.disabled=locked;
        cabinet.oncancel=locked?event=>event.preventDefault():null;
    }
    function page(tab,message) {
        version++;
        setup.hidden=tab!=='games';
        setup.ariaPressed='false';
        setup.disabled=false;
        for (const b of cabinet.querySelectorAll('[data-tab]')) b.ariaPressed=String(b.dataset.tab===tab);
        shelf.className=tab;
        shelf.setAttribute('aria-busy','false');
        shelf.replaceChildren();
        shelf.scrollTop=0;
        hint.textContent=message;
    }
    function error(e) {
        const message=e.message || 'DISK ERROR / TRY AGAIN';
        if (shelf.className==='games') gamesHint(message);
        else hint.textContent=message;
    }
    function loadingGame(loading) {
        shelf.setAttribute('aria-busy',String(loading));
        setup.disabled=loading;
        for (const b of shelf.querySelectorAll('button')) b.disabled=loading;
    }
    async function choose(source,launch=false) {
        const request=++version;
        const active=()=>cabinet.open && version===request;
        hint.textContent='READING DISK ...';
        if (launch) loadingGame(true);
        try {
            const disk=await source;
            if (!active()) return;
            if (launch) {
                await restart(disk,active);
                return;
            }
            page('options','START REPLACES UNSAVED FILES ON C:');
            shelf.innerHTML=`<h2></h2><p></p>
                <label>PROGRAM<select id="program"></select></label>
                <label>PC SPEED<select id="profile">
                    <option value="classic">386 · SLOW</option>
                    <option value="normal">486 · NORMAL</option>
                    <option value="fast">486 · FAST</option>
                </select></label>
                <label>INPUT<select id="device"><option>MOUSE</option><option>BIOS STICK</option></select></label>
                <button id="start">▶ START DISK</button>`;
            shelf.querySelector('h2').textContent=disk.title;
            shelf.querySelector('p').textContent=disk.tip || 'PICK THE GAME OR START AT THE DOS PROMPT';
            get('profile').value=disk.profile || 'normal';
            get('device').selectedIndex=disk.stick?1:0;
            const list=get('program');
            list.add(new Option(disk.image==='iso'?'D: CD-ROM':disk.image==='img'?'A: FLOPPY':'C: DOS PROMPT',''));
            for (const path of programs(disk.files)) list.add(new Option(path,path));
            if (disk.program) list.value=disk.program;
            const start=get('start');
            start.onclick=async()=>{
                start.disabled=true;
                const next={...disk,profile:get('profile').value,program:list.value,stick:get('device').selectedIndex===1};
                const active=()=>cabinet.open && shelf.contains(start);
                try {
                    await restart(next,active);
                } catch (e) {
                    start.disabled=false;
                    if (active()) error(e);
                }
            };
        } catch(e) {
            if (!active()) return;
            if (launch) loadingGame(false);
            error(e);
        }
    }
    function gamesHint(message) {
        const setupMode=setup.ariaPressed==='true';
        if (setupMode) hint.textContent=message || 'PICK A DISK TO CONFIGURE';
        else hint.textContent=(message || shelf.childElementCount+' DISKS')+' · SAVE C: BEFORE SWITCHING';
    }
    setup.onclick=()=>{
        setup.ariaPressed=String(setup.ariaPressed!=='true');
        gamesHint();
    };
    const play=source=>choose(source,setup.ariaPressed!=='true');
    async function games() {
        page('games','');
        const request=version;
        shelf.setAttribute('aria-busy','true');
        for (const [id,[title]] of Object.entries(disks)) {
            shelf.append(floppy(title,()=>play(supplied(id)),id));
        }
        gamesHint();
        try {
            const response=await fetch(new URL('library/index.json',import.meta.url),{cache:'no-store'});
            if (!response.ok) throw Error();
            const items=await response.json();
            if (request!==version) return;
            for (const item of items) {
                if (!/^[0-9a-f]{64}$/.test(item.sha256) || typeof item.title!=='string') throw Error();
                const b=floppy(item.title,()=>play(published(item)));
                b.dataset.sha256=item.sha256;
                shelf.append(b);
            }
            gamesHint();
        } catch {
            if (request===version) gamesHint('LIBRARY UNAVAILABLE / TAP GAMES TO RETRY');
        } finally {
            if (request===version) shelf.setAttribute('aria-busy','false');
        }
    }
    function imports() {
        page('import','LOCAL ONLY · 128 MB MAX · DOS 8.3 NAMES');
        shelf.innerHTML=`<h2>INSERT YOUR DISK</h2>
            <p>Drop a ZIP of your Sierra DOS game here or select all its files together. Choose the startup program on the next screen.</p>
            <input id="media" type="file" multiple aria-label="Choose DOS files">
            <p>Use an IMG or IMA for A: and an ISO for D:. Use a trusted copy. Files stay on this device.</p>`;
        get('media').onchange=event=>{
            const input=event.target;
            if (input.files.length) choose(readMedia(input.files));
            input.value='';
        };
    }
    function system() {
        page('system','VCF / FORM 42 · OPENS IN A NEW TAB');
        shelf.innerHTML=`<h2>SYSTEM CREDITS</h2>
            <a href="vendor/NOTICE.txt">Emulator<span>PC ENGINE ↗</span></a>
            <a href="basic/README.md">BASIC<span>INTERPRETER ↗</span></a>
            <a href="disks/AMAZON/SOURCE.TXT">Snake<span>AMAZON SNAKE ↗</span></a>
            <a href="disks/DOSDEF/SOURCE.TXT">Defender<span>DOS DEFENDER ↗</span></a>
            <a href="disks/ELIZA/SOURCE.TXT">Eliza<span>TEXT CHAT ↗</span></a>`;
        for (const link of shelf.querySelectorAll('a')) {
            link.target='_blank';
            link.rel='noopener';
        }
    }
    async function saves(message) {
        page('saves',message || 'SAVES STAY IN THIS BROWSER');
        const request=version;
        const save=button('▣ SAVE DISK',async()=>{
            lockSave(true);
            hint.textContent='WRITING DISK ...';
            try {
                const {pc,disk}=current();
                const files=await snapshot(pc,disk.stick);
                if (request!==version) return;
                const id=await archive('save',null,{...disk,files});
                if (request===version) saves('SAVED DISK '+id);
            } catch(e) {
                if (request===version) error(e);
            } finally {
                lockSave(false);
            }
        });
        save.id='save';
        const p=document.createElement('p');
        p.textContent='Save in your game first. This copies the disk files, including imported games. Each save creates a separate copy.';
        shelf.append(save,p);
        try {
            const records=await archive('list');
            if (request!==version) return;
            if (!records.length) shelf.append('NO SAVED DISKS YET');
            for (const {id,title} of records) {
                const b=button('#'+id+' / '+title,()=>choose(archive('open',id)));
                b.dataset.save=id;
                b.disabled=save.disabled;
                shelf.append(b);
            }
        } catch(e) { if (request===version) error(e); }
    }
    const tabs={games,import:imports,saves,system};
    for (const b of cabinet.querySelectorAll('[data-tab]')) b.onclick=()=>tabs[b.dataset.tab]();
    get('disks').onclick=()=>{
        games();
        cabinet.showModal();
        current().pc?.pause();
    };
    get('close').onclick=()=>cabinet.close();
    window.addEventListener('dragover',event=>{
        if (event.dataTransfer.types.includes('Files')) event.preventDefault();
    });
    window.addEventListener('drop',event=>{
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        if (get('disks').disabled || get('close').disabled) return;
        if (!cabinet.open) get('disks').click();
        imports();
        choose(readMedia(event.dataTransfer.files));
    });
    cabinet.onclose=()=>{
        version++;
        current().pc?.resume();
        document.querySelector('canvas').focus();
    };
}
