// ABOUTME: Boot a green-screen operating system inside the toy computer.
// ABOUTME: Soft keys and typed commands share a dispatcher and one private local disk.

import { fleet, sectors, screens, readDisk, execute, advance, files } from './fleet.js';
import { drawScope } from './scope.js';
import { survey } from './survey.js';
import { createShell } from './shell.js';
import { instruments, updateMonitor } from './instruments.js';
import { orbitCamera } from './orbit.js';
import { tapeCommands } from './tapes.js';
import { machineCommands } from './machine.js';

const get = id => document.getElementById(id);
const disk = 'vogon-fleet-v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function node(tag, text = '', style = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = style;
    return el;
}
function key(cmd, label = cmd, style = '') {
    const button = node('button',label,style);
    button.dataset.cmd = cmd;
    return button;
}
function strip(...buttons) {
    const bar = node('div','','strip');
    bar.append(...buttons);
    return bar;
}
function pane(title, code, ...items) {
    const box = node('article');
    const heading = node('h2',title);
    heading.append(node('span',code));
    box.append(heading,...items);
    return box;
}
function scope(plot) {
    const holder = node('div','','scope');
    const display = node('canvas');
    display.dataset.plot = plot;
    display.setAttribute('aria-label', {chart:'Sector plot', hull:'Constructor hull projection', crane:'Loading crane'}[plot]);
    holder.append(display);
    return holder;
}
function pair(left,...panels) {
    const split = node('div','','split');
    const right = node('div','','right');
    right.append(...panels);
    split.append(left,right);
    return split;
}
function roster(s) {
    const list = pane('VESSEL REGISTER', '04');
    s.ships.forEach(({at,task}, i) => {
        const button = key('SHIP ' + (i+1), (i+1) + ' ' + fleet[i].slice(4),'row');
        button.append(node('span',task?.kind || sectors[at].name));
        button.ariaPressed = String(i === s.active);
        list.append(button);
    });
    return list;
}
function render(page, s, paper, shell) {
    const ship = s.ships[s.active];
    const active = fleet[s.active];
    const site = sectors[ship.at];
    const job = s.jobs[ship.at];
    const operation = ship.task;
    const status = operation ? operation.kind + ' / ' + sectors[operation.to].name : 'DOCKED / ' + site.name;
    const unread = s.mail.filter(m => !m.read).length;
    const meter = node('div','','meter');
    meter.append(node('div'));
    switch (page) {
        case 'TAPE': case 'PASS': case 'MON':
            return instruments(page,s,shell,{node,key,strip,pane});
        case 'CRANE':
            return pair(pane('FREIGHT LIFT', 'BAY ' + (s.crane + 1), scope('crane'),
                strip(key('LEFT','< LEFT'),key('DROP','DROP','inverse'),key('RIGHT','RIGHT >'))),
                pane('CARGO',s.loads + ' SHIPPED',
                    node('p','Stack 4 crates to ship.\n' +
                        s.bays.map((n,i) => (s.crane === i ? '> ' : '  ') + 'BAY ' + (i+1) + '   ' + '[X]'.repeat(n) + '[ ]'.repeat(4-n)).join('\n')),
                    strip(key('TELEX','RECEIPTS'))));
        case 'SCOPE': {
            const prev = (s.active+fleet.length-1)%fleet.length+1;
            const next = (s.active+1)%fleet.length+1;
            const title = strip(key('SCOPE '+prev,'<'),node('span',active),key('SCOPE '+next,'>'));
            title.firstChild.setAttribute('aria-label','Previous ship');
            title.lastChild.setAttribute('aria-label','Next ship');
            title.className='selector';
            title.append(node('span','', 'thrust'));
            const screen = node('article','','survey');
            screen.append(title,scope('hull'),strip(key('WIRE'),key('SPLIT'),key('PART'),key('ZOOM'),
                key('FIT'),key('TEST'),key('CHART'),key('BRIDGE')));
            return screen;
        }
        case 'BRIDGE':
            return pair(
                pane('HULL SURVEY', 'VCF-0' + (s.active+1), scope('hull'),
                    node('p',active + '  //  ' + status),
                    strip(key('SCOPE','3D SCOPE','inverse'),key('CHART','COURSE'),key('WORKS','WORKS'))),
                roster(s),
                pane('WATCH LOG', 'A:', node('p',s.log.slice(0,3).join('\n')),
                    strip(key('TELEX', unread + ' NEW TELEX'), key('HELP','MANUAL'))));
        case 'CHART': {
            const list = pane('SELECT DESTINATION','GO');
            sectors.forEach((sector,i) => {
                const button = key('GO ' + (i+1), (i+1) + '  ' + sector.name, 'row');
                button.append(node('span', ship.at === i ? 'HERE' : 'GO >'));
                list.append(button);
            });
            list.append(strip(key('WORKS','LOCAL JOB'),key('BRIDGE','SHIPS')));
            return pair(pane('SECTOR PLOT','X-Y',scope('chart'),node('p',active + '\n' + status),meter),list);
        }
        case 'WORKS': {
            const total = s.jobs.reduce((n, item) => n + item.count, 0);
            return pair(
                pane('PUBLIC WORKS', '42-B',
                    node('p', active + ' / ' + site.name + '\n\n' + site.work + '.'),
                    node('p', job.stamped ? '[ APPROVED ]' : '[ STAMP REQUIRED ]', 'inverse'),
                    node('p', operation ? status : 'Local lots complete: ' + job.count), meter,
                    strip(key('STAMP','STAMP'),key('BUILD','BUILD'),key('CHART','TRAVEL'))),
                roster(s), pane('COMPLETED',String(total),node('p','One permit per lot. Stamp, then build. Repeating a job adds another floor.')));
        }
        case 'TELEX': {
            const mail = pane('INCOMING TELEX', unread + ' UNREAD');
            s.mail.forEach((m,i) => mail.append(key('READ ' + (i+1), (m.read ? '- ' : '* ') + (i+1) + '  ' + m.from,'row')));
            return mail;
        }
        case 'VERSE':
            return pane('DEPT. OF POETRY','V-0H',
                node('p',s.verse || 'No verse on file.\n\nIssue a fresh stanza. The Arts Council must reply by law.'),
                strip(key('COMPOSE','COMPOSE'),key('SEND','SEND TO COUNCIL')));
        case 'DISK': {
            const directory = pane('DRIVE A:', 'DIRECTORY');
            for (const name of shell.names(s)) directory.append(key('TYPE ' + name,name,'row'));
            return pair(directory,pane('VOGON BASIC','1.0',
                node('p','Type a line number and a statement. A bare number removes that line.\n\n10 PRINT "TEA"\n20 PRINT 6*7\n30 END\n\nAlso accepts GOTO, + and -.'),
                strip(key('LIST'),key('RUN'))));
        }
        case 'HELP':
            return pair(pane('FIELD MANUAL','1978',
                node('p','SCOPE 3   Inspect ship 3\nWIRE / SPLIT / PART / ZOOM / FIT\nTEST      Fire engines at dock'),
                node('p','SHIP 2   Select a ship\nGO 3     Fly to sector 3\nSTAMP    Approve local job\nBUILD    Start construction\nREAD 1   Open latest telex\nCOMPOSE  Write verse\nSEND     Post it to Council'),
                strip(key('CHART'),key('WORKS'),key('TELEX'))),
                pane('SYSTEM','REV 4.2',
                    node('p','DIR / TYPE WATCH.LOG\nBASIC / LIST / RUN\nCLS clears paper.\nUp and down recall commands.\nF1-F8 open programs.\nF9 opens the shell.\nTry TOWEL or 42.'),
                    strip(key('COLOR ' + (s.color === 'green' ? 'AMBER' : 'GREEN'),'PHOSPHOR'),key('REBOOT'), key('EXIT'))));
        case 'SHELL':
            return node('pre',paper,'paper');
        default:
            return node('pre', paper || 'VCF COMMAND PROCESSOR 4.2\nHELP FOR INDEX.','paper');
    }
}

