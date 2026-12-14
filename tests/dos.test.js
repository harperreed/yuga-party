// ABOUTME: Test the DOS mail boundary and run real 16-bit programs on the flight computer.
// ABOUTME: Open DOS from both controls and read returned files on the fleet disk.
import { createDevices } from '../devices.js';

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
    const devices = createDevices();
    devices.receivePost('mine');
    check(devices.receivePost('').error,'Reject an empty letter');
    check(devices.receivePost('x'.repeat(4097)).error,'Reject an oversized letter');
    check(devices.receivePost('bad\0text').error,'Reject binary mail');
    check(devices.receivePost('GO 4\r\n> abc').message.includes('POST1.TXT'),'Allocate a free name');
    check(devices.ram.get('POST.TXT')==='mine' && devices.ram.get('POST1.TXT')==='GO 4\n> abc','Keep both files as text');
    for (let i=0;i<14;i++) devices.receivePost('hi');
    check(devices.receivePost('too many').error,'Respect the RAM disk limit');

    const el = id => frame.contentDocument.getElementById(id);
    const click=selector=>frame.contentDocument.querySelector(selector).click();
    el('terminal').click();
    el('skip').click();
    el('shell').click();
    check(el('pc') && el('station').hidden,'The shell button boots DOS directly');
    el('home').click();
    check(!el('pc') && !el('desktop').hidden,'Home cancels boot');
    el('terminal').click();
    el('skip').click();
    const f9=()=>frame.contentDocument.dispatchEvent(new KeyboardEvent('keydown',{key:'F9',bubbles:true,cancelable:true}));
    f9();
    const pc = selector => el('pc')?.contentDocument?.querySelector(selector);
    await until(()=>pc('body')?.dataset.mode==='dos','F9 boots directly into DOS');
    await until(()=>pc('#running').textContent!=='DOS','Read the live program name');
    check(pc('#running').textContent==='SHELL','Label the idle DOS prompt SHELL');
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
    async function type(line) {
        if (pc('#keys').hidden) pc('#type').click();
        for (const key of [...line,'Enter']) {
            pc('#keys [data-key="'+CSS.escape(key===' '?'Space':key)+'"]').click();
            await sleep(48);
        }
    }
    await type('ECHO SPACE TEA>POST.TXT');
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
    const disk=()=>click('[data-cmd="DISK"]');
    disk();
    click('[data-file="POST.TXT"]');
    check(el('console-view').textContent.toLowerCase().includes('space tea'),'Landing preserves outgoing mail');
    disk();
    click('[data-file="FLIGHT.LOG"]');
    check(el('console-view').textContent.includes('STAR COURIER'),'Read DOS output on A:');
    el('shell').click();
    await until(()=>pc('body')?.dataset.mode==='dos','Boot a fresh disk');
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('EMPTY'),'Clear C: between sessions');
    await type('TYPE INBOX\\POST.TXT>POST.TXT');
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('POST1.TXT'),'Read the last letter through DOS redirection');
    pc('#disks').click();
    pc('[data-disk="fleet"]').click();
    await until(()=>!pc('#cabinet').open || pc('#start'),'Choose the Fleet DOS disk');
    check(!pc('#start'),'Start Fleet DOS without opening settings');
    await until(()=>pc('body').dataset.mode==='dos' && !pc('#cabinet').open,'Boot Fleet DOS without leaving the shell');
    await type('TYPE INBOX\\POST1.TXT>POST.TXT');
    pc('#send').click();
    await until(()=>pc('output').textContent.includes('POST2.TXT'),'Refresh INBOX when swapping disks');
    await type('EXIT');
    await until(()=>!el('pc') && !el('station').hidden,'Typing EXIT returns control to Fleet OS');
    check(frame.contentDocument.activeElement===el('shell'),'Restore keyboard focus on eject');
    check(el('console-view').textContent.includes('STAR COURIER'),'Return to the previous fleet page');
    disk();
    click('[data-file="POST2.TXT"]');
    check(el('console-view').textContent.toLowerCase().includes('space tea'),'Read the newly sent copy after a disk swap');
    disk();
    click('[data-file="POST1.TXT"]');
    check(el('console-view').textContent.toLowerCase().includes('space tea'),'DOS reads the original text from the inbox');
    click('#discard');
    check(!frame.contentDocument.querySelector('[data-file="POST1.TXT"]') && frame.contentDocument.querySelector('[data-file="POST.TXT"]'),
        'Discard only the selected RAM copy');
    f9();
    el('power').click();
    check(!el('pc') && !el('wake').hidden,'Power ejects the guest');
    el('wake').click();
    el('home').click();
    results.textContent=checks+' passed'+results.textContent.slice('Running…'.length);
}
window.addEventListener('load',()=>run().catch(error=>{
    results.textContent='FAIL '+error.stack+'\n'+results.textContent;
}));
