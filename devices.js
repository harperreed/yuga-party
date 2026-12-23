// ABOUTME: Connect the flight deck and monitor to the VCF-8 clock and ports.
// ABOUTME: Hold saved tapes and incoming DOS mail until the tab reloads.

import { createDeck, tapeCommands } from './tapes.js';
import { createMachine, machineCommands, machineReady } from './machine.js';

const fail = message => ({error:true,message});

export function createDevices(order) {
    const ram = new Map();
    let cpu = createMachine();
    if (!cpu) machineReady.then(()=>{cpu=createMachine();});
    const deck = createDeck(()=>cpu,order);
    function device(state,now,event) {
        if (event?.card===undefined) return event;
        const result=deck.output(state,now,event.card,state.active);
        if (result.error) cpu.halt();
        return result;
    }
    function operate(state,line,now) {
        const [op,...args] = line.trim().toUpperCase().split(/\s+/);
        if (/[|>]/.test(line)) return fail('USE SHELL FOR REDIRECTION');
        if (machineCommands.includes(op)) {
            if (!cpu) return fail('VCF-8 OFFLINE');
            return device(state,now,cpu.command(op,args,deck.running));
        }
        if (tapeCommands.includes(op)) return deck.command(state,op,args,now,ram);
        return fail('UNKNOWN DEVICE OPERATION');
    }
    function receivePost(text,flight=false) {
        if (!text.trim()) return fail('POST EMPTY');
        if (/[^\t\r\n -~]/.test(text)) return fail('ASCII TEXT ONLY');
        const [stem,ext]=flight ? ['FLIGHT','.LOG'] : ['POST','.TXT'];
        let name=stem+ext;
        for (let i=1; ram.has(name); i++) name=stem+i+ext;
        const letter=text.replace(/\r\n?/g,'\n');
        if (letter.length>4096 || ram.size>=16) return fail('RAM FULL / 16 FILES, 4K EACH');
        ram.set(name,letter);
        return {message:'SENT TO A: '+name};
    }
    function tick(state,now) {
        if (deck.running) return deck.step(state,now);
        return device(state,now,cpu?.tick());
    }
    return {operate,ram,receivePost,deck,get cpu(){return cpu;},tick};
}
