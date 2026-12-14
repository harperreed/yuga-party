// ABOUTME: Check Archive pins against real ZIP data and build a complete Pages site.
// ABOUTME: Exercise real downloads and a missing file without touching a deployment target.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempDisposableSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPages,archiveURL,verifyArchive} from '../scripts/disks';

const sample=execFileSync('unzip',['-p','tests/media.zip','games.zip']);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const pin={title:'Sample',identifier:'sample',file:'games.zip',program:'START.BAT',
    size:sample.length,sha256:digest(sample),rights:'Test fixture'};
assert.equal(archiveURL(pin),'https://archive.org/download/sample/games.zip');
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
const [first,...rest]=approved;
assert.deepEqual(await buildPages(site,[first,missing,...rest]),skip);
const library=join(site,'pc/library');
const catalog=JSON.parse(readFileSync(join(library,'index.json')));
assert.deepEqual(catalog,approved.map(({title,program,sha256})=>({title,program,sha256})));
assert.equal(readdirSync(library).length,catalog.length+1);
for (const {sha256} of catalog) {
    assert.equal(digest(readFileSync(join(library,sha256+'.zip'))),sha256);
}
for (const path of ['index.html','pc/index.html','pc/vendor/wdosbox.wasm','story.html','cpu.wasm']) {
    assert.deepEqual(readFileSync(join(site,path)),readFileSync(path));
}
for (const path of ['.git','disks','scripts','tests','.worktrees']) assert(!existsSync(join(site,path)));
await assert.rejects(buildPages(site,approved),/exists/);
console.log('Checked Archive downloads, DOS startup paths and Pages output.');
