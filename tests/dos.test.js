// ABOUTME: Test the DOS mail boundary and run real 16-bit programs on the flight computer.
// ABOUTME: Check their output through fleet commands after ejecting the guest.
import { createShell } from '../shell.js';
import { createFleet } from '../fleet.js';

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
let checks = 0;
function check(value, message) {
    if (!value) throw Error(message);
    results.textContent += '\nOK ' + message;
    checks++;
}
async function until(condition, message) {
    for (let tries=0; tries<200 && !condition(); tries++) await sleep(50);
    check(condition(),message);
}

async function run() {
    const shell = createShell();
    const state = createFleet();
    const read = line => shell.execute(state,line,Date.now(),[]);
    read('echo mine > post.txt');
    check(shell.receivePost('').error,'Reject an empty letter');
    check(shell.receivePost('x'.repeat(4097)).error,'Reject an oversized letter');
    check(shell.receivePost('bad\0text').error,'Reject binary mail');
    check(shell.receivePost('GO 4\r\n> abc').message.includes('POST1.TXT'),'Allocate a free name');
    check(read('type post.txt').text==='mine' && read('type post1.txt').text==='GO 4\n> abc','Keep both files as text');
    for (let i=0;i<14;i++) read('echo hi > t'+i);
    check(shell.receivePost('too many').error,'Respect the RAM disk limit');

    const el = id => frame.contentDocument.getElementById(id);
    const order = line => {
        el('command').value=line;
        el('prompt').requestSubmit();
    };
    el('terminal').click();
    el('skip').click();
    order('shell');
    order('dos');
    check(el('pc') && el('station').hidden,'Enter DOS from the shell');
    el('home').click();
    check(!el('pc') && !el('desktop').hidden,'Home cancels boot');
    el('terminal').click();
    el('skip').click();
    el('dos').click();
    const pc = selector => el('pc')?.contentDocument?.querySelector(selector);
    await until(()=>pc('body')?.dataset.mode==='dos','DOS prompt ready');
    check(pc('body').scrollWidth<=pc('body').clientWidth,'Fit phone glass');
    frame.width=844;
    frame.height=390;
    await sleep(100);
    check(pc('#log').getBoundingClientRect().bottom<=pc('footer').getBoundingClientRect().top,
        'Keep mail keys above the landscape footer');
    frame.width=390;
    frame.height=844;
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('EMPTY'),'Handle missing post');
    pc('#type').click();
    for (const key of [...'ECHO SPACE TEA>POST.TXT','Enter']) {
        pc('#keys [data-key="'+(key===' '?'Space':key)+'"]').click();
        await sleep(48);
    }
    pc('#type').click();
    pc('#rocket').click();
    await until(()=>pc('body').dataset.mode==='flight','Run ROCKET.COM');
    const screen = pc('canvas');
    const pixels = () => screen.getContext('2d').getImageData(0,0,screen.width,screen.height).data;
    const first = pixels();
    check(new Set(first).size>6,'Render VGA colors');
    pc('[data-key="ArrowRight"]').click();
    pc('[data-key="Space"]').click();
    await until(()=>pixels().some((v,i)=>v!==first[i]),'Animate flight');
    el('mute').focus();
    el('mute').click();
    el('mute').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
    check(el('pc'),'Escape after mute keeps the DOS disk mounted');
    await until(()=>pc('body').dataset.mode==='dos','Return from VGA to DOS');
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('POST.TXT'),'Send the original letter');
    pc('#log').click();
    await until(()=>pc('output').textContent.includes('FLIGHT.LOG'),'Send the flight report');
    pc('#back').click();
    check(!el('pc') && !el('station').hidden,'Eject PC');
    order('shell');
    order('type post.txt');
    check(el('console-view').textContent.toLowerCase().includes('space tea'),'Landing preserves outgoing mail');
    order('type flight.log');
    check(el('console-view').textContent.includes('STAR COURIER'),'Read DOS output on A:');
    order('dos');
    await until(()=>pc('body')?.dataset.mode==='dos','Boot a fresh disk');
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('EMPTY'),'Clear C: between sessions');
    pc('#type').click();
    for (const key of ['E','X','I','T','Enter']) {
        pc('#keys [data-key="'+key+'"]').click();
        await sleep(48);
    }
    await until(()=>!el('pc') && !el('station').hidden,'Typing EXIT returns control to Fleet OS');
    order('dos');
    el('power').click();
    check(!el('pc') && !el('wake').hidden,'Power ejects the guest');
    el('wake').click();
    el('home').click();
    results.textContent=checks+' passed'+results.textContent.slice('Running…'.length);
}
window.addEventListener('load',()=>run().catch(error=>{
    results.textContent='FAIL '+error.stack+'\n'+results.textContent;
}));