export function terminal(sound, exit) {
    const root = get('fleet');
    const view = get('console-view');
    const field = get('command');
    const nav = get('programs');
    const history = [];
    const viewer = survey(sound);
    const shell = createShell();
    const orbit = orbitCamera();
    const devices=['TAPE','MON','PASS'];
    let draft = '';
    let transcript = [
        'VCF/OS   COMMAND SHELL    4.2',
        '03 MAY 1978      STATION 042',
        '',
        'FLEET   List ships',
        'JOBS    Check flights',
        'TAPE    Punch flight orders',
        'MON     VCF-8 computer',
        'DOS     Boot 386 PC',
        'MAP     List destinations',
        'DIR     Read disk A:',
        'HELP    Command index',
        '',
        'RAM FILES CLEAR ON RELOAD.'
    ].join('\n');
    function print(text) {
        transcript = (transcript + (transcript ? '\n' : '') + text).slice(-16000);
    }
    let state, page, timer, bootTimer, cursor = 0, paper = '';
    screens.forEach((name,i) => {
        const button = key(name,name);
        button.prepend(node('small','F' + (i+1)));
        nav.append(button);
    });

    let snapshot;
    function mount() {
        if (state?.readOnly) return false;
        try {
            const raw = localStorage.getItem(disk);
            if (raw === snapshot) return false;
            snapshot = raw;
            state = readDisk(raw);
        } catch {
            state ??= readDisk(null);
            state.readOnly = true;
        }
        return true;
    }
    function save() {
        if (state.readOnly) return true;
        const next = JSON.stringify(state);
        if (next === snapshot) return true;
        if (mount()) return false;
        try {
            localStorage.setItem(disk, next);
            snapshot = next;
        } catch {
            state.readOnly = true;
        }
        return true;
    }
    function diskChanged(event) {
        if (event.key !== disk && event.key !== null) return;
        if (mount() && get('boot').hidden) {
            refresh();
            report('DISK UPDATED BY ANOTHER TERMINAL');
        }
    }
    function report(message, error = false) {
        const prefix=page==='SHELL' && message==='READY' ? fleet[state.active]+' / ' : '';
        get('report').textContent = (state.readOnly ? 'RAM ONLY / ' : '') + prefix + message;
        get('report').classList.toggle('inverse',error);
    }
    function refresh() {
        root.dataset.color = state.color;
        const active = page === 'SHELL';
        get('station').classList.toggle('shell',active);
        get('station').classList.toggle('devices',devices.includes(page));
        get('tapes').textContent = devices.includes(page) ? 'BRIDGE' : 'TAPES';
        get('shell').textContent = active ? '< BRIDGE' : '>_ SHELL';
        get('shell-keys').hidden = !active;
        nav.hidden = active || devices.includes(page);
        field.placeholder = active ? '' : 'HELP';
        for (const button of nav.children) button.ariaPressed = String(button.dataset.cmd === page);
        const focused = view.contains(document.activeElement) && document.activeElement;
        const scroll=devices.includes(page) && view.dataset.page===page ? view.scrollTop : 0;
        view.dataset.page=page;
        view.replaceChildren(render(page,state,active ? transcript : paper,shell));
        viewer.attach(view.querySelector('[data-plot=hull]'),state,reduced,page==='SCOPE');
        view.scrollTop = active || page==='PAPER' ? view.scrollHeight : scroll;
        if (focused) {
            const replacement = focused.matches('canvas') ? view.querySelector('canvas') :
                [...view.querySelectorAll('button')].find(b => b.dataset.cmd === focused.dataset.cmd);
            replacement?.focus({preventScroll:true});
        }
    }
    function tick(clock=false) {
        const now = Date.now();
        const receipts = advance(state, now);
        if (receipts.length) {
            const notice=save() ? receipts.join(' / ') : 'DISK CHANGED / RESCANNING';
            if (page==='SHELL') print('*** '+notice);
            report(notice);
            refresh();
            sound('beep');
        }
        if (clock && (shell.deck.running || shell.cpu?.running)) {
            if (mount()) refresh();
            const before=JSON.stringify(state);
            const event=shell.tick(state,now);
            if (event) {
                if (before!==JSON.stringify(state) && !save()) {
                    shell.deck.stop();
                    shell.cpu.halt();
                    report('DISK CHANGED / READER STOPPED',true);
                    refresh();
                } else {
                    if (page==='SHELL') print('*** '+event.text);
                    report(event.message,event.error);
                    if (page!=='MON' && (page==='SHELL' || page==='TAPE' || before!==JSON.stringify(state))) refresh();
                    if (event.sound) sound(event.sound);
                }
            }
        }
        get('vclock').textContent = new Date(now).toTimeString().slice(0,8);
        const display = view.querySelector('canvas');
        if (page==='MON') updateMonitor(view,shell.cpu,state.color==='amber');
        if (page==='TAPE') orbit(display,state,shell.deck,now,!reduced.matches);
        if (display && ['chart','crane'].includes(display.dataset.plot)) drawScope(display,state,now,!reduced.matches);
        const bar = view.querySelector('.meter div');
        const task = state.ships[state.active].task;
        if (bar) bar.style.width = (task ? 100*(now-task.start)/(task.end-task.start) : 100) + '%';
    }

    function bootPC() {
        const pc = node('iframe');
        pc.id = 'pc';
        pc.title = 'Vogon DOS computer';
        pc.src = 'pc/index.html';
        pc.disk = files(state);
        pc.amber = state.color === 'amber';
        pc.postLetter = (text,flight) => {
            const result = shell.receivePost(text,flight);
            report(result.message,result.error);
            if (!result.error) {
                print(result.message);
                sound('stamp');
            }
            return result.message;
        };
        pc.addEventListener('eject',()=>{
            pc.remove();
            get('station').hidden = false;
            refresh();
            if (matchMedia('(pointer:fine)').matches) field.focus({preventScroll:true});
        });
        viewer.close();
        get('station').hidden = true;
        root.append(pc);
        sound('drive');
    }

    function run(line, shortcut=false) {
        if (mount()) refresh();
        tick();
        const before = JSON.stringify(state);
        const op = line.toUpperCase();
        if (op==='DOS') return bootPC();
        const name=op.split(/\s+/)[0];
        if (name==='SIGNAL' && page==='PASS') {
            const i=Number(op.slice(7))-1;
            if (!Number.isInteger(i) || !sectors[i]) {
                report('USE SIGNAL 1 TO 6',true);
                return;
            }
            view.querySelector('.signal').textContent=state.stamps & (1<<i) ? sectors[i].signal : 'Fly to '+sectors[i].name+' and scan at dock.';
            sound('radio'+i);
            return;
        }
        const interactive = page==='SHELL' && !shortcut;
        const device=tapeCommands.includes(name) || machineCommands.includes(name) || name==='SCAN';
        const result = interactive || device || /^(SHELL|DIR|TYPE)(\s|$)/.test(op) ? shell.execute(state,line,Date.now(),history) :
            execute(state,line,Date.now());
        if (before !== JSON.stringify(state) && !save()) {
            report('DISK CHANGED / RETRY COMMAND', true);
            return refresh();
        }
        if (result.page === 'EXIT') return exit();
        if (result.page === 'REBOOT') return boot();
        if (interactive && result.clear) transcript='';
        else if (interactive && op!=='SHELL') print('A:> '+line+(result.text ? '\n'+result.text : ''));
        if (device && !interactive && result.page==='SHELL' && name!=='OPCODES') {
            if (!devices.includes(page)) page=machineCommands.includes(name) && shell.cpu ? 'MON' : 'TAPE';
        } else if (result.page) page = result.page==='SHELL' && !interactive && op!=='SHELL' ? 'PAPER' : result.page;
        if (result.control && page==='SCOPE') viewer.control(state.active,result.control);
        if (!interactive && result.text !== undefined && page==='PAPER') {
            paper = (paper + '\nA:> ' + line + '\n' + result.text + '\n').slice(-6000);
        } else if (page==='PAPER' && result.page) paper = '';
        report(result.message,result.error);
        refresh();
        if (page==='SHELL') field.focus({preventScroll:true});
        if (page==='CRANE' && op==='DROP') view.querySelector('canvas').dataset.drop = Date.now();
        tick();
        if (result.sound) sound(result.sound);
        else if (name==='SCAN' && !result.error) sound('stamp');
        else if (result.control==='GO' || result.control==='TEST') sound('ignition');
        else sound(result.error || line.toUpperCase() === 'DROP' ? 'drum' : 'drive');
    }

    function toggleShell() {
        run(page==='SHELL' ? 'BRIDGE' : 'SHELL',true);
    }
    get('shell').onclick = toggleShell;
    get('dos').onclick = bootPC;
    get('tapes').onclick=()=>run(devices.includes(page)?'BRIDGE':'TAPE',true);
    function recall(step) {
        if (cursor===history.length) draft=field.value;
        cursor=Math.max(0,Math.min(history.length,cursor+step));
        field.value=history[cursor] ?? draft;
        field.focus({preventScroll:true});
    }
    let completed;
    field.oninput=()=>{completed=undefined;};
    function complete() {
        const matches=shell.complete(state,field.value);
        if (matches.length===1) {
            field.value=field.value.replace(/[^\s|]*$/,matches[0]);
            report('READY');
        } else if (matches.length) {
            print(matches.join('  '));
            refresh();
        } else report('NO MATCH',true);
        completed=field.value;
        field.focus({preventScroll:true});
    }
    get('complete').onclick=complete;
    get('earlier').onclick=()=>recall(-1);
    get('later').onclick=()=>recall(1);
    view.onclick=()=>{
        if (page==='SHELL' && window.getSelection().isCollapsed) field.focus({preventScroll:true});
    };
    get('prompt').onsubmit = event => {
        event.preventDefault();
        const line = field.value.trim();
        if (!line) return;
        field.value = '';
        draft = '';
        if (history.at(-1) !== line) history.push(line);
        if (history.length > 40) history.shift();
        cursor = history.length;
        run(line);
    };
    root.onclick = event => {
        const button = event.target.closest('[data-cmd]');
        if (button) run(button.dataset.cmd);
    };
    function keyboard(event) {
        if (event.isComposing || get('pc')) return;
        if (page==='SHELL' && event.target===field && event.ctrlKey && !event.metaKey && !event.altKey) {
            if (event.key==='l') {
                event.preventDefault();
                run('CLS');
            } else if (event.key==='c' && field.selectionStart===field.selectionEnd && window.getSelection().isCollapsed) {
                event.preventDefault();
                print('A:> '+field.value+'^C');
                field.value=draft='';
                cursor=history.length;
                refresh();
                report('BREAK');
            }
            return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (!get('boot').hidden) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                start();
            }
            return;
        }
        if (event.key==='F10') {
            event.preventDefault();
            if (!event.repeat) get('tapes').click();
        } else if (event.key==='F9') {
            event.preventDefault();
            if (!event.repeat) toggleShell();
        } else if (page==='SHELL' && event.key==='Tab' && !event.shiftKey && event.target===field &&
            field.value.trim() && field.value!==completed) {
            event.preventDefault();
            complete();
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            if (event.target !== field) return;
            event.preventDefault();
            recall(event.key === 'ArrowUp' ? -1 : 1);
        } else if (/^F[1-8]$/.test(event.key)) {
            event.preventDefault();
            run(screens[Number(event.key.slice(1))-1],true);
        } else if (event.target !== field && event.key.length === 1 && event.key !== ' ') {
            field.focus();
        }
    }
    function start() {
        if (get('boot').hidden || root.hidden) return;
        clearTimeout(bootTimer);
        get('boot').hidden = true;
        get('station').hidden = false;
        page = 'BRIDGE';
        refresh();
        report('VCF/OS 4.2  (C) 1978  /  HELP FOR MANUAL');
        tick();
        sound('beep');
        timer = setInterval(()=>tick(true), 120);
        if (matchMedia('(pointer:fine)').matches) field.focus({preventScroll:true});
    }
    get('skip').onclick = start;
    function stop() {
        get('pc')?.remove();
        if (shell.deck.running) shell.deck.stop();
        if (shell.cpu?.running) shell.cpu.halt();
        viewer.close();
        clearInterval(timer);
        clearTimeout(bootTimer);
        document.removeEventListener('keydown',keyboard);
        window.removeEventListener('storage',diskChanged);
        root.hidden = true;
        field.value = '';
    }
    function boot() {
        stop();
        root.hidden = false;
        get('station').hidden = true;
        get('boot').hidden = false;
        get('skip').focus({preventScroll:true});
        mount();
        window.addEventListener('storage',diskChanged);
        root.dataset.color = state.color;
        document.addEventListener('keydown',keyboard);
        const messages = [
            'VCF-42  /  COLD START', 'VOGON CONSTRUCTOR FLEET', 'ROM REV 4.2   03 MAY 1978',
            '', 'TESTING 64K ........ OK', '8-INCH DISK A: ..... OK', 'LOADING VCF.SYS',
            'STARTING LINE PRINTER', 'PAPER JAM .......... OK', '', 'MOUNTING SECTOR 42'
        ];
        let index = 0;
        const bootText = get('boot').querySelector('pre');
        function read() {
            if (index === messages.length) return start();
            bootText.textContent = messages.slice(0, ++index).join('\n');
            if (messages[index-1]) sound('drive');
            bootTimer = setTimeout(read, index === messages.length ? 650 : 175);
        }
        if (reduced.matches) {
            bootText.textContent = messages.join('\n');
            bootTimer = setTimeout(start, 650);
        } else read();
        return stop;
    }
    return boot;
}
