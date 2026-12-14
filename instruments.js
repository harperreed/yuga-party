// ABOUTME: Present the flight deck, customs stamps and the live machine monitor.
// ABOUTME: The keyboard and touch panel send operations to the same devices.

import { sectors } from './fleet.js';
import { cards,limit } from './tapes.js';
import { planetIcon } from './orbit.js';

export function instruments(page,state,{cpu,deck},{node,key,strip,pane,shipName}) {
    const amber=state.color==='amber';
    if (page==='MON') {
        const screen=node('canvas');
        screen.dataset.plot='video';
        screen.width=64;
        screen.height=32;
        screen.setAttribute('aria-label','64 by 32 pixel display at address 8000');
        const holder=node('div','','video');
        holder.append(screen);
        const monitor=node('div','','monitor');
        monitor.append(
            pane('VCF-8 / 64K','VIDEO 8000',holder,node('pre','','tty')),
            pane('MACHINE CODE','HEX',node('pre','','registers'),node('pre','','listing'),node('pre','','ports')),
            strip(key('ROM PIXEL','PIXEL'),key('ROM SONG','SONG'),key('ROM TYPE','TYPE'),
                key('EXEC','RUN','inverse'),key('STEP'),key('HALT'),key('TAPE','TAPES'),key('BRIDGE')));
        return monitor;
    }
    if (page==='PASS') {
        const album=node('div','','album');
        let count=0;
        sectors.forEach((site,i)=>{
            const stamped=Boolean(state.stamps & (1<<i));
            if (stamped) count++;
            const button=key('SIGNAL '+(i+1),'',stamped?'stamp collected':'stamp');
            button.append(planetIcon(i,amber),node('span',site.name),node('small',stamped?'ADMITTED':'NO ENTRY'));
            album.append(button);
        });
        const page=pane('CUSTOMS / PASSPORT',count+' / 6',album,node('p',count===6?'Valid everywhere, including inside out.':'Scan at dock. Tap a stamp to hear its signal.','signal'),
            strip(key('SCAN'),key('TAPE','TAPES'),key('BRIDGE')));
        page.className='passport';
        return page;
    }
    const root=node('div','','flight-deck');
    const pilot=deck.running?deck.pilot:state.active;
    const ship=state.ships[pilot];
    const window=node('div','','orbit');
    const display=node('canvas');
    display.dataset.plot='orbit';
    display.setAttribute('aria-label',shipName(pilot)+' orbiting '+sectors[ship.at].name);
    window.append(display,node('span',ship.task?ship.task.kind+' / '+sectors[ship.task.to].name:'ORBIT / '+sectors[ship.at].name,'instrument'));
    const planets=node('div','','destinations');
    for(const [i,site] of sectors.entries()) {
        const button=key('PUNCH '+(i+1),'');
        button.setAttribute('aria-label','Add '+site.name);
        button.title=site.name;
        button.append(planetIcon(i,amber),node('span',String(i+1)));
        planets.append(button);
    }
    const left=pane(shipName(pilot),'ORBIT CAM',window,planets,strip(...cards.slice(6).map(c=>key('PUNCH '+c,c))));
    const track=node('div','','track');
    for(let i=0;i<limit;i++) {
        const token=deck.code[i];
        const cell=token?key('CUT '+(i+1),'','card'):node('span','','blank');
        if (token) {
            cell.dataset.card=i;
            cell.setAttribute('aria-label','Remove '+(sectors[Number(token)-1]?.name||token));
            const value=cards.indexOf(token)+1;
            const holes=node('span','','holes');
            for(let bit=0;bit<4;bit++) holes.append(node('i','',value & (1<<bit)?'punched':''));
            cell.append(node('span',token),holes);
            cell.classList.toggle('reading',deck.position===i+1 && deck.running);
            cell.classList.toggle('done',i<deck.position && !cell.classList.contains('reading'));
        }
        track.append(cell);
    }
    const play=deck.running?deck.held?'RESUME':'HOLD':'PLAY';
    const reader=pane('FLIGHT TAPE',deck.code.length+' / '+limit,track,
        node('p',deck.status,'reader-state'),
        strip(key(play,play==='PLAY'?'> PLAY':play,'inverse'),key('STOP'),key('ERASE'),key('DEMO')),
        strip(key('PASS','PASSPORT'),key('MON','CPU'),key('BRIDGE')));
    root.append(left,reader);
    return root;
}

export function updateMonitor(view,cpu,amber) {
    const canvas=view.querySelector('.video canvas');
    if (!canvas) return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,64,32);
    ctx.fillStyle=amber?'#ffcd65':'#85ff99';
    for(let i=0;i<256;i++) {
        const bits=cpu.peek(32768+i);
        for(let j=0;j<8;j++) if (bits & (128>>j)) ctx.fillRect(i%8*8+j,i>>3,1,1);
    }
    const set=(selector,text)=>{
        const output=view.querySelector(selector);
        if (output.textContent!==text) output.textContent=text;
    };
    set('.registers',cpu.registers());
    set('.listing',cpu.listing());
    set('.ports',cpu.status+'   PORT '+cpu.port+'\n'+cpu.dump(6));
    set('.tty',cpu.text.slice(-32)||'TTY / READY');
}
