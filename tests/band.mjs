// ABOUTME: Play the Alien Band lessons against a clock and verify violin pitches.
// ABOUTME: Check early taps, missed beats, pauses and recovery without a browser.
import assert from 'node:assert/strict';
import {songs,keysFor,concert} from '../band.js';

const strings=keysFor(songs[0]);
assert.deepEqual(strings.map(k=>k.name),['G','D','A','E']);
assert.deepEqual(strings.map(k=>Math.round(k.hz)),[196,294,440,659]);
for(const [string,notes,frequencies] of [
    ['D',['D','E','F♯','G'],[294,330,370,392]],
    ['A',['A','B','C♯','D'],[440,494,554,587]]
]) {
    const keys=keysFor(songs.find(s=>s.string===string));
    assert.deepEqual(keys.map(k=>k.name),notes);
    assert.deepEqual(keys.map(k=>Math.round(k.hz)),frequencies);
    assert(keys[3].position-keys[2].position < (keys[2].position-keys[1].position)*.55);
}
assert(songs.length>=6);
const eggs=songs[8];
assert.equal(eggs?.title,'Eggs');
const plucks=concert(eggs).notes;
const stringsInOrder=plucks.map(n=>keysFor(eggs)[n.lane].name);
assert.equal(stringsInOrder.join(''),'EEEAAADDDGGG');
assert.deepEqual(plucks.map(n=>n.beat),Array.from({length:12},(_,i)=>i));
assert.deepEqual(plucks.filter((_,i)=>i%3===0).map(n=>n.phrase),[
    'Eggs, eggs, eggs.',
    'Flying through the air, air, air.',
    'Landing in the dirt, dirt, dirt.',
    'Rolling on the ground, ground, ground.'
]);
assert(plucks.every((n,i)=>n.phrase===plucks[i-i%3].phrase));
for(const song of songs) {
    const game=concert(song);
    assert(game.notes.length>=8 && game.notes.every(n=>Number.isInteger(n.lane)&&n.lane>=0&&n.lane<4));
    assert.equal(game.state,'waiting');
    let time=17;
    for(const note of game.notes) {
        assert.equal(game.tap(note.lane,time+note.beat*song.period),'perfect');
        assert(!game.tap(note.lane,time+note.beat*song.period),'one star per note');
    }
    assert.equal(game.state,'finished');
    assert.equal(game.hits,game.notes.length);
    assert.equal(game.best,game.notes.length);
}
const game=concert(songs[0]);
game.advance(300);
assert(!game.tap((game.notes[0].lane+1)%4,300));
assert.equal(game.state,'waiting');
game.tap(game.notes[0].lane,302);
const due=302+game.notes[1].beat*songs[0].period;
assert(!game.tap(game.notes[1].lane,due-.5));
assert.equal(game.tap(game.notes[1].lane,due-.22),'good');
game.pause(due);
game.advance(600);
assert.equal(game.state,'paused');
assert(!game.tap(game.notes[2].lane,600));
game.resume(601);
assert.equal(game.tap(game.notes[2].lane,601+(game.notes[2].beat-game.notes[1].beat)*songs[0].period),'perfect');
game.advance(700);
assert.equal(game.state,'waiting','Stop after two misses, even after a long stall');
assert.equal(game.index,5);
assert.equal(game.hits,3);
assert.equal(game.streak,0);
assert(game.tap(game.notes[5].lane,800));
assert.equal(game.best,3);
assert.equal(game.state,'playing');
console.log('Played',songs.length,'concerts with all four violin strings.');
