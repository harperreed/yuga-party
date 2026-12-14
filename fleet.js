// ABOUTME: Run the Constructor Fleet's fictional ships, permits and correspondence.
// ABOUTME: The model takes a clock value so disk recovery can finish overdue jobs once.

export const fleet = ['VCS DENTURE', 'VCS CARBON COPY', 'VCS DISCREPANCY', 'VCS IN TRIPLICATE'];
export const sectors = [
    { name: 'Vogsphere', signal: 'Please take a number. Your number is purple.', x: 24, y: 36, work: 'Extend the queue for shorter queues' },
    { name: 'Sol III', signal: 'Chicago calling. A train just asked for clearance to orbit.', x: 71, y: 65, work: 'Install a bypass around a small blue marble' },
    { name: 'Tea Nebula', signal: 'A small moon has fallen in the tea. Two sugars, please.', x: 48, y: 17, work: 'Fit a handle to the Milky Way' },
    { name: 'Bureau V', signal: 'Your application to be a dinosaur has been approved.', x: 16, y: 76, work: 'Erect a shed for obsolete sheds' },
    { name: 'Lint Minor', signal: 'Found one sock. It has grown a forest and elected a mayor.', x: 81, y: 25, work: 'Knit a towel big enough for a comet' },
    { name: 'Null Island', signal: 'Nobody lives here. We all say hello.', x: 43, y: 56, work: 'Put up a sign saying NOTHING HERE' }
];
export const screens = ['BRIDGE', 'CHART', 'WORKS', 'TELEX', 'VERSE', 'DISK', 'HELP', 'CRANE'];
const starter = {10: 'PRINT "PLEASE WAIT"', 20: 'PRINT 6*7', 30: 'END'};

export function createFleet() {
    return {
        version: 1, active: 0, color: 'green',
        crane: 2, bays: [0,0,0,0,0], loads: 0,
        ships: fleet.map((_, at) => ({ at, task: null })),
        jobs: sectors.map(() => ({ stamped: false, count: 0 })),
        verse: '', stanza: 0, program: {...starter},
        log: ['WATCH 042  /  SECOND BREAKFAST CANCELLED'],
        mail: [
            { from: 'CENTRAL WORKS', text: 'First shift? Stamp a permit in WORKS. Build your project. Repeat until the universe is adequately signposted.', read: false },
            { from: 'LOST PROPERTY', text: 'One planet, blue. Found under the plans for the bypass. Collect before Thursday. Bring proof of orbit.', read: false },
            { from: 'ARTS COUNCIL', text: 'The microphone has requested a transfer. Please use VERSE to file all further poems in writing.', read: false }
        ]
    };
}

const sectorOK = i => Number.isInteger(i) && i >= 0 && i < sectors.length;
const short = s => typeof s === 'string' && s.length <= 1000;
function validTask(task) {
    return task === null || (['GO', 'BUILD'].includes(task.kind) && sectorOK(task.to) &&
        Number.isSafeInteger(task.end) && Number.isSafeInteger(task.start) && task.end > task.start);
}

export function readDisk(raw) {
    if (raw === null) return createFleet();
    try {
        const s = JSON.parse(raw);
        if (s.version === 1 && Number.isInteger(s.active) && fleet[s.active] &&
            (s.stamps===undefined || (Number.isInteger(s.stamps) && s.stamps>=0 && s.stamps<64)) &&
            Number.isInteger(s.crane) && s.crane >= 0 && s.crane < 5 && Number.isSafeInteger(s.loads) &&
            s.bays.length === 5 && s.bays.every(n => Number.isInteger(n) && n >= 0 && n < 4) &&
            ['green','amber'].includes(s.color) && Number.isSafeInteger(s.stanza) && short(s.verse) &&
            s.ships.length === fleet.length && s.ships.every(ship => sectorOK(ship.at) && validTask(ship.task)) &&
            s.jobs.length === sectors.length && s.jobs.every(job => Number.isSafeInteger(job.count) && typeof job.stamped === 'boolean') &&
            s.mail.length <= 32 && s.mail.every(m => short(m.from) && short(m.text) && typeof m.read === 'boolean') &&
            s.log.length <= 40 && s.log.every(short) &&
            s.program && typeof s.program === 'object' && !Array.isArray(s.program) &&
            Object.entries(s.program).every(([n, line]) => /^[1-9]\d{0,3}$/.test(n) && short(line))) return s;
    } catch {
        // Invalid media mounts a fresh session without writing over the old disk.
    }
    return {...createFleet(), readOnly: true};
}

function log(s, text) {
    s.log.unshift(text);
    s.log.length = Math.min(s.log.length, 40);
}
function post(s, from, text) {
    s.mail.unshift({from, text, read: false});
    s.mail.length = Math.min(s.mail.length, 32);
}

