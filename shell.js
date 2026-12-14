// ABOUTME: Run a fictional command interpreter on fleet data and a session RAM disk.
// ABOUTME: Only text producers can feed pipes. Dispatch fleet orders exactly once.

import { execute as order, fleet, files, screens, sectors } from './fleet.js';
import { createDeck, tapeCommands, cards } from './tapes.js';
import { createMachine, machineCommands, machineReady } from './machine.js';

const manual = [
    'VCF COMMAND INDEX   /   4.2',
    'FLEET      List vessels',
    'MAP        List sectors',
    'SHIP 2     Take command',
    'GO 3       Fly in background',
    'JOBS       Check work and flights',
    'TAPE       Open punch deck',
    'TAPE 3 SCAN BUILD 5 RADIO',
    'PUNCH POEM   Append a card',
    'SAVE A.TAP   Save until reload',
    'PLAY A.TAP   Load and start',
    'HOLD / RESUME / STOP',
    'SCAN       Stamp this world',
    'PASS       View passport',
    'MON        VCF-8 computer',
    'DOS        Boot the 486 PC',
    'OPCODES    Assembler guide',
    'STAMP      Approve local job',
    'BUILD      Start work',
    'MAIL       List telexes',
    'READ 1     Open a telex',
    'COMPOSE    Draft a poem',
    'SEND       Send it',
    'DIR        List disk files',
    'TYPE file  Read a file',
    'LIST, RUN  Inspect or run BASIC',
    '10 PRINT "TEA"  Edit BASIC',
    'HISTORY    Recall commands',
    'CLS        Clear screen',
    'COLOR AMBER   Change phosphor',
    'BRIDGE     Return to controls',
    'SCOPE 3    Inspect ship in 3D',
    'EXIT       Return to desktop',
    '',
    'RAM FILES LAST UNTIL RELOAD',
    'FLEET | FIND DENTURE > LOG.TXT',
    'ECHO TEA >> LOG.TXT',
    'TYPE LOG.TXT | SORT',
    'DEL LOG.TXT',
    '',
    'TAB completes. UP recalls.',
    'CTRL-C cancels. CTRL-L clears.'
].join('\n');

const readers = ['HELP','VER','HISTORY','TIME','ECHO','DIR','TYPE','FLEET','JOBS','MAP','MAIL','LIST','RUN'];
const commands = [...new Set([...readers,...screens,...tapeCommands,...machineCommands,'SCAN','SHIP','GO','READ','COMPOSE','SEND','STAMP','BUILD',
    'COLOR','REBOOT','CLS','EXIT','SHELL','SCOPE','TEST','FIT','PART','WIRE','ZOOM','SPLIT','BASIC','DOS',
    'LEFT','RIGHT','DROP','DEL','TEA','PANIC','TOWEL','LS','CAT','CLEAR','PS'])].sort();
const ok = text => ({page:'SHELL',text,message:'READY'});
const fail = message => ({page:'SHELL',error:true,message,text:'? '+message});

function roster(state,now,jobs) {
    const lines = [];
    state.ships.forEach(({at,task},i) => {
        if (jobs && !task) return;
        const seconds = task ? Math.ceil((task.end-now)/1000) : 0;
        const status = task ? task.kind+' / '+sectors[task.to].name+' / '+seconds+' S' : 'DOCKED / '+sectors[at].name;
        lines.push((i===state.active?'*':' ')+(i+1)+' '+fleet[i]+'  '+status);
    });
    return lines.join('\n') || 'ALL SHIPS IDLE';
}

