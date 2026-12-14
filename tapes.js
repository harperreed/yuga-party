// ABOUTME: Sequence bounded paper tapes against the same ship orders as the bridge.
// ABOUTME: The reader owns future instructions. The fleet owns any work already issued.

import { execute, fleet, sectors } from './fleet.js';

export const cards = ['1','2','3','4','5','6','SCAN','BUILD','POEM','RADIO'];
export const limit = 12;
export const tapeCommands = ['TAPE','PUNCH','CUT','ERASE','PLAY','STOP','HOLD','RESUME','DEMO','PASS','SAVE','LOAD'];
const demo = ['3','SCAN','RADIO','5','SCAN','POEM'];
const ok = (text,sound='drive') => ({page:'SHELL',message:text,text,sound});
const fail = message => ({page:'SHELL',message,error:true,text:'? '+message,sound:'drum'});
const label = token => sectors[Number(token)-1]?.name || token;

export function createDeck(machine) {
    let code = [...demo], running=false, held=false, position=0, pilot=0, next=0;
    let status='TEA RUN / DEMO';
    function stop() {
        if (running) machine().halt();
        running=held=false;
        status='READER STOPPED';
    }
    function replace(tokens) {
        if (tokens.length>limit) return fail('TAPE FULL / 12 CARDS');
        const bad=tokens.find(token => !cards.includes(token));
        if (bad) return fail('BAD CARD / '+bad.slice(0,16));
        code=tokens;
        position=0;
        status=code.length+' CARDS / READY';
        return ok(status+'  '+code.join(' '));
    }
    function command(state,op,args,now,ram) {
        const file=args[0];
        if (op==='TAPE' && !args.length) return {page:'TAPE',message:'PUNCH A ROUTE / PLAY TO FLY'};
        if (op==='PASS') return {page:'PASS',message:'SCAN EACH WORLD TO COLLECT STAMPS'};
        if (op==='STOP') {
            stop();
            return ok(status);
        }
        if (op==='HOLD' || op==='RESUME') {
            if (!running) return fail('READER IDLE');
            held=op==='HOLD';
            status=held?'HELD / CURRENT JOB FINISHES':'READER ONLINE';
            return ok(status);
        }
        if (running) return fail('TAPE LOCKED / STOP FIRST');
        if (op==='ERASE') return replace([]);
        if (op==='DEMO') return replace([...demo]);
        if (op==='CUT') {
            const index=Number(file)-1;
            if (!code[index]) return fail('NO SUCH CARD');
            return replace(code.filter((_,i)=>i!==index));
        }
        if (op==='PUNCH') return args.length ? replace([...code,...args]) : fail('TRY PUNCH 3 SCAN');
        if (op==='TAPE') return replace(args);
        const cpu=machine();
        if (op==='PLAY' && !cpu) return fail('VCF-8 NOT READY / RETRY');
        if (op==='PLAY' && cpu.running) return fail('CPU BUSY / HALT FIRST');
        if (op==='PLAY' && state.ships[state.active].task) return fail('SHIP BUSY / STAND BY');
        if (op==='SAVE' || op==='LOAD' || (op==='PLAY' && file)) {
            if (args.length!==1 || !/^[A-Z0-9_-]{1,8}\.TAP$/.test(file)) return fail('USE NAME.TAP');
            if (op==='SAVE') {
                if (!code.length) return fail('EMPTY TAPE');
                if (!ram.has(file) && ram.size>=16) return fail('RAM FULL');
                ram.set(file,code.join(' '));
                return ok(file+' SAVED IN RAM');
            }
            const source=ram.get(file)?.toUpperCase().trim();
            if (!source) return fail('TAPE NOT FOUND OR EMPTY');
            const loaded=replace(source.split(/\s+/));
            if (loaded.error || op==='LOAD') return loaded;
        }
        if (op!=='PLAY' || !code.length) return fail('PUNCH A ROUTE FIRST');
        pilot=state.active;
        cpu.mount(code.map(token=>cards.indexOf(token)+1));
        running=true;
        position=0;
        next=now;
        status='READING / '+fleet[pilot];
        return ok(status);
    }
    function output(state,now,value,pilot) {
        const ship=state.ships[pilot];
        const token=cards[value-1];
        if (!token) return fail('INVALID CARD '+value);
        if (ship.task) return fail('SHIP BUSY');
        const order=line=>execute(state,line,now,pilot);
        let result, sound='beep';
        const number=Number(token);
        if (number) {
            if (ship.at!==number-1) {
                result=order('GO '+token);
                sound='ignition';
            }
        } else if (token==='BUILD') {
            if (!state.jobs[ship.at].stamped) result=order('STAMP');
            if (!result?.error) result=order('BUILD');
            sound='crunch';
        } else if (token==='SCAN') {
            result=order('SCAN');
            sound='stamp';
        } else if (token==='POEM') {
            order('COMPOSE');
            result=order('SEND');
            sound='whistle';
        } else sound='radio'+ship.at;
        if (result?.error) return fail(result.message);
        const message=number ? (ship.task?'TO ':'AT ')+label(token) : token+' / '+sectors[ship.at].name;
        const detail=token==='RADIO' ? sectors[ship.at].signal : result?.text;
        return ok(message+(detail?'\n'+detail:''),sound);
    }
    function step(state,now) {
        if (!running || held || now<next || state.ships[pilot].task) return;
        const event=machine().read();
        if (position===code.length) {
            stop();
            status='TAPE COMPLETE / '+fleet[pilot];
            return ok(status,'bell');
        }
        const result=output(state,now,event?.card,pilot);
        if (result.error) {
            stop();
            status='CARD '+(position+1)+' / '+result.message;
            return fail(status);
        }
        position++;
        next=now+1800;
        status=position+'/'+code.length+'  '+result.text.split('\n')[0];
        return ok(position+'/'+code.length+'  '+result.text,result.sound);
    }
    return {command,step,stop,output,
        get code(){return code;}, get running(){return running;}, get held(){return held;},
        get position(){return position;},get pilot(){return pilot;},get status(){return status;}};
}
