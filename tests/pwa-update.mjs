// ABOUTME: Protect active play and paintings when switching offline bundles.
// ABOUTME: First install already runs on the open page and needs no reload.
import assert from 'node:assert/strict';
import {updateAction} from '../pwa.js';

assert.equal(updateAction({controlled:false,home:true}),'current');
assert.equal(updateAction({controlled:true,home:true}),'reload');
assert.equal(updateAction({controlled:true,home:false}),'offer');
assert.equal(updateAction({controlled:true,home:true,played:true}),'offer');
assert.equal(updateAction({controlled:true,home:true,painting:true}),'offer');
console.log('Offline update decisions passed.');
