// ABOUTME: Boot a green-screen operating system inside the toy computer.
// ABOUTME: Keep DOS inside its own PC and limit text entry to the active instrument.

import { fleet, sectors, screens, readDisk, execute, advance, files } from './fleet.js';
import { drawScope } from './scope.js';
import { survey } from './survey.js';
import { heart, models } from './rockets.js';
import { improbabilityDrive } from './drive.js';
import { createDevices } from './devices.js';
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
function shipName(id,drive) {
    return drive.hull===id+1 ? heart.name : fleet[id];
}
function roster(s,drive) {
    const list = pane('VESSEL REGISTER', '04');
    s.ships.forEach(({at,task}, i) => {
        const button = key('SHIP ' + (i+1), (i+1) + ' ' + shipName(i,drive).replace(/^VCS /,''),'row');
        button.append(node('span',task?.kind || sectors[at].name));
        button.ariaPressed = String(i === s.active);
        list.append(button);
    });
    return list;
}
function render(page, s, paper, devices, filename, drive) {
    const ship = s.ships[s.active];
    const active = shipName(s.active,drive);
    const site = sectors[ship.at];
    const job = s.jobs[ship.at];
    const operation = ship.task;
    const status = operation ? operation.kind + ' / ' + sectors[operation.to].name : 'DOCKED / ' + site.name;
    const unread = s.mail.filter(m => !m.read).length;
    const meter = node('div','','meter');
    meter.append(node('div'));
    switch (page) {
        case 'TAPE': case 'PASS': case 'MON':
            return instruments(page,s,devices,{node,key,strip,pane,shipName:id=>shipName(id,drive)});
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
            return pair(pane(active,operation ? status : site.name,scope('hull'),drive.jump,
                strip(key('SCOPE','3D SCOPE'),key('SHIPS'),key('CHART','COURSE'),drive.antenna)),drive.panel);
        case 'SHIPS': {
            const list = roster(s,drive);
            if (drive.hull) {
                const disguise = node('button','GO UNDERCOVER','row inverse');
                disguise.id = 'disguise';
                disguise.onclick = drive.disguise;
                list.append(disguise);
            }
            return pair(
                pane('HULL SURVEY', 'VCF-0' + (s.active+1), scope('hull'),
                    node('p',active + '  //  ' + status),
                    strip(key('BRIDGE'),key('SCOPE','3D SCOPE'),key('WORKS'))),
                list,
                pane('WATCH LOG', 'A:', node('p',s.log.slice(0,3).join('\n')),
                    strip(key('TELEX', unread + ' NEW TELEX'), key('HELP','MANUAL'))));
        }
        case 'CHART': {
            const list = pane('SELECT DESTINATION','GO');
            sectors.forEach((sector,i) => {
                const button = key('GO ' + (i+1), (i+1) + '  ' + sector.name, 'row');
                button.append(node('span', ship.at === i ? 'HERE' : 'GO >'));
                list.append(button);
            });
            list.append(strip(key('WORKS','LOCAL JOB'),key('SHIPS')));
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
                roster(s,drive), pane('COMPLETED',String(total),node('p','One permit per lot. Stamp, then build. Repeating a job adds another floor.')));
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
            const diskFiles = files(s);
            for (const name of [...Object.keys(diskFiles), ...devices.ram.keys()]) {
                const button = node('button',name,'row');
                button.dataset.file = name;
                directory.append(button);
            }
            return pair(directory,pane('VOGON BASIC','1.0',
                node('p','Enter a numbered line. A bare number removes it. Try 10 PRINT "TEA".'),
                node('p',paper || diskFiles['DEMO.BAS']),strip(key('LIST'),key('RUN'))));
        }
        case 'FILE': {
            const bar = strip(key('DISK','< DISK'));
            if (devices.ram.has(filename)) {
                const discard = node('button','DELETE RAM FILE');
                discard.id = 'discard';
                bar.append(discard);
            }
            return pane(filename,'A:',node('p',devices.ram.get(filename) ?? files(s)[filename]),bar);
        }
        case 'HELP':
            return pair(pane('FIELD MANUAL','1978',
                node('p','SHIPYARD   Pick a shape. Tap Weld to start the auto welder. Change shapes freely until you tap Fit. Launch after the engines.\nHITCHHIKER   Buy Boost and Auto. Earn 42 stars. Tap the gold heart to board.\nFIZZ   One soda doubles three jumps. Use Ships to go undercover.'),
                node('p','GO   Jump for stars. BOOST adds power. AUTO brews stars every second.\nTOUR   Collect six pictures. Jump seven times per planet.\nSHIPS   Pick a ship. Open 3D Scope to inspect it.\nCHART   Pick a destination to fly.\nWORKS   Stamp a permit and build.\nVERSE   Send poetry to the Council.'),
                node('p','F6 DISK   Read files and edit BASIC. RAM files last until reload.\nF10 TAPES   Try TAPE 3 SCAN or SAVE TOUR.TAP. Open CPU for the monitor.'),
                strip(key('TOWEL'),key('PANIC'))),
                pane('SYSTEM','REV 4.2',
                    node('p','F9 SHELL\nDIR /B    List files\nSHIPS     Read the register\nROCKET    Fly Star Courier\nEXIT      Return to the fleet'),
                    node('p','Send Post.txt copies a letter to A:. Find it in INBOX next time you open Shell.'),
                    strip(key('COLOR ' + (s.color === 'green' ? 'AMBER' : 'GREEN'),'PHOSPHOR'),key('REBOOT'), key('EXIT'))));
        case 'PAPER':
            return node('pre',paper,'paper');
    }
}

