// ABOUTME: Check how the toy menu distinguishes taps, short drags and swipes.
// ABOUTME: Run with node tests/desktop.mjs before the browser checks.
import assert from 'node:assert/strict';
import {pageGesture} from '../toy-pages.js';

const point = (clientX, clientY = 90) => ({clientX, clientY});
const start = point(140);
assert.equal(pageGesture(start, point(145)), 'tap');
assert.equal(pageGesture(start, point(120)), 'drag');
assert.equal(pageGesture(start, point(60)), 'next');
assert.equal(pageGesture(start, point(220)), 'previous');
assert.equal(pageGesture(start, point(60, 200)), 'drag');
console.log('Toy menu gestures passed.');