export function advance(s, now) {
    const notices = [];
    s.ships.forEach((ship, i) => {
        const task = ship.task;
        if (!task || task.end > now) return;
        ship.task = null;
        const place = sectors[task.to];
        if (task.kind === 'GO') {
            ship.at = task.to;
            notices.push(fleet[i] + ' DOCKED / ' + place.name);
        } else {
            const job = s.jobs[ship.at];
            job.count++;
            job.stamped = false;
            notices.push(fleet[i] + ' / WORK ACCEPTED / LOT ' + job.count);
            post(s, 'SITE ' + place.name, 'Receipt #' + job.count + ' // ' + place.work + '. Completed by ' + fleet[i] + '. Please retain this receipt until time ends.');
        }
        log(s, notices.at(-1));
    });
    return notices;
}

function verse(n) {
    const nouns = ['toenail', 'teapot', 'elbow', 'tax return', 'wet sock', 'third nostril', 'lift button'];
    const verbs = ['gargle', 'wobble', 'ooze', 'quack', 'ferment'];
    return ['STANZA ' + n + '  /  FORM V-0H',
        'O ' + nouns[n % 7] + ', how you ' + verbs[n % 5] + '!',
        'Like a ' + nouns[(n * 2 + 3) % 7] + ' in the rain.',
        'I filed you under BEAUTIFUL.',
        'They sent you back again.'].join('\n');
}

export function files(s) {
    const lines = Object.entries(s.program).map(([n, line]) => n + ' ' + line);
    return {
        'README.TXT': 'Permanent temporary installation. Installed 1978.\nUse HELP for the manual. Try TEA, TOWEL, 42 or PANIC.',
        'SHIPS.DAT': s.ships.map((ship, i) => fleet[i] + ' / ' + sectors[ship.at].name + ' / ' + (ship.task?.kind || 'IDLE')).join('\n'),
        'WATCH.LOG': s.log.join('\n'),
        'VERSE.TXT': s.verse || 'PAGE INTENTIONALLY UNBEARABLE. Try COMPOSE.',
        'DEMO.BAS': lines.join('\n') || '(empty)',
        'TEA.SYS': 'Kettle driver 0.9\nFAULT 418 / LIQUID NOT FOUND. Insert biscuit and retry.'
    };
}

// Only a tiny language of numbered statements is accepted. No host code is evaluated.
export function runBasic(program) {
    const lines = Object.keys(program);
    const printed = [];
    let pc = 0;
    for (let steps = 0; pc < lines.length; steps++) {
        if (steps >= 100 || printed.length >= 32) return [...printed, '? PAPER LIMIT'];
        const label = lines[pc++];
        const line = program[label];
        if (/^END$/i.test(line)) break;
        const jump = /^GOTO (\d+)$/i.exec(line);
        const text = /^PRINT "(.*)"$/i.exec(line);
        const sum = /^PRINT (\d{1,7})\s*([+*-])\s*(\d{1,7})$/i.exec(line);
        if (jump) {
            pc = lines.indexOf(jump[1]);
            if (pc < 0) return [...printed, '? NO LINE ' + jump[1]];
        } else if (text) printed.push(text[1]);
        else if (sum) {
            const a = Number(sum[1]), b = Number(sum[3]);
            printed.push(String(sum[2] === '+' ? a + b : sum[2] === '-' ? a - b : a * b));
        } else return [...printed, '? SYNTAX AT ' + label];
    }
    return printed;
}

const fail = message => ({error: true, message});
const view = (page, message = 'READY') => ({page, message});
const output = text => ({...view('SHELL'), text});

