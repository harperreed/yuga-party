// ABOUTME: Walk through every entry in both directions.
// ABOUTME: Keep each picture paired with a short explanation and a second discovery.
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {entry,entries} from '../guide.js';

assert(entries.length>=16);
const byId=new Map(entries.map(page=>[page.id,page]));
assert.equal(byId.size,entries.length);
for(const start of entries) {
    const seen=new Set([start]);
    for(const page of seen) {
        assert.equal(new Set(page.links).size,3);
        for(const topic of page.links) {
            assert(byId.has(topic) && topic!==page.id,page.title+' has a useful link to '+topic);
            seen.add(byId.get(topic));
        }
    }
    assert.equal(seen.size,entries.length,'Follow pictures to every entry from '+start.title);
}
assert.equal(entry(-1),entries.at(-1));
assert.equal(entry(entries.length),entry(0));
assert.equal(new Set(entries.map(p=>p.title)).size,entries.length);
assert.equal(new Set(entries.map(p=>p.drawing)).size,entries.length);
for(const [i,page] of entries.entries()) {
    assert.equal(entry(i),page);
    assert(page.drawing.length>0);
    for(const suffix of ['.webp','.mp3','-more.mp3']) {
        assert(statSync(new URL('../toys/guide/'+page.id+suffix,import.meta.url)).size>1000);
    }
    assert.notEqual(page.fact,page.extra);
    for(const text of [page.fact,page.extra]) assert(text.length>10 && text.length<=94,page.title);
}
console.log('Checked',entries.length,'illustrated guide entries.');
