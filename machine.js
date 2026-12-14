// ABOUTME: Assemble VCF-8 programs and connect the Wasm CPU to bounded toy devices.
// ABOUTME: Addresses 0200, 0400 and 8000 start user code, flight tape and video RAM.

let chip;
export const machineReady=fetch(new URL('./cpu.wasm',import.meta.url)).then(r=>r.arrayBuffer())
    .then(b=>WebAssembly.compile(b)).then(module=>{ chip=module; }).catch(()=>{chip=null;});
const ops=['HLT','LDI','LDX','ADD','XOR','INX','DEC','STA','LDA','STX','JMP','JNZ','OUT','TXA','LAX','AND','JNX','ROL'];
const sizes=[1,2,2,2,2,1,1,3,3,3,3,3,2,1,3,2,3,1];
const rom={
    // Copy one page, yield to the display, then patch the next source page into LAX.
    PIXEL:'LDX 00; LAX 1000; STX 8000; INX; JNX 0202; OUT 04; LDA 0204; ADD 01; AND 0F; ADD 10; STA 0204; JMP 0200',
    SONG:'LDI 00; OUT 02; STA 0010; LDI 0E; OUT 04; DEC; JNZ 0209; LDA 0010; ADD 01; JMP 0202',
    TYPE:'LDI 41; OUT 01; ADD 01; STA 0010; XOR 5B; JNZ 0211; JMP 0200; LDA 0010; JMP 0202'
};
export const machineCommands=['MON','ASM','STEP','EXEC','HALT','PEEK','POKE','ROM','REG','OPCODES'];
export const hex=(value,width=2)=>value.toString(16).toUpperCase().padStart(width,'0');
const byte=s=>/^[0-9A-F]{1,2}$/.test(s);
const address=s=>/^[0-9A-F]{1,4}$/.test(s);
const ok=text=>({page:'SHELL',text,message:text.split('\n')[0]});
const fail=message=>({...ok('? '+message),error:true});

// Sixteen original 64 × 32 one-bit frames at 1000–1FFF, eight pixels per byte.
function flightRom(poke) {
    const rocket=[
        '     ####',
        '       #####',
        '        #######',
        '      ##############',
        '    ###  ########  #####',
        '    ###  #######    ######',
        '    ###  ########  #####',
        '      ##############',
        '        #######',
        '       #####',
        '     ####'
    ];
    for (let frame=0;frame<16;frame++) {
        const bits=new Uint8Array(256);
        function dot(x,y) {
            bits[y*8+(x>>3)] |= 128>>(x&7);
        }
        for (let i=0;i<46;i++) dot((i*41+64-4*frame)%64,i*13%32);
        const top=11+Math.round(2*Math.sin(frame*Math.PI/8));
        rocket.forEach((line,y)=>{
            for (let x=0;x<line.length;x++) if (line[x]==='#') dot(15+x,top+y);
        });
        for (let y=0;y<5;y++) {
            for (let x=0;x<11-Math.abs(2-y)*3-(frame+y)%3;x++) dot(17-x,top+3+y);
        }
        for(let i=0;i<256;i++) {
            poke(4096+256*frame+i,bits[i]);
            if (!frame) poke(32768+i,bits[i]);
        }
    }
}

function assemble(source) {
    const bytes=[];
    for (const line of source.split(';')) {
        const [name,arg,extra]=line.trim().split(/\s+/);
        const op=ops.indexOf(name);
        const size=sizes[op];
        if (!size || extra || (size===1 && arg) || (size===2 && !byte(arg)) || (size===3 && !address(arg))) return null;
        bytes.push(op);
        if (size>1) bytes.push(parseInt(arg,16)&255);
        if (size===3) bytes.push(parseInt(arg,16)>>8);
    }
    return [...bytes,0];
}

