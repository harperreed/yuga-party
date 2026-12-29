// ABOUTME: Check Archive pins against real ZIP data and build a complete Pages site.
// ABOUTME: Exercise real downloads and a missing file without touching a deployment target.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempDisposableSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPages,archiveURL,verifyArchive} from '../scripts/disks';
import {readMedia} from '../pc/drives.js';

const sample=execFileSync('unzip',['-p','tests/media.zip','games.zip']);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const pin={title:'Sample',identifier:'sample',file:'games.zip',program:'START.BAT',
    size:sample.length,sha256:digest(sample)};
assert.equal(archiveURL(pin),'https://archive.org/download/sample/games.zip');
assert.equal(archiveURL({...pin,rights:'Test fixture'}),archiveURL(pin));
assert.equal(archiveURL({...pin,program:'GAME/START.BAT'}),archiveURL(pin));
for (const bad of [{identifier:'..'},{file:'../private.zip'},{file:'https://example.org/a.zip'},
    {program:'../BAD.EXE'},{program:'README.TXT'},{program:'game.exe'},{program:'NUL.EXE'},
    {size:0},{size:25*1024*1024+1},{sha256:'abc'},{rights:''},{program:''},{title:' '}]) {
    assert.throws(()=>archiveURL({...pin,...bad}),/Invalid/);
}
const checked=await verifyArchive(pin,sample);
assert.deepEqual(checked.bytes,sample);
assert.equal(checked.item.program,'START.BAT');
await assert.rejects(verifyArchive(pin,sample.subarray(1)),/size/);
await assert.rejects(verifyArchive(pin,Buffer.alloc(sample.length)),/checksum/);
await assert.rejects(verifyArchive({...pin,program:'OTHER.EXE'},sample),/PROGRAM NOT FOUND/);
const invalid=Buffer.from('invalid');
await assert.rejects(verifyArchive({...pin,size:invalid.length,sha256:digest(invalid)},invalid),/ZIP/);

using temp=mkdtempDisposableSync(join(tmpdir(),'yuga-pages-'));
const names=['START.BAT','DOSGAME.BA1','Math Blaster Plus! (1987).ba1','sq1vga.conf','sq1vga.conf.bak'];
for (const name of names) writeFileSync(join(temp.path,name),'@echo off');
const zip=(...paths)=>execFileSync('zip',['-q','-',...paths],{cwd:temp.path});
const original=zip(...names);
const mixed=await verifyArchive({...pin,size:original.length,sha256:digest(original)},original);
assert.deepEqual(mixed.bytes,original,'Keep the original Archive download intact');
const mounted=await readMedia([new File([mixed.bytes],'disk.zip')]);
assert.deepEqual(mounted.files.map(f=>f.path),['START.BAT','DOSGAME.BA1']);
writeFileSync(join(temp.path,'Other long name.txt'),'test');
await assert.rejects(readMedia([new File([zip(...names,'Other long name.txt')],'disk.zip')]),/8\.3/);
const site=join(temp.path,'site');
const approved=JSON.parse(readFileSync('scripts/archive.json'));
for (const selection of [[],[pin,pin],[pin,{...pin,title:'Other'}]]) {
    await assert.rejects(buildPages(site,selection),/Empty|Duplicate/);
    assert(!existsSync(site));
}
const corrupt={...approved[0],title:'Wrong digest',sha256:'f'.repeat(64)};
await assert.rejects(buildPages(site,[approved[0],corrupt]),/checksum/);
assert(!existsSync(site),'Do not publish with a corrupt download');
const missing={...pin,identifier:'flippit',file:'yuga-missing-disk-test.zip'};
const offline=join(temp.path,'offline');
const skip=[{title:missing.title,reason:'HTTP 404'}];
assert.deepEqual(await buildPages(offline,[missing]),skip);
assert.deepEqual(readdirSync(join(offline,'pc/library')),['index.json']);
assert.deepEqual(JSON.parse(readFileSync(join(offline,'pc/library/index.json'))),[]);
assert.deepEqual(readFileSync(join(offline,'index.html')),readFileSync('index.html'));
const worker=readFileSync('sw.js');
const published=readFileSync(join(offline,'sw.js'));
assert(published.length>worker.length,'Include the Pages desktop fingerprints');
assert.deepEqual(published.subarray(-worker.length),worker,'Preserve the worker after the build data');
const [first,...rest]=approved;
assert.deepEqual(await buildPages(site,[first,missing,...rest]),skip);
const library=join(site,'pc/library');
const catalog=JSON.parse(readFileSync(join(library,'index.json')));
assert.deepEqual(catalog,approved.map(({title,program,sha256})=>({title,program,sha256})));
assert.equal(readdirSync(library).length,catalog.length+1);
for (const {sha256} of catalog) {
    assert.equal(digest(readFileSync(join(library,sha256+'.zip'))),sha256);
}
for (const path of ['index.html','computer.js','computer.css','toy-pages.js','pc/index.html','pc/vendor/wdosbox.wasm','story.html','cpu.wasm',
    'pwa.js','vogon.webmanifest','icons/vogon-192.png','icons/vogon-512.png']) {
    assert.deepEqual(readFileSync(join(site,path)),readFileSync(path));
}
for (const path of ['.git','disks','scripts','tests','.worktrees']) assert(!existsSync(join(site,path)));
await assert.rejects(buildPages(site,approved),/exists/);
console.log('Checked Archive downloads, DOS startup paths and Pages output.');