export function terminal(sound, exit) {
    const root = get('fleet');
    const view = get('console-view');
    const field = get('entry');
    const editor = get('editor');
    const editors = {
        TAPE: ['TAPE','TAPE 3 SCAN',tapeCommands],
        MON: ['CPU','ASM LDI 41; OUT 01; HLT',machineCommands],
        DISK: ['BASIC','10 PRINT 6*7',['LIST','RUN']]
    };
    const nav = get('programs');
    let custom, blueprint, base, installed;
    function modelFor(id) {
        if (drive.hull===id+1) return heart;
        const {design,fitted}=drive;
        if (fitted===undefined && id!==design?.ship) return models[id];
        if (blueprint!==design || base!==models[id] || installed!==fitted) {
            blueprint=design;
            base=models[id];
            installed=fitted;
            custom=base.customize(design?.parts,fitted);
        }
        return custom;
    }
    const viewer = survey(sound,modelFor);
    const drive = improbabilityDrive(sound, () => viewer.control(state.active,'JUMP'), report,
        () => state.active,changeHull);
    function order(diskState,line,now,pilot) {
        if (/^TEST\b/i.test(line) && !modelFor(diskState.active).engines.length) {
            return {error:true,message:'FIT ENGINES FIRST / F1 BRIDGE'};
        }
        if (drive.fitted!==undefined && /^GO\b/i.test(line)) {
            return {error:true,message:'BUILD AND LAUNCH FIRST / F1 BRIDGE'};
        }
        return execute(diskState,line,now,pilot);
    }
    const devices = createDevices(order);
    const orbit = orbitCamera(modelFor);
    const instrumentPages = ['TAPE','MON','PASS'];
    let state, page, timer, bootTimer, filename, paper = '';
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
        if (event.key===drive.disk || event.key===null) {
            const hull=drive.hull;
            drive.mount();
            if (hull!==drive.hull) changeHull();
        }
        if (event.key !== disk && event.key !== null) return;
        if (mount() && get('boot').hidden) {
            if (page==='DISK') paper = '';
            refresh();
            report('DISK UPDATED BY ANOTHER TERMINAL');
        }
    }
    function report(message, error = false) {
        get('report').textContent = (state.readOnly ? 'RAM ONLY / ' : '') + message;
        get('report').classList.toggle('inverse',error);
    }
    function livery() {
        const gold = !!drive.hull;
        get('computer').classList.toggle('gold',gold);
        get('masthead').querySelector('strong').textContent = gold ? '♥ 42' : 'VCF/OS';
        get('masthead').querySelector('span').textContent = gold ? 'HEART OF GOLD' : 'VOGON CONSTRUCTOR FLEET';
        get('badge').querySelector('strong').textContent = gold ? 'GOLD' : 'VOGON';
        get('system-name').textContent = gold ? 'Gold OS' : 'Vogon OS';
        get('badge').title = get('badge').ariaLabel = get('terminal').title =
            gold ? 'Board the Heart of Gold' : 'Boot Constructor Fleet OS (backtick)';
        root.ariaLabel = gold ? heart.name : 'Vogon Constructor Fleet terminal';
    }
    function changeHull() {
        viewer.close();
        livery();
        if (!get('boot').hidden || get('pc')) return;
        if (page==='SHIPS') page='BRIDGE';
        refresh();
    }
    function refresh() {
        if (get('pc')) return;
        root.dataset.color = state.color;
        const instrument = instrumentPages.includes(page);
        get('station').classList.toggle('devices',instrument);
        get('tapes').textContent = instrument ? 'BRIDGE' : 'TAPES';
        nav.hidden = instrument;
        editor.hidden = !editors[page];
        if (view.dataset.page!==page) field.value = '';
        if (!editor.hidden) {
            const [label,hint] = editors[page];
            editor.querySelector('label').textContent = label;
            field.placeholder = hint;
        }
        for (const button of nav.children) button.ariaPressed = String(button.dataset.cmd === page);
        const focused = view.contains(document.activeElement) && document.activeElement;
        const scroll=instrument && view.dataset.page===page ? view.scrollTop : 0;
        view.dataset.page=page;
        view.replaceChildren(render(page,state,paper,devices,filename,drive));
        if (page==='BRIDGE') {
            const hull = drive.hull;
            drive.open();
            // A replacement disk can trigger a full redraw through changeHull.
            if (hull!==drive.hull) return;
        }
        viewer.attach(view.querySelector('[data-plot=hull]'),state,reduced,page==='SCOPE',
            page==='BRIDGE' ? drive : null);
        view.scrollTop = scroll;
        if (focused) {
            const replacement = focused.isConnected ? focused : focused.matches('canvas') ? view.querySelector('canvas') :
                [...view.querySelectorAll('button')].find(b =>
                    (focused.dataset.cmd && b.dataset.cmd === focused.dataset.cmd) ||
                    (focused.dataset.file && b.dataset.file === focused.dataset.file));
            replacement?.focus({preventScroll:true});
        }
    }
    function tick(clock=false) {
        const now = Date.now();
        const receipts = advance(state, now);
        if (receipts.length) {
            const notice=save() ? receipts.join(' / ') : 'DISK CHANGED / RESCANNING';
            report(notice);
            refresh();
            sound('beep');
        }
        if (clock && (devices.deck.running || devices.cpu?.running)) {
            if (mount()) refresh();
            const before=JSON.stringify(state);
            const event=devices.tick(state,now);
            if (event) {
                if (before!==JSON.stringify(state) && !save()) {
                    devices.deck.stop();
                    devices.cpu.halt();
                    report('DISK CHANGED / READER STOPPED',true);
                    refresh();
                } else {
                    report(event.message,event.error);
                    if (page!=='MON' && (page==='TAPE' || before!==JSON.stringify(state))) refresh();
                    if (event.sound) sound(event.sound);
                }
            }
        }
        get('vclock').textContent = new Date(now).toTimeString().slice(0,8);
        const display = view.querySelector('canvas');
        if (get('pc')) return;
        if (page==='BRIDGE') drive.tick();
        if (page==='MON') updateMonitor(view,devices.cpu,state.color==='amber');
        if (page==='TAPE') orbit(display,state,devices.deck,now,!reduced.matches);
        if (display && ['chart','crane'].includes(display.dataset.plot)) drawScope(display,state,now,!reduced.matches);
        const bar = view.querySelector('.meter div');
        const task = state.ships[state.active].task;
        if (bar) bar.style.width = (task ? 100*(now-task.start)/(task.end-task.start) : 100) + '%';
    }

    function bootPC() {
        if (get('pc')) return;
        mount();
        tick();
        const pc = node('iframe');
        pc.id = 'pc';
        pc.title = 'Vogon DOS computer';
        pc.src = 'pc/index.html?launch';
        pc.fleetFiles = includeMail => {
            const snapshot = files(state);
            if (includeMail) {
                for (const [name,text] of devices.ram) {
                    if (!name.endsWith('.TAP')) snapshot['INBOX/'+name] = text;
                }
            }
            return snapshot;
        };
        pc.amber = !!drive.hull || state.color === 'amber';
        pc.postLetter = (text,flight) => {
            const result = devices.receivePost(text,flight);
            report(result.message,result.error);
            if (!result.error) sound('stamp');
            return result.message;
        };
        pc.addEventListener('eject',()=>{
            pc.remove();
            get('station').hidden = false;
            refresh();
            get('shell').focus({preventScroll:true});
        });
        viewer.close();
        get('station').hidden = true;
        root.append(pc);
        sound('drive');
    }

    function run(line) {
        if (mount()) refresh();
        tick();
        const before = JSON.stringify(state);
        const op = line.toUpperCase();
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
        const device = tapeCommands.includes(name) || machineCommands.includes(name);
        const result = device ? devices.operate(state,line,Date.now()) : order(state,line,Date.now());
        if (before !== JSON.stringify(state) && !save()) {
            report('DISK CHANGED / RETRY COMMAND', true);
            return refresh();
        }
        if (result.page === 'EXIT') return exit();
        if (result.page === 'REBOOT') return boot();
        if (name==='OPCODES' && !result.error) page = 'PAPER';
        else if (name!=='SCAN' && result.page) page = result.page;
        if (result.control && page==='SCOPE') viewer.control(state.active,result.control);
        paper = result.text || '';
        report(name==='SCAN' && !result.error ? result.text : result.message,result.error);
        refresh();
        if (page==='CRANE' && op==='DROP') view.querySelector('canvas').dataset.drop = Date.now();
        tick();
        if (result.sound) sound(result.sound);
        else if (name==='SCAN' && !result.error) sound('stamp');
        else if (result.control==='GO' || result.control==='TEST') sound('ignition');
        else sound(result.error || line.toUpperCase() === 'DROP' ? 'drum' : 'drive');
    }

    get('shell').onclick = bootPC;
    get('tapes').onclick = () => run(instrumentPages.includes(page) ? 'BRIDGE' : 'TAPE');
    editor.onsubmit = event => {
        event.preventDefault();
        const line = field.value.trim();
        if (!line || editor.hidden) return;
        const op = line.toUpperCase().split(/\s+/)[0];
        const numbered = page==='DISK' && /^[1-9]\d{0,3}$/.test(op);
        if (!numbered && !editors[page][2].includes(op)) {
            report('TRY ' + field.placeholder,true);
            return;
        }
        field.value = '';
        run(line);
    };
    root.onclick = event => {
        const button = event.target.closest('button');
        if (button?.dataset.file) {
            filename = button.dataset.file;
            page = 'FILE';
            report(filename);
            refresh();
            view.querySelector('[data-cmd="DISK"]').focus({preventScroll:true});
        } else if (button?.id==='discard') {
            devices.ram.delete(filename);
            run('DISK');
        } else if (button?.dataset.cmd) run(button.dataset.cmd);
    };
    function keyboard(event) {
        if (event.isComposing || get('pc') || event.ctrlKey || event.metaKey || event.altKey) return;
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
            if (!event.repeat) bootPC();
        } else if (/^F[1-8]$/.test(event.key)) {
            event.preventDefault();
            run(screens[Number(event.key.slice(1))-1]);
        }
    }
    function start() {
        if (get('boot').hidden || root.hidden) return;
        clearTimeout(bootTimer);
        get('boot').hidden = true;
        get('station').hidden = false;
        page = 'BRIDGE';
        refresh();
        const signal = drive.fitted!==undefined ? 'SHIPYARD' : drive.ready ? 'ZAPHOD / HEART OF GOLD' : drive.hull ? 'HEART OF GOLD' : 'FLIGHT READY';
        report(signal+' / F9 SHELL / F10 TAPES');
        tick();
        sound('beep');
        timer = setInterval(()=>tick(true), 120);
        drive.jump.focus({preventScroll:true});
    }
    get('skip').onclick = start;
    function stop() {
        get('pc')?.remove();
        if (devices.deck.running) devices.deck.stop();
        if (devices.cpu?.running) devices.cpu.halt();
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
        drive.mount();
        livery();
        window.addEventListener('storage',diskChanged);
        root.dataset.color = state.color;
        document.addEventListener('keydown',keyboard);
        const messages = drive.hull ? [
            '♥ HEART OF GOLD','WELCOME BACK, HITCHHIKER','STARS ............. ON','GARGLE BLASTER .... COLD'
        ] : [
            drive.fitted!==undefined ? 'SHIPYARD / BUILD YOUR SHIP' : 'HITCHHIKER / FLIGHT READY',
            'VOGON CONSTRUCTOR FLEET', drive.fitted!==undefined ? 'WELD. FIT. LAUNCH.' : 'ACT NORMAL. GET A CREW ID.',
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
    drive.mount();
    livery();
    return boot;
}
