// ABOUTME: Walk through every entry in both directions.
// ABOUTME: Keep each picture paired with a short explanation and a second discovery.
import assert from 'node:assert/strict';
import {entry,entries} from '../guide.js';

assert(entries.length>=8);
assert.equal(entry(-1),entries.at(-1));
assert.equal(entry(entries.length),entry(0));
assert.equal(new Set(entries.map(p=>p.title)).size,entries.length);
assert.equal(new Set(entries.map(p=>p.drawing)).size,entries.length);
for(const [i,page] of entries.entries()) {
    assert.equal(entry(i),page);
    assert(page.drawing.length>0);
    assert.notEqual(page.fact,page.extra);
    for(const text of [page.fact,page.extra]) assert(text.length>10 && text.length<=94,page.title);
}
console.log('Checked',entries.length,'illustrated guide entries.');
