// ABOUTME: Check fleet operations, the paper trail, and the embedded terminal.
// ABOUTME: Model checks advance time explicitly. The desktop runs with real timers.

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const checks = [];
function check(value, label) {
    if (!value) throw new Error(label);
    checks.push(label);
}

async function run() {
    const doc = frame.contentDocument;
    const find = selector => doc.querySelector(selector);
    const click = selector => {
        check(find(selector)?.offsetWidth, 'Visible ' + selector);
        find(selector).click();
    };
    click('#terminal');
    check(find('#boot').offsetHeight, 'Cold start');
    click('#skip');
    check(find('#console-view canvas')?.offsetWidth, 'Bridge shows a hull scan');
    find('#command').value = '10 PRINT "PLEASE WAIT"';
    find('#prompt').requestSubmit();
    const other = frame.cloneNode();
    await new Promise(resolve => {
        other.onload = resolve;
        document.body.append(other);
    });
    const second = other.contentDocument;
    second.querySelector('#terminal').click();
    second.querySelector('#skip').click();
    second.querySelector('#command').value = '10 PRINT "LOST"';
    second.querySelector('#prompt').requestSubmit();
    const disk = () => JSON.parse(localStorage.getItem('vogon-fleet-v1'));
    const command = text => {
        find('#command').value = text;
        find('#prompt').requestSubmit();
    };
    command('help');
    check(disk().program[10] === 'PRINT "LOST"', 'Help leaves the other terminal’s program intact');
    command('20 PRINT "FOUND"');
    check(disk().program[10] === 'PRINT "LOST"' && disk().program[20] === 'PRINT "FOUND"', 'Edits use the latest disk');
    other.remove();
    click('#fleet [data-cmd="CRANE"]');
    frame.width = 320;
    check(find('#screen').scrollWidth === find('#screen').clientWidth, 'Crane and Exit fit at 320px');
    frame.width = 390;
    click('#fleet [data-cmd="LEFT"]');
    click('#fleet [data-cmd="DROP"]');
    check(disk().bays[disk().crane] > 0 || disk().mail[0].from === 'CARGO', 'Crane loads cargo');
    command('color amber');
    check(find('#fleet').dataset.color === 'amber', 'Amber monitor');
    command('chart');
    click('#fleet [data-cmd="GO 2"]');
    check(find('#report').textContent, 'Course request returns a receipt');
    command('compose');
    check(find('#console-view').textContent.includes('STANZA'), 'Verse is on screen');
    command('dir');
    check(find('#console-view').textContent.includes('VERSE.TXT'), 'Verse is on disk');
    command('type verse.txt');
    check(find('#console-view').textContent.includes('STANZA'), 'Read verse from the prompt');
    command('NOPE <b>tea</b>');
    check(!find('#console-view b') && find('#report').textContent.includes('UNKNOWN'), 'Unknown input is inert');
    command('reboot');
    click('#home');
    check(find('#desktop').offsetWidth && !find('#fleet').offsetWidth, 'Home cancels boot');
    click('#terminal');
    click('#skip');
    check(find('#fleet').dataset.color === 'amber', 'Disk restores settings');
    command('exit');
    check(find('#desktop').offsetWidth, 'Exit returns to the toys');

    const { createFleet, execute, advance, runBasic, readDisk } = await import('../fleet.js');
    const state = createFleet();
    const cmd = line => execute(state, line, 1000);
    cmd('RIGHT');
    const bay = state.crane;
    cmd('DROP');
    check(readDisk(JSON.stringify(state)).bays[bay] === 1, 'Loaded crates persist');
    cmd('LEFT');
    cmd('DROP');
    cmd('RIGHT');
    for (let i = 0; i < 3; i++) cmd('DROP');
    check(state.bays[bay] === 0 && state.bays[bay-1] === 1 && state.mail[0].from === 'CARGO', 'Only the full load ships');
    for (let i = 0; i < 4; i++) cmd('LEFT');
    check(state.crane === 4, 'Crane wraps at the rail end');
    cmd('42 PRINT "TEST"');
    check(state.program[42] === 'PRINT "TEST"', 'BASIC accepts line 42');
    cmd('42');
    check(!state.program[42] && cmd('42').text.includes('ANSWER'), 'Delete line 42 before giving the answer');
    check(cmd('GO 99').error && !state.ships[0].task, 'Reject invalid sectors');
    check(cmd('BUILD').error, 'Paperwork comes first');
    cmd('STAMP');
    cmd('BUILD');
    check(state.ships[0].task?.kind === 'BUILD', 'Stamped job starts');
    check(cmd('go 3').error, 'A busy ship cannot depart');
    cmd('ship 2');
    check(state.active === 1, 'Switch ships');
    cmd('GO 3');
    const restored = readDisk(JSON.stringify(state));
    check(restored.ships[1].task?.to === 2, 'Resume a journey from disk');
    advance(restored, 61000);
    check(restored.ships[1].at === 2 && !restored.ships[1].task, 'Arrive at destination');
    check(restored.jobs[0].count === 1 && !restored.jobs[0].stamped, 'Consume a permit once');
    const mail = restored.mail.length;
    advance(restored, 62000);
    check(mail > state.mail.length && restored.mail.length === mail, 'Post completion mail once');
    check(readDisk('{').ships.length === state.ships.length, 'Unreadable disk recovers');
    check(readDisk('').readOnly && readDisk('{').readOnly, 'Protect a blank or damaged disk');
    check(cmd('SEND').error, 'Require a poem before sending');
    cmd('COMPOSE');
    cmd('SEND');
    check(cmd('READ 1').text.includes('stanza 1') && state.mail[0].read, 'Council replies to the poet');
    check(readDisk('{"ships":[null]}').ships.length === state.ships.length, 'Reject invalid disk structure');
    check(runBasic({'10':'PRINT "TEA"', '20':'END'}).join('') === 'TEA', 'BASIC prints a line');
    check(runBasic({'10':'GOTO 10'}).join('').includes('LIMIT'), 'BASIC bounds an infinite loop');
    check(runBasic({'10':'ALERT(1)'}).join('').includes('SYNTAX'), 'BASIC rejects JavaScript');
}

window.addEventListener('load', async () => {
    try {
        await run();
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