export function createShell() {
    const ram = new Map();
    let cpu = createMachine();
    if (!cpu) machineReady.then(()=>{cpu=createMachine();});
    const deck = createDeck(()=>cpu);
    function device(state,now,event) {
        if (event?.card===undefined) return event;
        const result=deck.output(state,now,event.card,state.active);
        if (result.error) cpu.halt();
        return result;
    }
    const names = s => [...Object.keys(files(s)), ...ram.keys()];
    function complete(state,input) {
        const fragment = input.toUpperCase().split('|').at(-1).trimStart();
        const options = /^(TYPE|CAT|DEL)\s/.test(fragment) ? names(state) :
            /^(PLAY|LOAD)\s/.test(fragment) ? names(state).filter(name=>name.endsWith('.TAP')) :
            /^(PUNCH|TAPE)\s/.test(fragment) ? cards :
            fragment.startsWith('COLOR ') ? ['AMBER','GREEN'] :
            input.includes('|') ? ['FIND','SORT'] : commands;
        const prefix = fragment.split(/\s/).at(-1);
        return options.filter(value => value.startsWith(prefix));
    }
    function read(state,op,arg,now,history) {
        switch (op) {
            case 'HELP': return ok(manual);
            case 'VER': return ok('VCF/OS 4.2   03 MAY 1978');
            case 'HISTORY': return ok(history.map((line,i)=>(i+1)+'  '+line).join('\n'));
            case 'TIME': return ok(new Date(now).toTimeString().slice(0,8));
            case 'ECHO': return ok(arg);
            case 'DIR': return ok(names(state).join('\n'));
            case 'TYPE': return ram.has(arg) ? ok(ram.get(arg)) : order(state,'TYPE '+arg,now);
            case 'FLEET': case 'JOBS': return ok(roster(state,now,op==='JOBS'));
            case 'MAP': return ok(sectors.map((site,i)=>(i+1)+'  '+site.name).join('\n'));
            case 'MAIL': return ok(state.mail.map((m,i)=>(m.read?' ':'*')+(i+1)+'  '+m.from).join('\n'));
            default: return order(state,op,now);
        }
    }
    function execute(state,line,now,history) {
        const head = line.trim().split(/[\s|>]/)[0].toUpperCase();
        const op = ({'?':'HELP',LS:'DIR',CAT:'TYPE',CLEAR:'CLS',PS:'JOBS'})[head] || head;
        if (machineCommands.includes(op)) {
            if (/[|>]/.test(line)) return fail('CANNOT PIPE A CPU COMMAND');
            if (!cpu) return fail('VCF-8 OFFLINE');
            return device(state,now,cpu.command(op,line.trim().toUpperCase().split(/\s+/).slice(1),deck.running));
        }
        if (tapeCommands.includes(op) && !/[|>]/.test(line)) {
            return deck.command(state,op,line.trim().toUpperCase().split(/\s+/).slice(1),now,ram);
        }
        if (op==='CLS') return {...ok(''),clear:true};
        if (op==='SHELL') return {page:'SHELL',message:'READY'};
        if (op==='DEL') {
            const name=line.slice(head.length).trim().toUpperCase();
            return ram.delete(name) ? ok(name+' DELETED') : fail('NO SUCH RAM FILE');
        }
        if (!readers.includes(op)) {
            // BASIC strings can contain literal pipe and redirection characters.
            if (/[|>]/.test(line) && !/^\d+$/.test(op)) {
                if (commands.includes(op)) return fail('CANNOT PIPE AN ORDER');
                return fail('UNKNOWN COMMAND / TRY HELP');
            }
            const result=order(state,line,now);
            if (result.error) return fail(result.message);
            if (screens.includes(op) || ['EXIT','REBOOT'].includes(result.page)) return result;
            if (result.page==='SCOPE' && op!=='GO') return result;
            return {...result,page:'SHELL',text:op==='COMPOSE'?state.verse:result.text ?? result.message};
        }
        const [source,redirect,target] = line.trim().split(/(>>?)/);
        if (redirect && (source+redirect+target!==line.trim() || !target.trim())) return fail('USE > NAME.TXT');
        const [input,...filters]=source.split('|');
        const arg=input.slice(head.length).trim();
        const result=read(state,op,op==='ECHO'?arg:arg.toUpperCase(),now,history);
        if (result.error) return fail(result.message);
        let text=result.text;
        for (const filter of filters) {
            const stage=filter.trim().toUpperCase();
            if (stage==='SORT') text=text.split('\n').sort().join('\n');
            else if (stage.startsWith('FIND ')) {
                const needle=stage.slice(5).trim();
                text=text.split('\n').filter(row=>row.toUpperCase().includes(needle)).join('\n');
            } else return fail('PIPE TO FIND OR SORT');
        }
        if (!redirect) return ok(text);
        const name=target.trim().toUpperCase();
        if (!/^[A-Z0-9_-]{1,8}(\.[A-Z0-9]{1,3})?$/.test(name)) return fail('USE AN 8.3 FILE NAME');
        if (Object.hasOwn(files(state),name)) return fail('SYSTEM FILE / READ ONLY');
        if (redirect==='>>' && ram.has(name)) text=ram.get(name)+'\n'+text;
        return write(name,text);
    }
    function write(name,text) {
        if (text.length>4096 || (!ram.has(name) && ram.size>=16)) return fail('RAM FULL / 16 FILES, 4K EACH');
        ram.set(name,text);
        return ok(name+' / '+text.length+' CHARS IN RAM');
    }
    function receivePost(text,flight=false) {
        if (!text.trim()) return fail('POST EMPTY');
        if (/[^\t\r\n -~]/.test(text)) return fail('ASCII TEXT ONLY');
        const [stem,ext]=flight ? ['FLIGHT','.LOG'] : ['POST','.TXT'];
        let name=stem+ext;
        for (let i=1; ram.has(name); i++) name=stem+i+ext;
        const result=write(name,text.replace(/\r\n?/g,'\n'));
        return result.error ? result : {message:'SENT TO A: '+name};
    }
    function tick(state,now) {
        if (deck.running) return deck.step(state,now);
        return device(state,now,cpu?.tick());
    }
    return {execute,complete,names,receivePost,deck,get cpu(){return cpu;},tick};
}
