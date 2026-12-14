// ABOUTME: Exercise the disk publisher with the same real ZIP used by the browser checks.
// ABOUTME: Keep test media outside the checkout and never contact a deployment target.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,renameSync,mkdtempSync,readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readMedia} from '../pc/drives.js';

const root=mkdtempSync(join(tmpdir(),'yuga-library-'));
const source=join(root,'Sample_Disk.zip');
const target=join(root,'library');
const sample=execFileSync('unzip',['-p','tests/media.zip','games.zip']);
writeFileSync(source,sample);
const run=(...args)=>spawnSync(process.execPath,['scripts/disks',...args],{encoding:'utf8'});
const check=run('check',source);
assert.equal(check.status,0,check.stderr);
assert.match(check.stdout,/START.BAT/);
assert.deepEqual(readdirSync(root),['Sample_Disk.zip']);
const bad=join(root,'bad.zip');
writeFileSync(bad,'unreadable');
for (const selection of [[],[source,bad],[source,source]]) {
    assert.notEqual(run('stage',target,...selection).status,0);
    assert(!existsSync(target),'Failed staging must not publish a partial catalog');
}
const stage=run('stage',target,source);
assert.equal(stage.status,0,stage.stderr);
const [item]=JSON.parse(readFileSync(join(target,'index.json')));
assert.equal(item.title,'Sample Disk');
assert.equal(item.program,'START.BAT');

const bytes=readFileSync(join(target,item.sha256+'.zip'));
assert.equal(item.sha256,createHash('sha256').update(bytes).digest('hex'));
assert.equal(execFileSync('unzip',['-Z1',join(target,item.sha256+'.zip')],{encoding:'utf8'}).trim(),'START.BAT','Repack only validated DOS paths');
const disk=await readMedia([new File([bytes],'sample.zip')]);
assert.equal(disk.program,item.program);
assert.deepEqual(readFileSync(source),sample);
assert.notEqual(run('stage',target,source).status,0,'Do not overwrite a staged release');
for (const mode of ['publish-private','publish-public']) {
    assert.notEqual(run(mode).status,0,'Never publish a folder by default');
}
const {publish}=await import('../scripts/disks');
const site=join(root,'pc/library');
mkdirSync(site,{recursive:true});
const index=join(site,'index.json');
writeFileSync(index,'[]');
const url=pathToFileURL(site+'/');
assert.throws(()=>publish(target,site,pathToFileURL(target+'/')),/match/);
assert.deepEqual(readdirSync(site),['index.json']);
const other=join(root,'other');
mkdirSync(other);
writeFileSync(join(other,'index.json'),'[]');
assert.throws(()=>publish(target,other,url),/probe/);
assert(!readdirSync(other).some(path=>path.endsWith('.zip')),'Identical catalogs never authorize the wrong destination');
publish(target,site,url);
assert.deepEqual(JSON.parse(readFileSync(index)),[item]);
renameSync(join(site,item.sha256+'.zip'),join(root,'missing.zip'));
publish(target,site,url);
assert.deepEqual(readFileSync(join(site,item.sha256+'.zip')),bytes,'Restore a missing disk');
assert.equal(readdirSync(site).length,3,'Publish twice without a duplicate');
writeFileSync(index,'[{"title":"Other","program":"GAME.EXE","sha256":"'+'b'.repeat(64)+'"}]');
publish(target,site,url);
assert.equal(JSON.parse(readFileSync(index)).length,2,'Retain earlier catalog entries');
writeFileSync(index,'<html>');
assert.throws(()=>publish(target,site,url),/catalog/);
console.log('Verified selection, validation, staging, checksums and DOS import in '+target);
