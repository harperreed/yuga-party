// ABOUTME: Build bounded DOS drives from local files, plain ZIP archives and disk images.
// ABOUTME: Keep guest filenames out of the boot script until they pass DOS path checks.

const maxBytes=128*1024*1024;
const maxFiles=2048;
const invalid=message=>{ throw Error(message); };
const component=/^[A-Z0-9_~!#@{}()-]{1,8}(\.[A-Z0-9_~!#@{}()-]{1,3})?$/;
const reserved=/^(CON|AUX|NUL|PRN|CLOCK\$|LPT[1-9]|COM[1-9])(\.|$)/;
const validPath=path=>path.length<=62 && path.split('/').every(s=>component.test(s) && !reserved.test(s));
export const validProgram=path=>validPath(path) && /\.(BAT|COM|EXE)$/.test(path);

export function settings(profile) {
    if (profile==='classic') return {cycles:3000,cpu:'386'};
    return {cycles:profile==='fast'?20000:9500,cpu:'486_slow'};
}

function validate(files) {
    if (!files.length) invalid('EMPTY DISK');
    if (files.length>maxFiles) invalid('MAX 2048 FILES');
    const names=new Set();
    let size=0;
    for (const file of files) {
        const path=file.path.toUpperCase();
        if (!validPath(path)) {
            invalid('USE DOS 8.3 NAMES / '+file.path.slice(0,42));
        }
        if (names.has(path)) invalid('DUPLICATE / '+path);
        names.add(path);
        file.path=path;
        size+=file.contents.byteLength;
        if (size>maxBytes) invalid('DISK LIMIT 128 MB');
    }
    for (const path of names) {
        let dir=path;
        while (dir.includes('/')) {
            dir=dir.slice(0,dir.lastIndexOf('/'));
            if (names.has(dir)) invalid('FILE BLOCKS DIRECTORY');
        }
    }
    return files;
}

export function programs(files) {
    const rank=path=>/(^|\/)(SIERRA|SCIDHUV|SCIV|AGI|SIERRAHD|SIER|PLAY|START)\./.test(path)?0:
        /(^|\/)(SETUP|INSTALL|CONFIG|HINT|DOS4GW)\./.test(path)?2:1;
    return files.map(file=>file.path).filter(validProgram)
        .sort((a,b)=>rank(a)-rank(b) || a.localeCompare(b));
}

export function configuration(disk) {
    const {cycles,cpu}=settings(disk.profile);
    const commands=['@echo off','z:\\mount.com c .','c:'];
    validate(disk.files);
    if (disk.image==='iso') commands.push('z:\\imgmount.com d c:\\DISC.ISO -t iso');
    if (disk.image==='img') commands.push('z:\\imgmount.com a c:\\DISK.IMG -t floppy');
    commands.push('z:\\config.com -securemode','cls');
    if (disk.image) commands.push(disk.image==='img'?'a:':'d:','dir /w');
    if (disk.stick) commands.push('c:\\vcfstk.com'+(disk.id==='defender' && disk.program==='DOSDEF.COM'?' /A':''));
    if (disk.program) {
        if (!programs(disk.files).includes(disk.program)) invalid('PROGRAM NOT FOUND');
        const parts=disk.program.split('/');
        const file=parts.pop();
        if (parts.length) commands.push('cd \\'+parts.join('\\'));
        commands.push(file);
    } else if (disk.title==='FLEET DOS') commands.push('rocket /i');
    commands.push('echo on');
    return `[dosbox]
machine=svga_s3
memsize=16
[cpu]
core=normal
cputype=${cpu}
cycles=fixed ${cycles}
[mixer]
nosound=false
rate=44100
[sblaster]
sbtype=sb16
sbbase=220
irq=7
dma=1
hdma=5
oplmode=opl3
[ipx]
ipx=false
[autoexec]
${commands.join('\n')}`;
}

// Read only stored or deflated ZIP entries. Never pass an archive or its configuration to js-dos.
const crcTable=Uint32Array.from({length:256},(_,value)=>{
    for (let i=0;i<8;i++) value=(value>>>1)^((value&1)?0xedb88320:0);
    return value;
});
async function unpack(buffer) {
    const view=new DataView(buffer);
    const u16=i=>view.getUint16(i,true);
    const u32=i=>view.getUint32(i,true);
    let end=buffer.byteLength-22;
    while (end>=0 && end>=buffer.byteLength-65557 && u32(end)!==0x06054b50) end--;
    if (end<0 || u32(end)!==0x06054b50 || u16(end+4) || u16(end+6)) invalid('BAD ZIP');
    const count=u16(end+10);
    if (count>maxFiles) invalid('ZIP LIMIT 2048 FILES');
    let offset=u32(end+16), total=0;
    const files=[];
    for (let i=0;i<count;i++) {
        if (u32(offset)!==0x02014b50) invalid('BAD ZIP DIRECTORY');
        const method=u16(offset+10), crc=u32(offset+16), packed=u32(offset+20), size=u32(offset+24);
        const local=u32(offset+42), length=u16(offset+28);
        if ((u16(offset+8)&1) || ![0,8].includes(method)) invalid('USE AN UNENCRYPTED DEFLATE ZIP');
        const path=new TextDecoder().decode(new Uint8Array(buffer,offset+46,length)).replaceAll('\\','/');
        offset+=46+length+u16(offset+30)+u16(offset+32);
        if (path.endsWith('/') || path.startsWith('__MACOSX/') || /(^|\/)\.(DS_Store|_.*)$/.test(path)) continue;
        if (u32(local)!==0x04034b50) invalid('BAD ZIP HEADER');
        const start=local+30+u16(local+26)+u16(local+28);
        total+=size;
        if (total>maxBytes || start+packed>end) invalid('ZIP SIZE ERROR / 128 MB MAX');
        const source=new Uint8Array(buffer,start,packed);
        let contents;
        if (!method) {
            if (size!==packed) invalid('BAD ZIP LENGTH');
            contents=source.slice();
        } else {
            contents=new Uint8Array(size);
            const stream=new Blob([source]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            let n=0;
            const reader=stream.getReader();
            while (true) {
                const {value,done}=await reader.read();
                if (done) break;
                if (n+value.length>size) {
                    await reader.cancel();
                    invalid('BAD ZIP LENGTH');
                }
                contents.set(value,n);
                n+=value.length;
            }
            if (n!==size) invalid('INCOMPLETE ZIP');
        }
        let sum=-1;
        for (const byte of contents) sum=(sum>>>8)^crcTable[(sum^byte)&255];
        if ((~sum>>>0)!==crc) invalid('BAD ZIP CHECKSUM');
        files.push({path,contents});
    }
    return files;
}

export async function readMedia(input) {
    const list=Array.from(input);
    if (list.length>maxFiles || list.reduce((n,file)=>n+file.size,0)>maxBytes) invalid('MAX 128 MB / 2048 FILES');
    const first=list[0];
    if (!first) invalid('CHOOSE A DISK');
    const title=first.name.slice(0,48);
    let files=[],omittedSettings=false;
    if (list.length===1 && /\.zip$/i.test(first.name)) {
        try { files=await unpack(await first.arrayBuffer()); }
        catch (error) { invalid(error.message.includes('ZIP')?error.message:'BAD ZIP / TRY LOOSE FILES'); }
        // Check the entire ZIP first. Only omit host settings that DOS cannot name.
        files=files.filter(({path})=>{
            const name=path.split('/').pop().toUpperCase();
            if (component.test(name) || !/\.(BA1|CONF|CONF\.BAK)$/.test(name)) return true;
            omittedSettings=true;
            return false;
        });
    } else if (list.length===1 && /\.(iso|img|ima)$/i.test(first.name)) {
        const contents=new Uint8Array(await first.arrayBuffer());
        const iso=/\.iso$/i.test(first.name);
        if (iso && new TextDecoder().decode(contents.subarray(32769,32774))!=='CD001') invalid('USE AN ISO 9660 CD');
        if (!iso && ![160,180,320,360,720,1200,1440,2880].includes(contents.length/1024)) invalid('USE A DOS FLOPPY IMAGE');
        return {title,image:iso?'iso':'img',files:[{path:iso?'DISC.ISO':'DISK.IMG',contents}]};
    } else {
        for (const file of list) files.push({path:file.name,contents:new Uint8Array(await file.arrayBuffer())});
    }
    // A ZIP often wraps the whole DOS installation in a long storefront folder name.
    while (files.length && files[0].path.includes('/')) {
        const prefix=files[0].path.split('/')[0]+'/';
        if (['../','./','/'].includes(prefix) || !files.every(file=>file.path.startsWith(prefix))) break;
        for (const file of files) file.path=file.path.slice(prefix.length);
    }
    validate(files);
    return {title,files,omittedSettings,program:programs(files)[0] || ''};
}

export async function snapshot(pc,stick) {
    const files=[];
    let total=0;
    function visit(folder,prefix) {
        for (const file of folder.nodes) {
            if (!prefix && (file.name==='.jsdos' || (stick && file.name==='VCFSTK.COM'))) continue;
            const path=prefix+file.name;
            if (file.nodes) visit(file,path+'/');
            else {
                files.push({path});
                total+=file.size;
            }
        }
    }
    visit(await pc.fsTree(),'');
    if (total>maxBytes || files.length>maxFiles) invalid('MAX 128 MB / 2048 FILES');
    for (const file of files) file.contents=await pc.fsReadFile(file.path);
    return validate(files);
}

// Store each disk as a separate record. Only report a save after the transaction commits.
export function archive(action,key,disk) {
    return new Promise((resolve,reject)=>{
        const fail=()=>reject(Error('LOCAL STORAGE UNAVAILABLE / CHECK SPACE'));
        const open=indexedDB.open('vcf-pc-disks',1);
        open.onupgradeneeded=()=>open.result.createObjectStore('disks',{autoIncrement:true});
        open.onerror=fail;
        open.onsuccess=()=>{
            const db=open.result;
            const tx=db.transaction('disks',action==='save'?'readwrite':'readonly');
            const store=tx.objectStore('disks');
            const list=[];
            let request;
            if (action==='save') request=store.add(disk);
            else if (action==='open') request=store.get(key);
            else {
                request=store.openCursor(null,'prev');
                request.onsuccess=()=>{
                    const cursor=request.result;
                    if (!cursor) return;
                    list.push({id:cursor.key,title:cursor.value.title});
                    cursor.continue();
                };
            }
            tx.oncomplete=()=>resolve(action==='list'?list:request.result);
            tx.onabort=fail;
            db.close();
        };
    });
}
