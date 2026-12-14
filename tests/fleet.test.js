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
    const scan = () => find('canvas[data-plot="hull"]');
    click('[data-cmd="SCOPE"]');
    check(scan()?.tabIndex === 0, 'Keyboard operators can turn the model');
    const shot = () => scan().toDataURL();
    const original = shot();
    scan().focus();
    scan().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft', bubbles:true}));
    check(shot() !== original && find('.instrument').textContent.includes('AZ'), 'Arrow keys rotate the mesh');
    const label = find('.caption').textContent;
    scan().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter', bubbles:true}));
    const selected = find('.caption').textContent;
    check(selected !== label, 'Inspect the selected module');
    click('[data-cmd="PART"]');
    check(find('.caption').textContent !== selected, 'Step through small parts without aiming');
    const solid = shot();
    click('[data-cmd="WIRE"]');
    check(find('[data-cmd="WIRE"]').ariaPressed === 'true' && shot() !== solid, 'Wire mode changes the scan');
    click('[data-cmd="ZOOM"]');
    check(find('[data-cmd="ZOOM"]').ariaPressed === 'true', 'Magnify the selected part');
    click('[data-cmd="SPLIT"]');
    check(find('[data-cmd="SPLIT"]').ariaPressed === 'true', 'Separate the ship into modules');
    click('[data-cmd="FIT"]');
    check(find('[data-cmd="SPLIT"]').ariaPressed === 'false', 'Fit reassembles the ship');
    frame.width = 320;
    check(find('.survey').scrollWidth === find('.survey').clientWidth, 'Scope controls fit small phones');
    frame.width = 390;
    click('[data-cmd="TEST"]');
    check(find('#console-view').textContent.includes('TEST FIRE'), 'Fire the engines on the stand');
    click('[data-cmd="BRIDGE"]');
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
    click('#shell');
    const paper = () => find('.paper')?.textContent || '';
    check(doc.activeElement === find('#command') && paper().includes('VCF'), 'Shell opens on the prompt');
    command('fleet | find denture');
    check(paper().includes('VCS DENTURE'), 'Filter live fleet records');
    command('echo TEA > CUP.TXT');
    command('echo BISCUIT >> CUP.TXT');
    find('#command').value = 'type cu';
    const press = key => find('#command').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    press('Tab');
    check(find('#command').value.toUpperCase() === 'TYPE CUP.TXT', 'Complete a file name');
    find('#prompt').requestSubmit();
    check(paper().includes('TEA\nBISCUIT'), 'Print an appended RAM file');
    find('#command').value = 'draft';
    press('ArrowUp');
    check(find('#command').value.toUpperCase() === 'TYPE CUP.TXT', 'Recall a command');
    press('ArrowDown');
    check(find('#command').value === 'draft', 'Preserve the unfinished command');
    command('disk');
    click('[data-cmd="TYPE CUP.TXT"]');
    check(paper().includes('TEA\nBISCUIT'), 'The disk viewer reads shell files');
    command('shell');
    command('ship 2');
    check(paper().includes('CARBON COPY ONLINE') && disk().active === 1, 'Operate the fleet without leaving the shell');
    command('unknown');
    check(paper().includes('UNKNOWN COMMAND'), 'Keep errors in scrollback');
    command('bridge');
    check(find('#console-view canvas')?.offsetWidth, 'Open the bridge from the shell');
    command('shell');
    check(paper().includes('BISCUIT'), 'Restore scrollback after visiting the bridge');
    command('cls');
    check(!paper().includes('BISCUIT'), 'Clear the terminal');
    command('bridge');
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
    const session = createFleet();
    const { createShell } = await import('../shell.js');
    const shell = createShell();
    const enter = line => shell.execute(session,line,1000,[]);
    check(enter('echo OOPS > WATCH.LOG').error, 'Protect built-in files');
    check(enter('echo TEST > ../BAD').error, 'Reject names outside the fictional disk');
    check(enter('dir | find BAS').text === 'DEMO.BAS', 'Pipe a directory into FIND');
    check(enter('dir|find BAS').text === 'DEMO.BAS', 'Pipes accept adjacent commands');
    enter('echo B > A.TXT');
    enter('echo A >> A.TXT');
    check(enter('type A.TXT | sort').text==='A\nB', 'Sort a RAM file');
    enter('del A.TXT');
    check(enter('type A.TXT').error, 'Delete a RAM file');
    check(enter('go 2 | nope').error && !session.ships[0].task, 'Reject an invalid pipeline before dispatch');
    check(enter('go 3').page === 'SHELL' && session.ships[0].task?.to === 2, 'Launch from the shell');
    check(enter('jobs').text.includes('Tea Nebula'), 'List active journeys');
    advance(session,9000);
    check(enter('jobs').text.includes('IDLE'), 'Clear finished jobs');
    const state = createFleet();
    const cmd = line => execute(state, line, 1000);
    check(cmd('scope').page === 'SCOPE' && !state.ships[0].task, 'Open inspection without dispatch');
    const { models, telemetry } = await import('../rockets.js');
    check(models.length === state.ships.length && new Set(models.map(m => m.faces.length)).size === 4,
        'Each registered ship has a distinct mesh');
    for (const model of models) {
        check(model.points.every(p => p.slice(0,3).every(Number.isFinite)) && model.engines.length,
            model.name + ' has finite geometry and engine mounts');
        for (const [x,,,,part] of model.engines) {
            const hardware = model.points.filter(p => p[3] === part);
            check(hardware.length && hardware.every(p => p[0] <= x + 1.01), model.name + ' keeps hull details off its engine');
        }
    }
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
    check(cmd('GO 3').page === 'SCOPE', 'Departure opens the flight camera');
    check(cmd('TEST').error, 'No engine tests while underway');
    const journey = state.ships[1].task;
    const mid = telemetry(journey, (journey.start + journey.end)/2);
    check(mid.progress === .5 && mid.power > 0, 'Flight instruments follow the ship clock');
    check(mid.phase === 'CRUISE' && telemetry(journey,journey.end-300).phase === 'DOCKING', 'Flight phases follow arrival time');
    check(telemetry(journey, journey.end).power === 0, 'Cut power on arrival');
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