export function createMachine() {
    if (!chip) return null;
    const {peek,poke,start,register,run}=new WebAssembly.Instance(chip).exports;
    let running=false, text='', status='READY', lastPort='--', watch=0x8000;
    function load(source) {
        const bytes=assemble(source);
        if (!bytes) return fail('BAD INSTRUCTION / TRY OPCODES');
        bytes.forEach((b,i)=>poke(512+i,b));
        start(512);
        text='';
        lastPort='--';
        watch=0x8000;
        status='LOADED';
        return ok(hex(bytes.length)+' BYTES AT 0200');
    }
    flightRom(poke);
    load(rom.PIXEL);
    function registers() {
        return 'PC '+hex(register(0),4)+'  A '+hex(register(1))+'  X '+hex(register(2))+'  CLK '+register(3);
    }
    function listing() {
        let pc=register(0);
        const rows=[];
        for(let i=0;i<5;i++) {
            const op=peek(pc), size=sizes[op] || 1;
            const operand=size===1?'':size===2?hex(peek(pc+1)):hex(peek(pc+2))+hex(peek(pc+1));
            rows.push((i?'  ':'> ')+hex(pc,4)+'  '+hex(op)+'  '+(ops[op]||'???')+' '+operand);
            pc=(pc+size)&65535;
        }
        return rows.join('\n');
    }
    function halt() {
        running=false;
        status='HALTED';
    }
    function cycle(budget) {
        const event=run(budget);
        if (!event) return;
        if (event<3) {
            halt();
            if (event===2) {
                status='FAULT '+hex(register(0),4);
                return fail(status);
            }
            return ok('HALTED / '+registers());
        }
        const port=(event>>8)-1, data=event&255;
        lastPort=hex(port)+' / '+hex(data);
        if (port===1) {
            text=(text+(data===10?'\n':data>=32 && data<127?String.fromCharCode(data):'.')).slice(-96);
            return ok('TTY / '+text.slice(-28));
        }
        if (port===2) return {...ok('RADIO / '+data%6),sound:'radio'+data%6};
        if (port===3) return {card:data};
        if (port===4) return;
        halt();
        status='BAD PORT '+hex(port);
        return fail(status);
    }
    function command(op,args,locked) {
        const [arg,value]=args;
        if (op==='MON') return {page:'MON',message:'VCF-8 / 64K / HEX / OPCODES FOR HELP'};
        if (op==='OPCODES') return ok([
            'HEX / START 0200 / SCREEN 8000',
            'LDI nn / LDX nn   Load A or X',
            'ADD XOR AND nn    Change A',
            'DEC ROL INX TXA   A-- rotate X++ X to A',
            'STA LDA addr      Store / load A',
            'STX LAX addr      Same at addr + X',
            'JMP addr          Jump',
            'JNZ JNX addr      Jump if A or X nonzero',
            'OUT nn            Send A to port',
            '01 Text   02 Radio   04 Frame',
            '03 Tape card 01-06 Go / 07 Scan',
            '08 Build / 09 Poem / 0A Radio',
            'HLT               Halt',
            'ASM LDI 41; OUT 01; HLT',
            'EXEC / STEP / HALT / REG',
            'PEEK 8000 / POKE 8000 FF'
        ].join('\n'));
        if (op==='REG') return ok(registers());
        if (op==='PEEK') {
            if (!address(arg)) return fail('USE PEEK 0000 TO FFFF');
            watch=parseInt(arg,16);
            return ok(dump(8));
        }
        if (locked) return fail('TAPE OWNS CPU / STOP FIRST');
        if (op==='HALT') { halt(); return ok(status); }
        if (running) return fail('CPU BUSY / HALT FIRST');
        if (op==='ASM') return load(args.join(' '));
        if (op==='ROM') return Object.hasOwn(rom,arg)?load(rom[arg]):fail('ROM PIXEL / SONG / TYPE');
        if (op==='STEP') {
            status='STEP';
            return cycle(1) || ok(registers());
        }
        if (op==='EXEC') {
            if (args.length && !address(arg)) return fail('USE EXEC 0200');
            if (arg || register(0)>=1024 || status==='HALTED') start(parseInt(arg||'0200',16));
            running=true;
            status='RUN';
            return ok('CPU RUNNING / HALT TO STOP');
        }
        if (!address(arg) || !byte(value) || args.length!==2) return fail('USE POKE 8000 FF');
        watch=parseInt(arg,16);
        poke(watch,parseInt(value,16));
        return ok('WROTE '+value+' AT '+arg);
    }
    function dump(size) {
        return hex(watch,4)+'  '+Array.from({length:size},(_,i)=>hex(peek(watch+i))).join(' ');
    }
    function mount(cards) {
        cards.forEach((value,i)=>{
            [1,value,12,3].forEach((b,j)=>poke(1024+i*4+j,b));
        });
        poke(1024+4*cards.length,0);
        start(1024);
        watch=1024;
        status='TAPE';
    }
    return {command,mount,peek,register,listing,registers,halt,dump,
        tick:()=>running?cycle(2048):undefined, read:()=>cycle(2),
        get running(){return running;},get text(){return text;},
        get status(){return status;},get port(){return lastPort;}};
}