export function execute(s, input, now, pilot=s.active) {
    const line = input.trim();
    const [op, ...args] = line.toUpperCase().split(/\s+/);
    const arg = args.join(' ');
    const index = /^\d+$/.test(arg) ? Number(arg) - 1 : -1;
    const ship = s.ships[pilot];
    const job = s.jobs[ship.at];
    const site = sectors[ship.at];
    const busy = s.ships.some(other => other.task?.kind === 'BUILD' && other.at === ship.at);
    if (screens.includes(op)) return view(op);
    switch (op) {
        case 'SCAN': {
            if (ship.task) return fail('SCAN REQUIRES DOCK');
            const bit = 1 << ship.at;
            if (s.stamps & bit) return output('STAMP ON FILE / '+site.name);
            s.stamps = (s.stamps || 0) | bit;
            log(s,'PASSPORT / '+site.name);
            post(s,'CUSTOMS '+site.name, 'Entry granted to '+fleet[pilot]+'. '+site.signal);
            if (s.stamps===63) post(s,'MINISTRY OF ELSEWHERE','All six stamps collected. Your passport is now valid everywhere, including inside out.');
            return output('PASSPORT STAMPED / '+site.name+'\n'+site.signal);
        }
        case 'SCOPE':
            if (arg && !s.ships[index]) return fail('USE SCOPE 1 TO 4');
            if (arg) s.active = index;
            return view('SCOPE', 'DRAG TO TURN / TAP TO IDENTIFY');
        case 'TEST':
            if (ship.task) return fail('ENGINE TEST REQUIRES DOCK');
            return {...view('SCOPE','STATIC FIRE / 3 SEC'), control:op};
        case 'WIRE': case 'SPLIT': case 'ZOOM': case 'FIT': case 'PART':
            return {...view('SCOPE'), control:op};
        case 'LEFT': case 'RIGHT':
            s.crane = (s.crane + (op === 'LEFT' ? 4 : 1)) % 5;
            return view('CRANE', 'BAY ' + (s.crane + 1));
        case 'DROP': {
            const bay = s.crane;
            if (++s.bays[bay] < 4) return view('CRANE', 'CLUNK! / ' + s.bays[bay] + ' OF 4');
            s.bays[bay] = 0;
            const cargo = ['biscuits', 'emergency towels', 'spare Thursdays', 'square eggs', 'tiny cranes'][bay];
            const receipt = 'Load ' + (++s.loads) + ' / ' + cargo + ' shipped';
            post(s, 'CARGO', receipt + '. Four crates. Five forms. Excellent ratio.');
            log(s, receipt);
            return view('CRANE', receipt);
        }
        case '?': return view('HELP');
        case 'EXIT': case 'REBOOT': return view(op);
        case 'CLS': return view('SHELL');
        case 'SHIP':
            if (!s.ships[index]) return fail('USE SHIP 1 TO 4');
            s.active = index;
            return view('BRIDGE', fleet[index] + ' ONLINE');
        case 'GO':
            if (!sectorOK(index)) return fail('USE GO 1 TO 6');
            if (ship.task) return fail('SHIP BUSY / STAND BY');
            if (ship.at === index) return fail('ALREADY DOCKED HERE');
            ship.task = {kind: 'GO', to: index, start: now, end: now + 6500};
            log(s, fleet[pilot] + ' TO ' + sectors[index].name);
            return {...view('SCOPE', 'COURSE FILED / ' + sectors[index].name), control:'GO'};
        case 'STAMP':
            if (ship.task) return fail('SHIP BUSY / STAND BY');
            if (job.stamped) return fail('ALREADY STAMPED. PLEASE STOP STAMPING.');
            job.stamped = true;
            log(s, 'PERMIT 42-B / ' + site.name);
            return view('WORKS', 'KA-CHUNK! PERMIT GRANTED');
        case 'BUILD':
            if (ship.task || busy) return fail('CREW OCCUPIED');
            if (!job.stamped) return fail('STAMP FORM 42-B FIRST');
            ship.task = {kind: 'BUILD', to: ship.at, start: now, end: now + 8000};
            log(s, 'WORK BEGUN / ' + site.name);
            return view('WORKS', 'CONSTRUCTION STARTED');
        case 'READ':
            if (!s.mail[index]) return fail('NO SUCH TELEX');
            s.mail[index].read = true;
            return output('FROM ' + s.mail[index].from + '\n\n' + s.mail[index].text);
        case 'COMPOSE':
            s.verse = verse(++s.stanza);
            return view('VERSE', 'VERSE.TXT UPDATED');
        case 'SEND':
            if (!s.verse) return fail('COMPOSE A POEM FIRST');
            post(s, 'ARTS COUNCIL', 'Re: stanza ' + s.stanza + '. Your poem made the filing cabinet cry. We have promoted it to a fountain.');
            log(s, 'VERSE ' + s.stanza + ' SENT TO ARTS COUNCIL');
            return view('TELEX', 'REPLY RECEIVED');
        case 'DIR': return output(Object.keys(files(s)).join('\n'));
        case 'TYPE':
            return Object.hasOwn(files(s), arg) ? output(files(s)[arg]) : fail('FILE NOT FOUND / TRY DIR');
        case 'BASIC': case 'LIST': return output(files(s)['DEMO.BAS']);
        case 'RUN': return output([...runBasic(s.program), 'READY.'].join('\n'));
        case 'COLOR':
            if (!['GREEN','AMBER'].includes(arg)) return fail('USE COLOR GREEN OR COLOR AMBER');
            s.color = arg.toLowerCase();
            return {message:'PHOSPHOR / ' + arg};
        case 'TEA': return output(files(s)['TEA.SYS']);
        case 'TOWEL': return output('TOWEL LOCATED.\nIT WAS WEARING YOUR UNIFORM.');
        case 'PANIC': return output("DON’T PANIC.\nPlease panic in alphabetical order.");
        default:
            if (/^[1-9]\d{0,3}$/.test(op)) {
                if (line === '42' && !Object.hasOwn(s.program, op)) return output('ANSWER VERIFIED.\nQUESTION STILL IN TRANSIT.');
                if (arg) {
                    if (!Object.hasOwn(s.program, op) && Object.keys(s.program).length >= 32) return fail('PROGRAM FULL');
                    s.program[op] = line.slice(op.length).trim();
                } else delete s.program[op];
                return output(files(s)['DEMO.BAS']);
            }
            return fail('UNKNOWN COMMAND / TRY HELP');
    }
}
